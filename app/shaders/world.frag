precision highp sampler2DArray;
uniform sampler2DArray diffuseMaps;
uniform sampler2DArray normalMaps;
#ifdef SALVAGE
varying vec4 growth;
varying vec3 restPosition;
uniform sampler2DArray rockMaps;
uniform sampler2DArray rockNormals;
#endif
uniform sampler2D atlas;
uniform sampler2D letters;
uniform vec4 shipMark;
uniform vec4 timerMark;
uniform vec4 printMark;
uniform float printAge;
uniform mat4 mirrorVP;
uniform float drive;
uniform float mirrorPlane;
uniform sampler2D waterImage;
uniform vec3 firePos[3];
uniform vec3 fireColour[3];
uniform float fireRange;
uniform sampler2D fireTree;
uniform vec3 fireRoot;
uniform float traceFire;
uniform vec2 incidence;
uniform vec3 origins[4];
uniform float reelGlow;
uniform float received;
uniform vec3 delivered;
uniform float callPower;
uniform float stopPower;
uniform vec3 radarOrigin;
uniform vec3 bPosition[9];
uniform vec3 bNormal[9];
uniform vec3 bPower[9];
uniform float gi;
uniform float waterOn;
varying vec3 worldPos;
varying vec3 geom;
varying vec2 st;
varying vec2 lightUV;
varying vec4 paint;
varying vec4 localProbe;
uniform float firstReflection;
uniform vec4 groundChart;
uniform float siltIndex;
uniform float roomIndex;
uniform float billIndex;

// Reuse the colour array. Four pixels of mirrored border inside each tile
// allow bilinear filtering through the fold of the lower hemisphere.
vec4 captureAt(vec3 ray,float lod){
    vec3 p=ray/(abs(ray.x)+abs(ray.y)+abs(ray.z));
    vec2 s=p.xz;
    if(p.y<0.)s=(1.-abs(s.yx))*mix(vec2(-1.),vec2(1.),step(vec2(0.),s));
    float i=mod(floor(localProbe.w+.5),256.);
    vec2 tile=vec2(mod(i,4.),mod(floor(i*.25),4.));
    vec2 uv=(tile+.5+s*(124./256.))*.25;
    return textureLod(diffuseMaps,vec3(uv,firstReflection+floor(i/16.)),lod);
}
vec3 streetLight(vec3 ray,float r){
    if(localProbe.w<-.5||firstReflection<0.){
        vec4 ambient=probeLight(worldPos,ray);
        return min(skyLight(ray),vec3(.48))*(.23*ambient.a*ambient.a)+min(ambient.rgb,vec3(.13))*.773;
    }
    bool inside=localProbe.w>=255.5;
    vec3 delta=localProbe.xyz;
    if(inside)delta*=min(1.,1.38/max(.01,length(delta)));
    // Intersect a sphere at the sampled depth, then refine the hit using
    // a new depth from the corrected direction. Bound the correction by
    // the size of the car when the capture sees a tyre or a nearby curb.
    vec3 q=ray;
    float h=dot(delta,ray);
    float miss=dot(delta,delta)-h*h;
    for(int i=0;i<2;i++){
        float t=clamp((captureAt(q,1.38).a-.41)/.59,.006,inside?.966:.68);
        float d=max(inside?.46:3.192,(1.-t)/(.146*t));
        if(inside)d=max(d,1.21*length(delta));
        q=normalize(delta+ray*(sqrt(max(d*d-miss,.03))-h));
    }
    float ds=float(textureSize(diffuseMaps,0).x)/1024.;
    float blur=clamp(4.24*r-.273+log2(ds),0.,2.33);
    vec3 code=captureAt(q,blur).rgb;
    vec3 hdr=max(vec3(0.),(exp2(7.4*code)-1.)/42.);
    if(inside){
        // Warm practical lights remain lit during a squall. Attenuate
        // predominantly cool samples with the outdoor light level.
        float bulb=smoothstep(.002,.036,hdr.r-hdr.b);
        return hdr*mix(skyGain,vec3(1.),bulb);
    }
    return hdr*skyGain+lightning*smoothstep(.2,.62,q.y);
}

// coachwork
// sealed rooms
// Decode each path class before combining them in linear light. The last
// channel remains the visibility of the open sky, used by cabin glass.
vec4 irradiance(vec3 p,vec3 ng,vec3 n) {
    vec4 skyPaths,solar,fixtures;
    if(lightUV.x<=0.)return probeLight(p,ng,n);
    vec2 size=vec2(textureSize(atlas,0));
    vec2 a=lightUV*vec2(1.,size.x/size.y);
    skyPaths=textureLod(atlas,a,0.);
    solar=textureLod(atlas,a+vec2(0.,1./3.),0.);
    fixtures=textureLod(atlas,a+vec2(0.,2./3.),0.);
    vec4 light=decodeLight(skyPaths,solar.rgb,fixtures.rgb);
    // Reorient the cosine integral to follow the normal map. X and Y
    // must match the tracer's basis on oblique walls and horizontal floors.
    vec3 x=normalize(cross(ng,abs(ng.y)<.95?vec3(0.,1.,0.):vec3(0.,0.,1.)));
    vec3 y=cross(ng,x);
    vec2 gradient=(vec2(solar.a,fixtures.a)*255.-128.)/64.;
    float scale=clamp(1.+dot(gradient,vec2(dot(n,x),dot(n,y))),.27,2.31);
    return vec4(light.rgb*scale,light.a*sqrt(scale));
}
vec4 irradiance(vec3 p,vec3 ng){
    return irradiance(p,ng,ng);
}
vec3 perturb(vec3 ng,vec3 p,vec2 uv,vec2 xy){
    vec3 a=dFdx(p),b=dFdy(p);
    vec2 s=dFdx(uv),t=dFdy(uv);
    vec3 T=cross(b,ng)*s.x+cross(ng,a)*t.x;
    vec3 B=cross(b,ng)*s.y+cross(ng,a)*t.y;
    float k=inversesqrt(max(max(dot(T,T),dot(B,B)),1.e-16));
    return normalize(ng*sqrt(max(.1,1.-dot(xy,xy)))+(T*xy.x+B*xy.y)*k);
}
vec3 brdf(vec3 base,vec3 f0,vec3 n,vec3 v,vec3 l,float r){
    float nl=saturate(dot(n,l)),nv=max(.04,dot(n,v));
    vec3 h=normalize(v+l);
    float nh=saturate(dot(n,h)),vh=saturate(dot(v,h));
    float a=r*r, a2=a*a;
    float dd=1.+nh*nh*(a2-1.);
    float D=a2/max(.000001,dd*dd);
    float k=(r+1.)*(r+1.)*.125;
    float vis=.25/(mix(nv,1.,k)*mix(nl,1.,k));
    vec3 F=f0+(1.-f0)*pow5(1.-vh);
    return nl*((1.-F)*base+D*F*vis);
}
vec3 torchBounce(vec3 p,vec3 n){
    vec3 c=vec3(0.);
    for(int i=0;i<9;i++){
        vec3 d=bPosition[i]-p;
        float d2=dot(d,d);
        if(d2<25.){
            vec3 l=d*inversesqrt(max(.00001,d2));
            c+=bPower[i]*(saturate(dot(n,l))*saturate(dot(bNormal[i],-l))*(1.-smoothstep(8.,25.,d2))/(.25+d2));
        }
    }
    return c;
}
vec4 treeAt(int address){
    return texelFetch(fireTree,ivec2(address&1023,address>>10),0);
}
bool obstructed(int cursor,vec3 from,vec3 ray){
    if(cursor<0)return false;
    int end=int(treeAt(cursor).w);
    vec3 inv=1./(ray+vec3(.0000003));
    // Both the left child and the escape link are strictly forward.
    // The root's end address bounds traversal even in a dense corner.
    while(cursor<end){
        vec4 boxA=treeAt(cursor),boxB=treeAt(cursor+1);
        vec3 t=(boxA.xyz-from)*inv,s=(boxB.xyz-from)*inv;
        vec3 enter=min(t,s),leave=max(t,s);
        if(max(0.,max3(enter))<=min(1.,-max3(-leave))){
            int count=int(boxB.w);
            if(count==0){cursor+=2;continue;}
            for(int k=0;k<5;k++){
                if(k>=count)break;
                int j=cursor+2+3*k;
                vec3 a=treeAt(j).xyz,e=treeAt(j+1).xyz,h=treeAt(j+2).xyz;
                vec3 p=cross(ray,h);
                float det=dot(e,p);
                if(abs(det)<1.e-7)continue;
                vec3 w=from-a;
                float u=dot(w,p)/det;
                if(u<0.||u>1.)continue;
                vec3 q=cross(w,e);
                float v=dot(ray,q)/det;
                if(v<0.||v+u>1.)continue;
                float d=dot(h,q)/det;
                if(d>.003&&d<.991)return true;
            }
        }
        cursor=int(boxA.w);
    }
    return false;
}
float cachedShadow(vec3 from,vec3 source){
    float occluded=0.;
    for(int i=0;i<4;i++){
        vec3 ray=from-source-origins[i];
        vec2 uv=ray.xy/dot(abs(ray),vec3(1.));
        if(ray.z<0.)uv=(1.-abs(uv.yx))*(2.*step(vec2(0.),uv)-1.);
        vec2 at=clamp(floor((uv*.5+.5)*incidence.y),vec2(0.),vec2(incidence.y-1.));
        at+=vec2(incidence.y*float(i),incidence.x);
        vec4 plane=texelFetch(fireTree,ivec2(at),0);
        occluded+=step(plane.w+.003,dot(ray,plane.xyz));
    }
    return occluded*.25;
}
float fireVisibility(int i,vec3 p,vec3 ng,vec3 d,float d2){
    if(traceFire<.5||d2>42.||mirrorPass>.5||dot(ng,d)<.012)return 1.;
    if(i==0&&incidence.y>0.){
        float blocked=cachedShadow(p+ng*.019,p+d);
        return 1.-.816*blocked*(1.-smoothstep(22.,42.,d2));
    }
    // Each sub-pixel samples a different point within the moving flame.
    // Accumulating those samples produces a penumbra on the street.
    vec2 px=gl_FragCoord.xy+floor(time*60.)*vec2(1.17,4.13);
    vec3 jitter=vec3(hash(px),hash(px.yx*1.81),hash(px*1.67+1.37))-.5;
    vec3 from=p+ng*.019;
    vec3 ray=firePos[i]+jitter*vec3(.136,.29,.136)-from;
    bool blocked=obstructed(int(fireRoot[i]),from,ray);
    return blocked?mix(.184,1.,smoothstep(22.,42.,d2)):1.;
}
// The cell header and four indices share a texel. Empty cells cost one fetch
// regardless of the number of lights in the city or distance to the camera.
int lampCell(vec3 p){
    ivec3 q=ivec3(floor((p-GRID_ORIGIN)/CELL_WIDTH));
    if(any(lessThan(q,ivec3(0)))||any(greaterThanEqual(q,GRID_SHAPE)))return 0;
    int cell=q.x+GRID_SHAPE.x*(q.y+GRID_SHAPE.y*q.z);
    return int(treeAt(cell>>2)[cell&3]);
}
vec3 emissiveColour(vec4 power,vec3 lamp){
    float s=power.w;
    if(s==-2.){
        float t=time*7.938+lamp.x*5.826+lamp.z*1.991;
        return power.rgb*(.918+.086*sin(t)+.069*sin(2.43*t));
    }
    if(s==27.)return mix(power.rgb,vec3(.262,.71,.40),drive);
    if(s==14.)return power.rgb*reelGlow;
    if(s==37.)return power.rgb*stopPower;
    if(s==35.)return power.rgb*(.387+callPower);
    if(s>=32.&&s<35.)return power.rgb*delivered[int(s)-32];
    if(s>=0.){
        if(mod(floor(received/exp2(s)),2.)>.5)return vec3(.011,.057,.041);
        return power.rgb*(.813+.327*sin(time*4.86));
    }
    return power.rgb*(.985+.015*sin(lamp.x+time*15.53));
}
// Each lamp has a ray-traced, octahedral range map. Reflect taps across a
// folded edge instead of bleeding depth from the next square in the atlas.
float lampTap(highp sampler2DArray source,ivec2 st,ivec3 tile,int side,int channel,float compare){
    if(st.x<0||st.x>=side)st=ivec2(st.x<0?-st.x-1:2*side-st.x-1,side-1-st.y);
    if(st.y<0||st.y>=side)st=ivec2(side-1-st.x,st.y<0?-st.y-1:2*side-st.y-1);
    float limit=texelFetch(source,tile+ivec3(st,0),0)[channel];
    return step(compare,limit*limit);
}
float lampShadow(highp sampler2DArray source,int id,vec3 dir,float r,vec3 n){
    int side=textureSize(source,0).x/4;
    vec3 q=dir+n*.014;
    float d=max(length(q),.0001);
    vec3 a=q/max(.0001,dot(abs(q),vec3(1.)));
    vec2 o=a.xz;
    if(a.y>0.)o-=a.y*(2.*step(vec2(0.),o)-1.);
    vec2 uv=(o*.5+.5)*float(side)-.5;
    ivec2 lo=ivec2(floor(uv));
    ivec3 tile=ivec3((id%4)*side,(id/4%4)*side,int(roseIndex)+1+id/48);
    int channel=id%48/16;
    float slope=1.-saturate(dot(n,-q)/d);
    float bias=.011+d*(2.4+9.2*slope)/float(side);
    float compare=(d-bias)/r;
    float a0=lampTap(source,lo,tile,side,channel,compare);
    float a1=lampTap(source,lo+ivec2(1,0),tile,side,channel,compare);
    float a2=lampTap(source,lo+ivec2(0,1),tile,side,channel,compare);
    float a3=lampTap(source,lo+ivec2(1,1),tile,side,channel,compare);
    vec2 t=fract(uv);
    return mix(mix(a0,a1,t.x),mix(a2,a3,t.x),t.y);
}
// leaf optics
vec3 litSurface(vec3 base,vec3 f0,float rough,vec3 ng,vec3 n,vec3 v,vec3 p,vec3 relief){
    vec4 ir=irradiance(p,ng,n);
    ir.a*=ir.a;
    vec3 skylight=vec3(.178,.227,.264)*ir.a*skyGain;
    vec3 incident=skylight+ir.rgb*.79*gi+.0019*skyGain+lightning*.34*ir.a;
    vec3 result=(base+f0*.21)*incident*relief.z;
    float nl=dot(ng,sunDir);
    #ifdef SALVAGE
    if(foliage()){
        result=canopyLight(base,f0,rough,ng,n,v,p,incident);
    }else
    #endif
    if(nl>-.045){
        float sh=directShadow(p,ng)*relief.x;
        #ifdef SALVAGE
          vec3 filterLight=mariners(p,rockMaps);
        #else
          vec3 filterLight=mariners(p,diffuseMaps);
        #endif
        result+=sh*sunTint*filterLight*brdf(base,f0,n,v,sunDir,rough)*smoothstep(-.05,.055,nl);
    }
    if(beaconOn>.5&&p.y>6.&&p.z< -61.){
        vec3 off=p-lightPoint;
        float beam=beamEnergy(off);
        result+=beaconTint*beam*brdf(base,f0,n,v,-normalize(off),max(.31,rough));
    }
    if(flashOn>.5){
        vec3 d=flashOrigin-p;
        float d2=dot(d,d);
        vec3 l=d*inversesqrt(max(d2,.0001));
        float alignment=dot(-l,flashDir);
        if(alignment>flashCone.x&&d2<flashCone.z*flashCone.z){
            float cone=smoothstep(flashCone.x,flashCone.y,alignment);
            float hotspot=.48+.52*smoothstep(.984,.9997,alignment);
            float beam=attenuation(max(.28,d2),flashCone.z)*cone*hotspot;
            result+=brdf(base,f0,n,v,l,rough)*flashColour*beam*relief.y*torchShadow(p+ng*.012);
        }
        result+=gi*base*torchBounce(p,n);
    }
    for(int i=0;i<3;i++){
        vec4 source=vec4(firePos[i],1.);
        if(i==0&&incidence.y>0.)source=texelFetch(fireTree,ivec2(0,int(incidence.x+incidence.y)),0);
        vec3 d=source.xyz-p;
        float d2=dot(d,d);
        if(d2<fireRange*fireRange){
            vec3 l=d*inversesqrt(max(d2,.006));
            float visibility=fireVisibility(i,p,ng,d,d2);
            result+=fireColour[i]*source.w*brdf(base,f0,n,v,l,rough)*attenuation(.21+d2,fireRange)*visibility;
        }
    }
    int header=lampCell(p);
    vec4 indices=vec4(0.);
    for(int i=0;i<MAX_LAMPS;i++){
        if(i>=(header&63))break;
        if((i&3)==0)indices=treeAt((header>>6)+(i>>2));
        int id=int(indices[i&3]);
        vec4 lamp=treeAt(FIRST_LAMP+id*2);
        vec3 d=lamp.xyz-p;
        float r=lamp.w;
        float d2=dot(d,d);
        if(d2<r*r){
            vec3 l=d*inversesqrt(max(d2,.001));
            vec3 light=emissiveColour(treeAt(FIRST_LAMP+id*2+1),lamp.xyz);
            #ifdef SALVAGE
              float visibility=lampShadow(rockMaps,id,-d,r,ng);
            #else
              float visibility=lampShadow(diffuseMaps,id,-d,r,ng);
            #endif
            result+=light*(brdf(base,f0,n,v,l,max(.28,rough))+.073*base)*attenuation(.158+d2,r)*mix(.084,1.,visibility);
            #ifndef SALVAGE
            // The bath reflects the whole red dome, including its wire guard.
            if(rough<.144&&ng.y>.93&&(paint.a==F_BATH||paint.a==F_BILL&&paint.g==3.)){
                vec3 ray=reflect(-v,n);
                vec2 offset=ray.xz*((d.y+.142)/max(.029,ray.y))-d.xz;
                float r=length(offset);
                float edge=1.-smoothstep(.148,.211,r);
                float bars=smoothstep(.009,.022,abs(fract((offset.x+offset.y*.127)*16.45+.5)-.5)*.061);
                float sheen=.029+.439*pow5(1.-saturate(dot(n,v)));
                result+=vec3(4.23,.126,.017)*sheen*visibility*edge*(.721+.279*bars);
            }
            #endif
        }
    }
    return result;
}
#ifdef WINDOW
// through glass
#else
float plot(vec2 p,vec2 target,float angle){
    vec2 pt=(target-radarOrigin.xz)*vec2(1.,-1.)/183.;
    float trail=fract((angle-atan(pt.x,pt.y))/(2.*PI));
    return exp(-length(p-pt)*57.)*(.51+4.2*exp(-trail*7.));
}
vec3 radar(vec2 p){
    float radial=length(p);
    if(radial>.971)return vec3(.0019,.0027,.0028);
    float sweep=time*1.173;
    float a=atan(p.x,p.y);
    float tail=fract((sweep-a)/(2.*PI));
    float lines=abs(fract(radial*5.18+.5)-.5);
    float grid=1.-smoothstep(.0,.019,lines);
    float axes=1.-smoothstep(.0,.006,min(abs(p.x),abs(p.y)));
    float ticks=step(.873,radial)*(1.-smoothstep(.012,.08,abs(fract(a*15.278+.5)-.5)));
    float echo=(.111+.147*hash(floor(p*159.)))*exp(-tail*12.);
    vec2 at=radarOrigin.xz+p*vec2(183.,-183.);
    float shore=1.-smoothstep(.0,4.,abs(at.y+80.+sin(at.x*.37)*1.9));
    float wall=(1.-smoothstep(.0,3.4,abs(at.y+121.5)))*step(12.1,abs(at.x+17.35))*step(abs(at.x),126.);
    float top=echo*(.33+(shore+wall)*3.13)+.019+grid*.071+ticks*.135+axes*.044;
    float boat=plot(p,boatPosition.xz,sweep);
    float point=plot(p,lightPoint.xz,sweep)*mod(floor(received/32768.),2.);
    return vec3(.078,.613,.327)*(top+boat)+vec3(.971,.664,.159)*point;
}
void main(){
    vec3 p=worldPos;
    if(mirrorPass>.5){
        if(mirrorPass>2.5){if(p.y<mirrorPlane-.21)discard;}
        else if(mirrorPass>1.5?p.y>mirrorPlane-.016:p.y<mirrorPlane+.016)discard;
    }
    vec3 ng=normalize(geom)*(gl_FrontFacing?1.:-1.);
    vec3 eye=cameraPosition-p;
    float distanceToEye=length(eye);
    vec3 v=eye/distanceToEye;
    float layer=floor(paint.a+.5);
    float finish=layer;
    #ifndef SALVAGE
      if(finish>=32.)layer=finish==43.||finish==50.||finish==51.||finish==53.?19.:6.;
    #else
      finish=-1.;
    #endif
    if(finish==F_CINDER)layer=12.;
    bool printed=finish>=44.&&finish<=46.||finish==F_STOP||finish==F_BILL;
    vec2 local=printed?vec2(p.x+.71*p.z,p.y-p.z*.59)*.69:st;
    vec3 relief=vec3(1.);
    vec2 screenX=dFdx(local),screenY=dFdy(local);
    vec2 uvMaterial=local;
    #if !defined(SALVAGE) && !defined(WINDOW)
      relief=traceHeight(uvMaterial,screenX,screenY,p,ng,v,finish);
    #endif
    vec4 texel=textureGrad(diffuseMaps,vec3(uvMaterial,layer),screenX,screenY);
    #ifdef SALVAGE
      if(texel.a<.365)discard;
      texel.rgb=clamp(texel.rgb/texel.a,0.,1.);
    #endif
    vec3 d=texel.rgb;
    vec3 maps=textureGrad(normalMaps,vec3(uvMaterial,layer),screenX,screenY).rgb;
    vec3 tint=paint.rgb/255.;
    if(finish==43.||finish==69.)tint=vec3(.351,.367,.343);
    vec2 stainUV=vec2(p.x+p.z*.86,p.y-p.z*.68+p.x*.11);
    vec3 wear=texture(grainMap,stainUV*.107).rgb;
    float dry=texture(grainMap,stainUV*.713).y;
    vec3 base=pow(d*tint,vec3(2.2));
    float rough=clamp(maps.b*.79+.13,.14,.95);
    float metallic=float(layer==5.||layer==6.||layer==17.||layer==20.)*.5;
    float orient=abs(ng.y);
    if(finish>=32.&&finish<38.){
        // Runoff from the bulwarks exposes red oxide along the welds.
        vec2 q=st*4.87;
        float t=texture(grainMap,vec2(q.x*.133,q.y*.018)).r;
        float wash=texture(grainMap,vec2(q.x*.65,q.y*.031)).g;
        vec3 grain=texture(grainMap,st*4.731).rgb;
        float seam=smoothstep(.474,.492,abs(fract(q.x*.198+floor(q.y*.65)*.823)-.5));
        float salt=smoothstep(.43,.78,wear.z-.073*t+dry*.133);
        float crust=texture(diffuseMaps,vec3(st*1.806,5.)).r;
        float rim=clamp(1.-abs(p.y-3.49)*3.,0.,1.);
        float rust=smoothstep(.48,.63,t*.674+wash*.43+grain.b*.21+seam*.071+rim*.18-.173);
        vec3 colour=vec3(.067,.11,.138);
        if(finish<=33.)colour=vec3(.264,.049,.024);
        if(finish==35.)colour=vec3(.045,.074,.084);
        if(finish==36.)colour=vec3(.518,.51,.397);
        if(finish==37.)colour=vec3(.112,.067,.044);
        vec3 ox=mix(vec3(.076,.027,.009),vec3(.334,.085,.023),crust);
        base=mix(colour*(.57+salt*.41+.25*dry),ox,rust);
        base*=mix(vec3(.58),vec3(1.47),d.ggg)*(.99-.22*seam);
        rough=mix(.46,.85,rust);
        metallic=.21;
    }
    if(finish>=32.&&finish<38.){
        vec2 mark=(st*4.87-vec2(1.079,8.76))/vec2(7.604,1.828);
        mark.y=1.-mark.y;
        if(!gl_FrontFacing)mark.x=1.-mark.x;
        if(all(greaterThan(mark,vec2(0.)))&&all(lessThan(mark,vec2(1.)))){
            vec4 decal=texture(letters,shipMark.xy+mark*shipMark.zw);
            float chip=smoothstep(.15,.40,dry*.52+.48*wear.g);
            base=mix(base,pow(decal.rgb,vec3(2.2))*(.53+.47*d.b),decal.a*chip);
        }
    }
    bool printInBath=finish==F_BILL&&paint.g>2.5&&paint.g<3.5;
    if(printed){
        vec4 ink=finish==F_BILL?texture(diffuseMaps,vec3(st,billIndex+floor(paint.r+.5))):texture(letters,st);
        if(ink.a<.416)discard;
        float inkWear=texture(grainMap,local*1.374).g;
        if((finish==44.||finish==F_BILL&&paint.g<.5)&&inkWear*.54+.25*dry+.21*wear.y<.292)discard;
        if(printInBath){
            // The print enters the solution from one corner. Shadows reach
            // density first, followed by half tones and the unexposed margin.
            vec2 q=(st-printMark.xy)/printMark.zw;
            vec2 flow=texture(grainMap,q*.561+vec2(.043,-.036)*printAge).gb;
            float arrival=length(q*vec2(1.,.57))*.723+.28*flow.x+.44*inkWear;
            float reached=printAge-arrival;
            vec3 transition=smoothstep(vec3(0.),2.63+1.051*ink.rgb,vec3(reached));
            vec3 paper=vec3(.961,.93,.842)*(.991+.018*flow.r);
            ink.rgb=mix(paper,ink.rgb,transition);
        }
        if(finish==F_BILL&&paint.g>3.5){
            vec2 dial=((st-timerMark.xy)/timerMark.zw-.5)*vec2(2.,-2.);
            float phase=printAge>=0.&&printAge<6.?printAge*10.:floor(time)+smoothstep(.85,1.,fract(time));
            float a=phase*PI/30.;
            vec2 hand=vec2(sin(a),cos(a));
            vec2 offset=dial-hand*clamp(dot(dial,hand),-.19,.824);
            float thickness=length(offset);
            float coverage=1.-smoothstep(.014,.023+min(.154,fwidth(thickness)),thickness);
            ink.rgb=mix(ink.rgb,vec3(.98,.371,.172),coverage);
        }
        base=pow(ink.rgb,vec3(2.2))*(.81+.39*d.g);
        rough=finish==46.||finish==F_BILL&&paint.g>1.5?.41:.77;
        metallic=.032;
    }
    if(finish==52.){
        vec2 tile=p.xz/.356;
        vec2 edge=abs(fract(tile)-.5);
        float grout=smoothstep(.472,.497,max(edge.x,edge.y));
        float colour=mod(floor(tile.x)+floor(tile.y),2.);
        vec3 dirt=texture(diffuseMaps,vec3(p.xz*.39,19.)).rgb;
        base=mix(vec3(.033,.043,.039),vec3(.641,.568,.451),colour)*pow(dirt,vec3(1.6));
        base=mix(base,vec3(.086,.079,.062),grout);
        rough=.326+.104*dry+.42*grout;metallic=.02;
    }
    if(finish==63.){
        vec2 tile=p.xz/.38;
        vec2 edge=abs(fract(tile)-.5);
        float grout=smoothstep(.48,.498,max(edge.x,edge.y));
        float code=hash(floor(tile)+31.);
        float stripe=step(.51,mod(floor(tile.x),12.))*step(.51,mod(floor(tile.y),12.));
        vec3 vinyl=mix(vec3(.039,.124,.115),vec3(.43,.483,.424),stripe);
        vec3 dirt=texture(diffuseMaps,vec3(p.xz*.419,19.)).rgb;
        base=(.731+.314*code)*vinyl*pow(dirt,vec3(1.83));
        base=mix(base,vec3(.045,.051,.032),max(grout,1.-step(.044,code)));
        rough=.367+.144*dry+.241*grout;
        metallic=.04;
    }
    if(finish==47.){
        vec2 paintUV=vec2(p.x+p.z*.772,p.y-p.z*.36)*.873;
        vec3 oxide=texture(diffuseMaps,vec3(paintUV,5.)).rgb;
        float dirt=texture(grainMap,paintUV*.417).b;
        float drainage=texture(grainMap,paintUV*vec2(2.7,.225)).r;
        float chips=smoothstep(.53,.633,dirt*.32+dry*.354+oxide.x*.319+(.65-p.y)*.137+drainage*.131);
        base=mix(pow(tint,vec3(2.2))*(.221+.839*d.g)*(.677+.39*drainage),pow(oxide,vec3(2.2))*vec3(.961,.569,.197),chips);
        float moss=smoothstep(.541,.78,dirt*.71+dry*.207+ng.y*.137);
        base=mix(base,vec3(.051,.063,.017)*(.461+dry),moss*.886);
        metallic=mix(.29,.12,chips);
        rough=mix(.307,.879,chips);
    }
    if(finish==48.){
        metallic=.8;rough=.183;
        base=vec3(.018,.027,.032)*(.2+wear.g*1.04);
    }
    if(finish==49.){
        metallic=.24;rough=.24;
        base=pow(tint,vec3(2.2))*(.619+.221*dry+.151*sin(local.x*156.));
    }
    float dark=1.;
    vec2 slopes=(maps.rg*2.-1.)*(printed?.26:1.);
    if(finish==F_NICKEL){
        float rust=texture(grainMap,vec2(p.x-p.z*.877,p.y)*4.).g;
        float corrosion=smoothstep(.485,.689,wear.g*.39+rust*.254+dry*.246+maps.b*.196);
        base=mix(pow(tint,vec3(2.2))*(.768+.35*d.r),vec3(.098,.053,.025),corrosion);
        rough=.155+.113*wear.b+.592*corrosion;
        metallic=.881-.44*corrosion;
        slopes*=.118+.4*corrosion;
    }
    #if !defined(SALVAGE) && !defined(WINDOW)
      if(finish==F_COAT)base=panelCoat(tint,p,rough,metallic,slopes);
    #endif
    if(finish==F_AIRFRAME){
        vec2 saltUV=vec2(p.z-.71*p.x,p.y+.54*p.x+.36*p.z);
        vec3 grain=texture(grainMap,saltUV*1.017).rgb;
        vec3 chip=texture(diffuseMaps,vec3(saltUV*1.239,5.)).rgb;
        float runoff=texture(grainMap,vec2(p.z+p.x*.567,p.y*.134)*1.68).r;
        float sunward=.08*ng.y;
        float bare=smoothstep(.578,.638,.407*grain.g+.306*dry+.24*chip.r+.1*runoff);
        float seal=smoothstep(.56,.71,.381*wear.b+.34*grain.b+.323*dry);
        vec3 enamel=pow(tint,vec3(2.2))*(.451+.36*d.r+.31*runoff+sunward);
        base=mix(enamel,mix(vec3(.234,.204,.166),vec3(.074,.034,.016),grain.r),bare);
        base*=1.-.569*seal;
        metallic=.157+bare*.54;
        rough=.333+.319*grain.b+.136*bare;
        slopes*=.257+.53*bare;
    }
    if(finish==F_PULL){
        base=pow(tint,vec3(2.2))*(.346+.53*d.r+.133*dry);
        rough=.37+.097*dry;
        metallic=.069;
        slopes*=.39;
    }
    if(finish==F_LITTER){
        vec3 fleck=texture(grainMap,st*.932).rgb;
        float mid=abs(st.x-.5);
        float rib=1.-smoothstep(.006,.028,mid);
        float vein=abs(fract((st.y-mid*.31)*9.64)-.5);
        float dryEdge=smoothstep(.353,.591,mid+.151*fleck.b);
        base=pow(tint,vec3(2.2))*(.237+.458*d.r+fleck.g*.498+.31*rib+.12*(1.-smoothstep(.04,.13,vein)));
        base*=1.-.493*dryEdge;
        metallic=.029;
        rough=.192+.26*dryEdge+.089*fleck.b;
        slopes*=.16;
    }
    if(finish==F_VINYL){
        vec2 uv=vec2(p.z-.53*p.x,p.y+.364*p.z+.72*p.x);
        float grain=texture(grainMap,uv*5.16).g;
        float faded=smoothstep(.54,.747,dry*.45+wear.b*.316+grain*.285);
        base=mix(pow(tint,vec3(2.2))*(.49+.389*d.r+.206*grain),
                 vec3(.241,.133,.058)*(.35+.77*grain),faded);
        rough=.286+.121*grain+.241*faded;
        slopes*=.157+.292*faded;
        metallic=.019;
    }
    if(finish==F_FLYING){
        // The airframe in flight has its original enamel finish. Use UVs
        // for the small scuffs so they move with the plane.
        base=pow(tint,vec3(2.2))*(.829+.188*texture(grainMap,st*1.739).r);
        slopes*=.074;
        metallic=.141;
        rough=.27;
    }
    if(finish==F_SAFETY){
        slopes*=.016;
        base=vec3(.031,.043,.037);
        metallic=.111;
        rough=.172;
    }
    if(finish==F_PRISM){
        // A pressed glass lens divides the silver reflector into narrow
        // vertical facets. Filter the fluting when the whole lamp is small.
        vec2 q=local*vec2(659.,203.);
        float resolved=1.-smoothstep(1.2,3.1,fwidth(q.x));
        float rib=(.68*sin(q.x)+.32*sin(q.x*3.))*resolved;
        float ridge=abs(fract(q.y*.15915)-.5);
        float tarnish=smoothstep(.582,.71,dry*.62+d.r*.43);
        slopes=vec2(.271*rib,.119*cos(q.y)*resolved)+.041*slopes;
        vec3 crown=vec3(.246,.235,.201)*(.776+.217*rib+ridge*.161);
        base=mix(crown,vec3(.122,.069,.037),tarnish);
        rough=.163+.283*tarnish;
        metallic=.412;
    }
    float porous=0.;
    float contact=0.;
    float wake=0.;
    #ifdef SALVAGE
    if(foliage()){
        pigments(base,rough,layer,tint,d,wear,dry);
        metallic=0.;
        slopes*=.81;
    }
    if(layer==62.||layer==63.||(layer>=83.&&layer<=85.)){
        // The scans supply the large forms and colour. Layer metrically
        // tiled granite over their baked UVs for fractured edges up close.
        vec3 w=abs(ng);
        w=w*w*w;
        w/=max(.0001,w.x+w.y+w.z);
        vec3 q=p*.226;
        vec3 stone=texture(rockMaps,vec3(q.zy,24.)).rgb*w.x
                  +texture(rockMaps,vec3(q.xz,25.)).rgb*w.y
                  +texture(rockMaps,vec3(q.xy,24.)).rgb*w.z;
        float shelf=.5+.5*smoothstep(-1.,.09,p.y+.4*wear.r);
        float salt=smoothstep(.623,.832,wear.b+.21*dry);
        vec3 flecks=texture(rockMaps,vec3(stainUV*.828,25.)).rgb;
        float grain=dot(flecks,vec3(.71,1.12,.48));
        vec3 scale=vec3(.701,.917,1.176);
        base=mix(base,stone*stone*scale, .667)*(.271+.92*grain)*shelf;
        base*=.81+.37*salt;
        local=abs(ng.y)>.709?q.xz:abs(ng.x)>abs(ng.z)?q.zy:q.xy;
        vec2 crack=texture(rockNormals,vec3(local,24.)).rg*2.-1.;
        vec2 fine=texture(rockNormals,vec3(local*4.34,25.)).rg*2.-1.;
        slopes=slopes*.378+crack*.794+fine*.65;
        metallic=0.;
        rough=.267+.367*shelf;
    }
    #else
    if(finish==F_FOREST){
        // Vertex colours encode forest cover, worn footpaths and the
        // conservatory floor. Submetre variation hides the grid along edges.
        vec3 noise=texture(grainMap,p.xz*vec2(.158,.222)).rgb;
        float warp=(noise.g-.5)*.63+(dry-.5)*.257;
        float brush=smoothstep(.113,.928,tint.r+warp*.6);
        float marks=smoothstep(.121,.863,tint.g+warp);
        float paving=smoothstep(.144,.83,tint.b+.49*warp);
        float litter=smoothstep(.167,.75,noise.r*.393+noise.b*.256+dry*.15+wear.g*.473-.124);
        vec2 dirtUV=st+vec2(.056,-.033)*noise.xy;
        vec2 pathUV=st*1.346;
        float floorLayer=tint.b>.1?28.:11.;
        vec3 road=texture(diffuseMaps,vec3(st*1.551,floorLayer)).rgb;
        vec3 earth=texture(diffuseMaps,vec3(dirtUV,26.)).rgb;
        vec3 leaves=texture(diffuseMaps,vec3(st*1.194,27.)).rgb;
        vec3 trail=texture(diffuseMaps,vec3(pathUV,22.)).rgb;
        vec2 roadN=texture(normalMaps,vec3(st*1.551,floorLayer)).rg;
        vec2 earthN=texture(normalMaps,vec3(dirtUV,26.)).rg;
        vec2 leafN=texture(normalMaps,vec3(st*1.194,27.)).rg;
        vec2 trailN=texture(normalMaps,vec3(pathUV,22.)).rg;
        vec3 soil=mix(earth*vec3(.79,.848,.711),leaves*vec3(.888,.922,.788),litter);
        soil=mix(soil,trail*vec3(.969,.835,.683),marks);
        float natural=brush*(1.-paving);
        vec3 albedo=mix(road*vec3(.786,.858,.931),soil,natural);
        base=pow(albedo,vec3(2.2))*(.61+.58*noise.g+.13*wear.b);
        slopes=(mix(roadN,mix(mix(earthN,leafN,litter),trailN,marks),natural)*2.-1.)*1.24;
        metallic=0.;
        rough=.617+.263*natural;
        porous=natural*(1.-.6*marks);
    }
    if(finish==51.){
        float edge=max(abs(st.x-.5),abs(st.y-.5));
        float seam=smoothstep(.479,.487,edge)+.336*smoothstep(.488,.499,abs(fract(st.x*4.0)-.5));
        float rib=sin(st.x*1131.)*sin(st.y*968.)*(1.-smoothstep(.78,2.6,distanceToEye));
        float stain=smoothstep(.32,.61,dry*.34+wear.r*.42+wear.b*.24);
        base=pow(tint,vec3(2.2))*(.068+.711*d.g)*(.67+.34*stain-.21*seam+.042*rib);
        rough=.668+.12*stain-.136*dry;
        metallic=0.;
        slopes*=.35;
    }
    if(finish==53.){
        float yarn=.47+.36*sin(st.x*891.)+.17*sin(st.y*1497.);
        float weave=mix(yarn,.51,smoothstep(.52,1.9,distanceToEye));
        base=pow(tint,vec3(2.2))*(.214+d.g*.556+.097*weave)*(.81+.32*wear.g);
        rough=.849;
        metallic=0.;
        slopes*=.41;
    }
    if(finish==11.||finish==16.||finish==50.){
        // Shattered pavement, worn paint and leaf mould share the same
        // fracture field, so cracks keep going through a road marking.
        vec3 field=texture(grainMap,p.xz*vec2(.043,.068)).rgb;
        vec2 warp=texture(grainMap,p.xz*.192).rb-.5;
        vec2 uv=(p.xz+.49*warp+field.rb*1.65)*.234;
        vec3 crackMap=texture(normalMaps,vec3(uv,14.)).rgb;
        vec3 plate=texture(diffuseMaps,vec3(uv,14.)).rgb;
        float crack=1.-smoothstep(.286,.474,plate.r);
        float broken=smoothstep(.336,.672,field.b+.33*warp.x);
        vec2 chart=(p.xz-groundChart.xy)*groundChart.zw;
        vec4 bed=texture(diffuseMaps,vec3(chart,siltIndex));
        float reach=(1.-smoothstep(.17,.276,abs(p.y)))*step(.82,ng.y);
        bed*=reach;
        float weight=1.-.757*smoothstep(.018,.134,p.y);
        float fines=bed.r*(weight*.785+.215);
        contact=bed.b*weight;
        wake=bed.a;
        float edge=.219*bed.g+.071*fines-.141*wake;
        float dirt=smoothstep(.563,.768,field.r+warp.y*.177+.245*(dry-.5)+edge);
        float chips=smoothstep(.537,.822,field.g+.28*(wear.g-.5)+.385*(dry-.5)+.174*fines-.066*wake);
        if(finish==50.){
            vec3 scratch=texture(grainMap,p.xz*1.356).rgb;
            float pigment=.312*scratch.r+.282*dry+.19*wear.g+.216*field.r;
            if(pigment<.428+.321*crack*broken+.214*dirt+.078*chips)discard;
            base*=.47+1.02*(pigment-.28);
            metallic=0.;
        }else{
            vec2 mixUV=p.xz*vec2(.332,-.332)+.072*warp;
            vec3 debris=texture(diffuseMaps,vec3(mixUV,22.)).rgb;
            vec2 dn=texture(normalMaps,vec3(mixUV,22.)).rg*2.-1.;
            vec3 leaf=texture(diffuseMaps,vec3(mixUV*1.48,8.)).rgb;
            vec2 ln=texture(normalMaps,vec3(mixUV*1.48,8.)).rg*2.-1.;
            float leaves=dirt*smoothstep(.138,.381,leaf.g+dirt*.188);
            vec3 aggregate=pow(debris*vec3(.775,.755,.677),vec3(2.2));
            float banks=smoothstep(.411,.81,fines*.791+.306*warp.y+.597*dry-.118);
            aggregate=mix(aggregate,vec3(.079,.058,.035)*(.39+debris.g*1.227),banks);
            leaves*=1.-wake*.771;
            base=mix(base,aggregate,chips*.88);
            base=mix(base,pow(leaf,vec3(2.2)),leaves);
            base*=mix(.73,1.15,smoothstep(.326,.655,field.b));
            slopes=mix(slopes,dn,chips);
            slopes=mix(slopes,ln,leaves);
            porous=max(.721*chips,.968*leaves);
            porous=max(porous,banks*.841);
            base*=1.-.42*wake*smoothstep(.167,.673,wear.b+.128*dry);
        }
        float fissure=broken*(1.-porous);
        base*=1.-.819*crack*fissure;
        slopes=slopes*1.37+(crackMap.xy*2.-1.)*fissure*1.63;
        porous=max(porous,crack*broken*.661);
    }
    #endif
    // Dirt settles near the flood line. A separate elongated field drives runoff.
    bool hardSurface=true;
    #ifdef SALVAGE
    hardSurface=!foliage();
    #endif
    if(hardSurface&&orient<.35){
        float h=p.y+.16*wear.b+.047*dry;
        float seep=texture(grainMap,vec2((p.x+p.z)*.53,p.y*.057)).r;
        float leak=smoothstep(.38,.83,seep+dry*.155);
        dark*=1.-.33*leak;
        float tide=1.-smoothstep(1.07,1.37,h);
        float trace=1.-smoothstep(.0,.095,abs(h-1.285));
        base*=mix(vec3(1.),vec3(.48,.65,.54),tide);
        dark*=1.-.42*trace;
        dark*=mix(.48,1.,smoothstep(.06,.45,h));
        rough-=.135*leak+.12*tide;
    }
    float water=0.;
    vec2 splashes=vec2(0.);
    if(hardSurface&&ng.y>.84&&p.y<.021&&p.y>-.075){
        vec3 damp=texture(grainMap,p.xz*.084).rgb;
        float wetness=dot(damp,vec3(.49,.18,.33))+.16*(dry-.5)+.064*(wear.r-.5)-porous*.169+.056*wake-.036*contact;
        #ifndef SALVAGE
        if(rain>.001&&distanceToEye<18.&&mirrorPass<.5){
            float cover=rainHeight(p)-p.y;
            float open=1.-smoothstep(.036,.091,cover);
            wetness+=rain*open*.076;
            if(open>.01)splashes=ringsAt(p)*open;
        }
        #endif
        float wet=smoothstep(.312,.529,wetness);
        water=smoothstep(.519,.553,wetness)*waterOn;
        base*=1.-.44*wet;
        rough=mix(rough,.325,wet);
        rough=mix(rough,.105,water);
        vec2 ripple=texture(grainMap,p.xz*.27+vec2(-time*.009,time*.004)).rg-.5;
        slopes=mix(slopes,ripple*.057,water);
    }
    if(hardSurface)base*=dark*mix(.68,1.16,wear.r)*mix(.83,1.09,dry);
    if(finish==F_TIN||finish==F_BRASS){
        // Stamped tin and its winding key were kept above the waterline.
        // Small local scratches stay put as the tray moves out over the sea.
        float scuff=texture(grainMap,st*3.719).b;
        float chip=smoothstep(.654,.817,scuff*.49+.51*maps.b);
        base=mix(pow(tint,vec3(2.2)),vec3(.39,.337,.265),chip)*(.68+.62*d.r);
        metallic=finish==F_BRASS?.892:.286+.622*chip;
        rough=.158+.27*scuff;
        slopes*=.136;
    }
    if(finish==F_OPTIC){
        base=vec3(.001,.003,.004);
        metallic=.89;
        rough=.114;
        slopes*=.013;
    }
    if(finish==F_INSERT){
        base=pow(texture(diffuseMaps,vec3(st,insertIndex)).rgb,vec3(2.2));
        rough=paint.r<.5?.51:paint.r>2.5?.638:.194;
        slopes*=.028;
        metallic=.037;
    }
    if(finish==F_GLAZE||finish==F_FLINT||finish==F_DREGS){
        // The inside of a cup and its outside see the same stains.
        vec3 weights=ng*ng;
        vec3 film=texture(grainMap,p.xy*2.863).rgb*weights.z+
                  texture(grainMap,p.xz*2.863).rgb*weights.y+
                  texture(grainMap,p.zy*2.863).rgb*weights.x;
        vec3 grain=texture(grainMap,p.xy*12.73).rgb*weights.z+
                   texture(grainMap,p.xz*12.73).rgb*weights.y+
                   texture(grainMap,p.zy*12.73).rgb*weights.x;
        float dried=smoothstep(.613,.817,film.r*.316+film.b*.429+.347*grain.g+.32*(grain.r-.6));
        base=pow(tint,vec3(2.2));
        rough=.136+.068*grain.b+.276*dried;
        metallic=.023;
        slopes*=.037+.187*dried;
        if(finish==F_GLAZE||finish==F_DREGS&&tint.r>.65){
            if(finish==F_DREGS){
                vec2 q=st+vec2(.112,-.043);
                float r=length(q)+.043*(grain.g-.5)+.095*(film.b-.5);
                float stain=(1.-smoothstep(.032,.104,abs(r-.619)))*smoothstep(.13,.61,film.r+.277*grain.g);
                float filmRing=(1.-smoothstep(.39,.65,r))*.432;
                dried=max(dried,(stain+filmRing)*(.481+.577*grain.g)*smoothstep(.136,.611,film.b));
            }
            vec3 coffee=mix(vec3(.087,.031,.01),vec3(.198,.109,.064),grain.r);
            base=mix(base,coffee,dried*.86)*(.746+.208*film.g+.114*grain.r);
        }else if(finish==F_FLINT){
            float path=1.-saturate(dot(ng,v));
            base=base*(.316+.153*grain.g)*exp(-path*path*2.4);
            rough=.122+.222*dried;
            metallic=.144;
            base=mix(base,vec3(.049,.042,.027)*film.g,dried*.457);
        }else{
            float residue=smoothstep(.292,.764,.62*film.g+.318*grain.g);
            base*=.052+residue*residue*1.08;
            rough=.131+.416*residue;
            slopes*=.14+residue;
        }
    }
    if(finish==F_BAKELITE){
        float stain=texture(grainMap,st*4.36).b;
        base=pow(tint,vec3(2.2))*(.213+.48*d.g+.32*stain);
        rough=.166+.21*stain;
        metallic=.117;
        slopes*=.052;
    }
    if(finish==F_BATH||printInBath){
        vec2 drift=p.xz*1.144+vec2(.0117,-.0195)*time;
        vec2 q=texture(grainMap,drift).gb-.5;
        vec2 current=texture(grainMap,p.xz*2.379-q*.22+vec2(.016*time)).rg-.5;
        float surge=printAge>0.?smoothstep(0.,.9,printAge)*(1.-smoothstep(1.32,4.75,printAge)):0.;
        slopes=(current+q*.773)*(.021+.083*surge);
        rough=.129;
        metallic=.019;
        base*=printInBath?1.03:.552;
    }
    if(finish==F_BONE){
        vec2 pith=vec2(p.x+.674*p.y,p.z-.959*p.y);
        vec3 grain=texture(diffuseMaps,vec3(pith*1.613,10.)).rgb;
        vec3 detail=texture(grainMap,pith*6.817).rgb;
        vec3 pores=texture(normalMaps,vec3(pith*2.87,2.)).rgb;
        float patina=smoothstep(.371,.742,dot(grain,vec3(.411,.37,.219))*.651+.349*detail.g);
        float age=.841+.136*ng.y+.159*dry;
        base=pow(tint,vec3(2.2))*age*(.456+.284*patina+.334*detail.b);
        base*=mix(vec3(.793,.612,.428),vec3(1.),smoothstep(.031,.463,grain.r));
        rough=.517+.218*grain.g+.087*detail.g;
        metallic=0.;
        slopes=(pores.rg-.5)*.283;
    }
    if(finish==F_CINDER){
        base=vec3(.014,.009,.007)*(.25+1.9*d.r);
        slopes*=.78;
        metallic=0.;
        rough=.86;
    }
    #if !defined(SALVAGE) && !defined(WINDOW)
        weatherEdges(p,finish,slopes,base,rough,metallic);
    #endif
    vec3 n=perturb(ng,p,local,slopes*.94);
    #ifdef SALVAGE
    if(growth.w>1.5||layer==32.||layer==64.||layer==82.||layer==92.){
        weatherBark(base,n,rough,ng,v,layer,wear,dry,distanceToEye);
    }
    #endif
    n=normalize(n+vec3(splashes.x,0.,splashes.y)*(.011+.194*water));
    vec3 f0=mix(vec3(.038),base,metallic);
    vec3 c=litSurface(base*(1.-.52*metallic),f0,clamp(rough,.10,1.),ng,n,v,p,relief);
    c*=1.-.652*contact;
    if(finish==F_CINDER&&highWater==0.){
        vec2 q=st*vec2(.637,.915)+tint.b;
        vec3 fibre=texture(grainMap,q).rgb;
        vec3 detail=texture(grainMap,q*vec2(6.273,1.81)).rgb;
        vec3 powder=texture(grainMap,q*vec2(15.31,11.622)).rgb;
        float cut=smoothstep(.57,.761,tint.g);
        vec2 end=(st-.5)*vec2(1.02,.957);
        float rings=length(end)*22.71+.622*fibre.r+.23*detail.b;
        // Splits follow the fibres along the log. Shorter faults break
        // off blackened scales. At the cut end the checks are radial.
        vec2 cell=st*vec2(11.533,6.127)+.83*fibre.rg+.171*detail.gb+.071*powder.rg;
        float seam=abs(fract(cell.x)-.5);
        float scale=abs(fract(cell.y-.173*floor(cell.x))-.5);
        float crack=max(seam,scale*.953);
        float radial=atan(end.y,end.x+1.e-7)*1.431+.321*fibre.g+.086*detail.r;
        float endGrain=max(abs(fract(rings)-.5)*.921,abs(fract(radial)-.5));
        float fracture=mix(crack,endGrain,cut);
        float glint=smoothstep(.398,.493,fracture);
        float pigment=detail.b*.327+.378*fibre.b+.178*powder.r+.117*d.r;
        float flakes=smoothstep(.453,.692,pigment+.047*cut);
        float fire=tint.r*(.587+.361*fibre.g+.087*sin(time*5.473+tint.b*43.+fibre.b*8.46));
        float hot=smoothstep(.192,.762,fire+.367*(powder.b-.5)+.586*(fibre.r-.5));
        float pulse=hot*hot*(.019+glint*(.73+2.481*hot)+.169*(1.-flakes));
        vec3 ash=mix(vec3(.006,.004,.003),vec3(.187,.165,.129),flakes*flakes)*(.536+.723*powder.b);
        c=min(vec3(.026,.013,.008),c*.31)+ash*(.391+.531*max(ng.y,0.)+.194*cut);
        c*=1.-.737*glint;
        c+=mix(vec3(.706,.013,.001),vec3(3.16,.466,.026),smoothstep(.47,1.84,pulse))*pulse;
    }
    if(finish==F_FLINT||finish==F_GLAZE){
        // Attenuate the reflected sky with the local sky visibility. The
        // glass also picks up transmitted light from the far wall.
        float edge=pow5(1.-saturate(dot(ng,v)));
        vec3 ray=reflect(-v,n);
        vec3 environment=streetLight(ray,rough);
        vec3 sheen=min(vec3(1.331),environment)*(.047+.272*edge);
        c+=sheen*(1.-rough);
        if(finish==F_FLINT){
            vec3 through=probeLight(p,-ng,-n).rgb;
            c+=through*tint*(.047+.19*edge);
        }
    }
    if(finish==F_INSERT&&paint.r>.5&&paint.r<2.5){
        c=meterLight(base,n,v)+min(c,vec3(.37))*.144;
    }
    if(finish==F_OPAL){
        vec2 uv=vec2(p.x+p.y*.277,p.z-.179*p.y);
        float dust=texture(grainMap,uv*4.67).r;
        float haze=.732+.116*dry+.293*dust;
        float incidence=.517+.583*abs(dot(ng,v));
        c=mix(tint,vec3(1.),.118)*(1.36*haze*incidence);
    }
    if(finish==F_SAFELIGHT){
        float flutes=.5+.5*sin((p.x+p.z*.31+p.y*.89)*287.);
        c=vec3(5.84,.139,.023)*(.652+.116*flutes+.461*saturate(dot(ng,v)));
    }
    if(finish==F_BATH||printInBath){
        float glint=pow5(1.-saturate(dot(n,v)));
        c+=vec3(.047,.006,.002)*(.21+glint*.86);
    }
    if(finish==F_FLYING)c+=pow(tint,vec3(2.2))*vec3(.073,.083,.081)*(.627-.317*ng.y);
    if(finish==43.||finish==69.)c=lodging(p,v,ng,n,c,wear,dry);
    #ifdef SALVAGE
      if(layer==0.){
          vec3 glow=vec3(0.);
          for(int i=0;i<3;i++){
              vec3 local=firePos[i]-p;
              if(dot(local.xz,local.xz)<.24&&local.y>0.&&local.y<2.1){
                  float lip=1.-smoothstep(.37,.731,local.y);
                  float vent=smoothstep(.9,1.267,local.y);
                  glow+=fireColour[i]*(lip*.51+vent*.123+.098)*(base*2.12+.016);
              }
          }
          c+=glow;
      }
    #endif
    if(finish==F_COAT||finish==F_NICKEL||finish==F_PRISM||finish==49.){
        float polished=1.-smoothstep(.27,.76,rough);
        float layer=finish==F_COAT?.058:finish==F_NICKEL?.456:finish==49.?.127:.29;
        float angle=pow5(1.-saturate(dot(ng,v)));
        vec3 ray=reflect(-v,normalize(mix(ng,n,finish==F_PRISM?.69:.326)));
        vec3 env=streetLight(ray,rough);
        c+=env*(layer+.453*angle)*polished;
    }
    if(localProbe.w>255.5&&(finish==F_TIN||finish==F_BRASS||finish==F_BAKELITE||finish==F_VINYL)){
        float polish=1.-smoothstep(.248,.814,rough);
        float fresnel=pow5(1.-saturate(dot(ng,v)));
        vec3 reflected=streetLight(reflect(-v,n),rough);
        float amount=finish==F_BRASS?.342:finish==F_TIN?.158:.034;
        c+=reflected*(amount+.21*fresnel)*polish;
    }
    if(finish==47.||finish==48.){
        vec3 ray=reflect(-v,normalize(mix(ng,n,finish==47.?.289:.071)));
        float glass=finish==48.?1.:.326;
        float visibility=.24+.761*smoothstep(.12,.65,ray.y);
        float fresnel=.074+pow5(1.-saturate(dot(ng,v)))*.67;
        vec3 env=skyLight(ray)*visibility;
        c+=min(env,vec3(.86))*fresnel*glass*(1.129-.516*wear.r);
    }
    if(finish>=54.&&finish<=61.){
        float done=mod(floor(received/exp2(finish-54.)),2.);
        vec3 amber=vec3(5.92,1.331,.22)*(.74+.29*sin(time*4.86));
        vec3 indicator=mix(amber,vec3(.196,1.573,.713),done);
        if(finish<58.){
            float lentils=.5+.5*cos(856.*p.y+196.*(p.z+p.x));
            float rim=1.-saturate(dot(ng,v));
            float flutes=mix(1.,.72+.412*lentils,1.-smoothstep(.61,2.73,distanceToEye));
            indicator*=flutes*mix(.493,1.,smoothstep(.82,2.3,distanceToEye))*mix(1.,.041,smoothstep(.04,.58,rim));
        }
        c+=finish==61.?vec3(1.302,.827,.32):indicator;
    }
    if(finish==F_POWER)c=mix(vec3(2.27,.56,.056),vec3(.101,2.387,.627),drive);
    if(finish==F_OPTIC){
        vec3 R=reflect(-v,n);
        float edge=pow5(1.-saturate(dot(v,n)));
        float radius=length(st);
        vec3 pane=streetLight(R,.149);
        vec3 colour=.74+.26*cos(vec3(4.,6.,7.)*R.y+vec3(.2,2.7,4.));
        float front=tint.r>.67?1.:0.;
        vec2 q=abs(st);
        float iris=max(max(q.x,q.y),dot(q,vec2(.707)));
        float rim=smoothstep(.829,.902,radius);
        float aperture=smoothstep(.361,.412,iris)*front;
        vec3 irisColour=vec3(.0011,.0023,.0038)+aperture*vec3(.0041,.0046,.0043);
        vec2 flare=R.xy+vec2(.105,-.319);
        float bulb=exp(-57.*dot(flare,flare))*smoothstep(.124,.618,max(abs(R.z),abs(R.x)));
        c=min(c,vec3(1.77))*.46+pane*colour*(.018+edge*.369)+irisColour;
        c*=mix(1.,.29,front*rim);
        c+=bulb*vec3(.14,.077,.039)+smoothstep(.952,.983,R.y)*.058;
    }
    if(finish==F_WICK){
        float wick=time*8.54+p.x*13.45+p.z*7.96;
        c=vec3(4.88,2.327,.517)*(.882+.113*sin(wick)+.131*sin(wick*3.71));
    }
    float facing=max(0.,dot(n,v));
    float fres=pow5(1.-facing);
    if(finish>=F_CURTAIN&&finish<F_PORCH){
        float on=delivered[int(finish-F_CURTAIN)];
        vec2 q=st+vec2(.062*v.x-.09*v.z,-.096*v.y);
        float folds=.57+.112*sin(q.x*84.+q.y)+.173*sin(q.x*53.-q.y*3.);
        float gap=1.-smoothstep(.013,.09,abs(q.x-.52)-.105*q.y*q.y);
        vec3 reflection=min(vec3(.47),skyLight(reflect(-v,ng)));
        vec3 window=mix(vec3(.01,.013,.012),vec3(.539,.284,.109),on);
        c=window*(.41+.53*dry)*(folds+.37*gap)+reflection*(.047+fres*.54);
    }
    if(finish>=F_PORCH&&finish<F_PORCH+3.){
        c=mix(c*.267,vec3(5.3,2.641,.889),delivered[int(finish-F_PORCH)]);
    }
    if(finish==F_DOME)c=mix(c+vec3(.064,.049,.022),vec3(9.78,5.037,1.494),stopPower);
    if(finish==F_PULL)c+=base*(.017+.039*max(ng.y,0.));
    if(finish==F_STOP)c=mix(.134*c,(base*vec3(6.89,2.3,.536)+vec3(.408,.036,.009)),stopPower);
    if(finish==F_CALL)c=mix(vec3(.431,.188,.046),vec3(6.873,3.631,.517),callPower);
    if(finish==F_ROSE){
        vec3 panel=texture(diffuseMaps,vec3(st,roseIndex)).rgb;
        float inside=step(dot(v,roseAxis),0.);
        float warm=pow(max(0.,dot(-v,sunDir)),73.);
        vec3 glass=pow(panel,vec3(2.32));
        vec3 surface=mix(vec3(.041,.053,.067)*skyGain,sunTint,inside);
        c=c*.074+glass*surface*(.661+warm*5.87);
        c+=vec3(.006,.009,.013)*pow5(1.-abs(dot(ng,v)));
    }
    if(finish==67.)c=radar(st*2.-1.);
    if(finish==62.)c+=vec3(1.376,1.658,1.603);
    if(finish==64.||finish==65.||finish==66.){
        float on=mod(floor(received/32768.),2.);
        if(finish==64.)c+=mix(vec3(.681,.093,.015),vec3(.083,1.477,.677),on);
        if(finish==66.){
            vec3 r=p-lightPoint;
            float a=dot(normalize(r.xz),normalize(beaconAxis.xz));
            float lens=pow(abs(a),18.)*exp(-r.y*r.y*1.67);
            float ring=abs(fract(length(vec2(a,r.y))*19.)-.5);
            vec3 enamel=vec3(.009,.021,.027)+.047*min(skyLight(reflect(-v,ng)),vec3(1.));
            c=enamel+beaconTint*on*(.287+(.731+ring)*12.138*lens);
        }
        if(finish==65.){
            vec2 screen=st*2.-1.;
            float t=screen.x*12.517+2.23*time;
            float wave=.114*sin(t*5.)*sin(t*.3)+.035*sin(t*8.619);
            wave=mix(wave,.49*sin(t)*(.84+.14*sin(t*3.3)),on);
            float sweep=fract(.814*time-st.x);
            float trail=exp(-1.948*sweep);
            float line=abs(screen.y-wave);
            float stroke=1.-smoothstep(.0,.029+min(.14,fwidth(line)),line);
            vec2 tick=abs(fract(screen*vec2(5.,4.)+.5)-.5);
            float grid=1.-smoothstep(.004,.025,min(tick.x,tick.y));
            vec3 glow=vec3(.066,.713,.397);
            c=mix(c,.011*glow,.917)+glow*(.036*grid+trail*(stroke+.062*exp(-line*7.)));
        }
    }
    if(hardSurface&&highWater==0.&&mirrorPass<.5&&ng.y>.84&&abs(p.y)<.021&&waterOn>.1){
        vec2 q=projectTo(mirrorVP,p+vec3(0.,2.*mirrorPlane,0.)).xy;
        vec2 warp=n.xz*vec2(.045,.085);
        vec3 reflection=texture(waterImage,clamp(q+warp,vec2(.003),vec2(.997))).rgb;
        float coverage=water+.22*(1.-water)*(1.-smoothstep(.29,.8,rough));
        float strength=(.058+.91*fres)*coverage*(1.-.591*contact);
        c=mix(c,reflection,strength);
        c+=dot(splashes,splashes)*vec3(.039,.043,.046)*coverage;
    }
    gl_FragColor=vec4(c,1.);
    if(mirrorPass>.5){
        gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.138,.178,.19)*skyGain,1.-exp(-.006*distanceToEye));
    }
}
#endif
