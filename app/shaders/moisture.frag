precision highp sampler3D;
uniform sampler3D shelter;
uniform sampler3D banks;
uniform vec3 roomMin;
uniform vec3 roomScale;
uniform sampler2D probes;
uniform vec3 gridDims;
uniform vec3 gridStart;
uniform vec3 gridStep;
uniform highp sampler2DArray diffuseMaps;
uniform vec3 firePos[3];
uniform vec3 fireColour[3];
uniform float fireRange;
uniform sampler2D reelImage;
uniform vec3 reelLamp;
uniform vec3 reelCentre;
uniform vec2 reelSize;
uniform vec3 fogEye;
uniform sampler2D fogLimit;
uniform mat4 fogVP;
uniform float mirrorPlane;
uniform float sampleOffset;
uniform float mist;
uniform vec3 saltLight;
uniform vec4 breathSpheres[6];
uniform vec4 breathFlow[6];
uniform vec3 breathBand;

// Integrate (1-r^2)^2 over the part of the ray inside each cloud.
// A puff can be smaller than a single radial step. Sampling it only
// at the layer's jittered point makes the plume blink in and out.
float chord(float x,float k){
    float x2=x*x;
    return x*(k*k+x2*(.2*x2-.66666667*k));
}
float breathDepth(vec3 dir,float a,float b){
    if(breathBand.z<.5||b<breathBand.x||a>breathBand.y)return 0.;
    float depth=0.;
    for(int i=0;i<6;i++){
        if(i>=int(breathBand.z))break;
        vec4 puff=breathSpheres[i],flow=breathFlow[i];
        if(b<flow.w-puff.w||a>flow.w+puff.w)continue;
        float t=dot(puff.xyz,dir);
        if(t+puff.w<a||t-puff.w>b)continue;
        vec3 q=(dir*t-puff.xyz)/puff.w;
        float k=1.-dot(q,q);
        if(k<=0.)continue;
        float h=sqrt(k);
        float u=max(-h,(a-t)/puff.w),v=min(h,(b-t)/puff.w);
        if(u>=v)continue;
        vec3 p=q+dir*((u+v)*.5);
        vec3 shift=vec3(flow.y,-flow.z*.173,flow.y*.47);
        vec2 wisp=textureLod(banks,p*.214+shift,0.).rg-.5;
        float curl=textureLod(banks,p*.439+shift+wisp.yxy*.17,0.).r;
        float filament=smoothstep(.198,.791,curl+.87*wisp.x+.76*wisp.y);
        depth+=flow.x*(chord(v,k)-chord(u,k))*(.213+1.419*filament);
    }
    return depth;
}

// Sky visibility already includes occlusion by overpasses, canopies, the
// underside of the ship and holes in the roofs. Sample its zeroth moment.
float opening(vec3 p){
    vec3 c=clamp((p-gridStart)/gridStep,vec3(0.),gridDims-1.);
    vec2 a=(c.xz+.5)/gridDims.xz;
    float y=min(gridDims.y-2.,floor(c.y));
    vec2 uv=vec2(a.x/6.,(a.y+y)/gridDims.y);
    float v=mix(textureLod(probes,uv,0.).a,textureLod(probes,uv+vec2(0.,1./gridDims.y),0.).a,c.y-y);
    return mix(smoothstep(.035,.708,v),1.,smoothstep(18.,24.,p.y));
}

float vapour(vec3 p,float protectedAir,float sky){
    // Long banks shear past the town. A second, shallower current moves
    // under them and lifts into thin curls where they meet.
    float height=max(0.,p.y);
    vec3 wind=vec3(.593,.023,-.209)*time;
    vec3 q=p-wind*(.71+.384*smoothstep(.4,9.,height));
    vec2 a=textureLod(banks,q*vec3(.0144,.031,.0138),0.).rg-.5;
    vec2 b=textureLod(banks,(q+wind*.281)*vec3(.048,.082,.043)+.053*a.xyx,0.).rg-.5;
    vec3 drift=p-vec3(.687,-.056,.129)*time;
    vec2 fine=textureLod(banks,drift*vec3(.106,.287,.121)+.086*b.yxy,0.).rg-.5;
    float seam=height-.682-.733*a.x-.46*b.x;
    float low=exp(-max(0.,seam)*1.262);
    float curl=smoothstep(-.3,.584,.86*a.y+.91*b.x+.67*fine.x+.371*fine.y);
    float cloudlet=smoothstep(-.46,.44,a.x+.347*b.x+.152*b.y+.084*fine.y);
    float ground=low*(.032+.192*curl);
    float sea=(.049+.098*cloudlet+.026*b.y)*mix(1.,.523,smoothstep(5.,33.,height));
    float openDensity=(ground+sea)*(.837+.163*sky);
    return mist*mix(openDensity,.0076+.017*curl,protectedAir);
}

// Normalized Henyey-Greenstein phase, with the 1/4pi term absorbed in
// the light units. More light reaches the eye looking up a shaft.
float phaseHG(float x,float g){
    float q=max(.012,1.+g*g-2.*g*x);
    return (1.-g*g)/(q*sqrt(q));
}
vec3 lampsInFog(vec3 p,vec3 dir,float distance){
    int header=lampCell(p);
    vec4 indices=vec4(0.);
    vec3 sum=vec3(0.);
    for(int i=0;i<MAX_LAMPS;i++){
        if(i>=(header&63))break;
        if((i&3)==0)indices=treeAt((header>>6)+(i>>2));
        int id=int(indices[i&3]);
        vec4 lamp=treeAt(FIRST_LAMP+id*2);
        vec3 d=lamp.xyz-p;
        float d2=dot(d,d);
        if(d2>=lamp.w*lamp.w)continue;
        vec3 light=emissiveColour(treeAt(FIRST_LAMP+id*2+1),lamp.xyz);
        vec3 l=d*inversesqrt(max(.001,d2));
        float visible=min(lampShadow(diffuseMaps,id,-d,lamp.w,l),figureShadow(id,p,l));
        float scattering=.124+.159*phaseHG(dot(dir,l),.473);
        // Integrate over a finite emitter, broadened at a distance to
        // cover the footprint of the cell.
        sum+=visible*scattering*light*attenuation(.099+.00037*distance*distance+d2,lamp.w);
    }
    return sum;
}
vec3 lantern(vec3 p,float distance){
    if(flashOn<.5)return vec3(0.);
    vec3 q=p-flashOrigin;
    float d2=dot(q,q);
    float align=dot(q,flashDir)*inversesqrt(max(.0001,d2));
    if(align<=flashCone.x||distance>flashCone.z)return vec3(0.);
    float cone=smoothstep(flashCone.x,flashCone.y,align);
    float beam=.51+.49*smoothstep(.984,.9997,align);
    float power=beam*cone*torchShadow(p)*smoothstep(.24,1.61,distance);
    return flashColour*power*.61*attenuation(.67+d2,flashCone.z);
}
vec3 localSources(vec3 p,vec3 dir){
    vec3 sum=vec3(0.);
    for(int i=0;i<3;i++){
        vec3 d=firePos[i]-p;
        float d2=dot(d,d);
        if(d2<fireRange*fireRange){
            float c=dot(d,dir)*inversesqrt(.02+d2);
            sum+=fireColour[i]*mix(.227,1.,figureShadow(-2-i,p,vec3(0.)))*(.093+.139*phaseHG(c,.53))*attenuation(.38+d2,fireRange);
        }
    }
    if(beaconOn>.5)sum+=beaconTint*.281*beamEnergy(p-lightPoint);
    if(reelGlow>.002){
        float t=(p.x-reelLamp.x)/(reelCentre.x-reelLamp.x);
        if(t>.001&&t<=1.){
            vec3 q=p-mix(reelLamp,reelCentre,t);
            vec2 uv=vec2(-q.z,q.y)/(reelSize*(t+.009))+.5;
            if(all(lessThanEqual(abs(uv-.5),vec2(.5)))){
                float glow=textureLod(reelImage,uv,1.37).r;
                sum+=vec3(1.,.86,.67)*(.14+glow*.86)*reelGlow*(.062+.135*phaseHG(dir.x,.61))/(.08+2.39*t*t);
            }
        }
    }
    return sum;
}
void main(){
    ivec2 xy;
    int k;
    addressInFog(xy,k);
    vec2 uv=(vec2(xy)+.5)/fogGrid;
    vec4 farPoint=fogVP*vec4(uv*2.-1.,1.,1.);
    vec3 dir=normalize(farPoint.xyz-fogEye*farPoint.w);
    float start=radiusAt(float(k)),end=radiusAt(float(k+1));
    if(mirrorPass>.5){
        // Integrate only the segment between the reflected object and
        // the water. The direct pass accounts for the rest of the ray.
        float across=(mirrorPlane-fogEye.y)/max(.000001,dir.y);
        if(dir.y<.00001||end<=across){
            gl_FragColor=storeFog(vec4(0.,0.,0.,1.));
            return;
        }
        start=max(start,across);
    }else if(float(k)>texelFetch(fogLimit,xy,0).r*255.+.5){
        // Nothing samples this part of the ray. Leave the prefix product
        // unchanged for the remaining shells.
        gl_FragColor=storeFog(vec4(0.,0.,0.,1.));
        return;
    }
    float dt=end-start;
    float offset=fract(sampleOffset+float(k)*.618033989);
    float r=start+dt*(.173+.654*offset);
    vec3 p=fogEye+dir*r;
    float inside=textureLod(shelter,(p-roomMin)*roomScale,0.).r;
    float sky=opening(p);
    // Ease the first few metres so fingers, faces and the wet ground
    // still separate in the thickest part of a bank.
    float sigma=vapour(p,inside,sky)*mix(.126,1.,smoothstep(.23,12.6,r));
    float local=breathDepth(dir,start,end);
    float a=exp(-sigma*dt-local);
    vec3 n=projectTo(sunNearVP,p);
    float lit=border(n)<.996?min(texture(nearSun,n),castLeaves(n)):texture(farSun,projectTo(sunFarVP,p));
    float sun=dot(dir,sunDir);
    float ambient=(.187+.813*sky)*(.833+.167*max(0.,dir.y))*(1.-.68*inside);
    vec3 source=saltLight*ambient*(1.+.173*phaseHG(sun,.438));
    source+=sunTint*lit*mariners(p,diffuseMaps)*(.105+.086*phaseHG(sun,.593));
    source+=lightning*(.124+.37*sky);
    if(r<82.)source+=lampsInFog(p,dir,r)+lantern(p,r)+localSources(p,dir);
    gl_FragColor=storeFog(vec4(source*(1.-a),a));
}
