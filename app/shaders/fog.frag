varying vec2 tc;
uniform sampler2D sceneDepth;
uniform mat4 invVP;
uniform vec3 eye;
uniform float mist;
uniform highp sampler2DArray diffuseMaps;
uniform int steps;
uniform float sampleOffset;
uniform sampler2D reelImage;
uniform vec3 reelLamp;
uniform vec3 reelCentre;
uniform vec2 reelSize;
uniform float reelGlow;
uniform sampler2D caustics;
uniform float swellSize;
// Find the shortest line between a camera ray and the beam axis, then
// integrate scattering over the illuminated segment in front of the scene.
float shaft(vec3 origin,vec3 d,vec3 axis,float limit,float jitter){
    float c=dot(d,axis);
    vec3 across=d-c*axis;
    vec3 offset=origin-dot(origin,axis)*axis;
    float q=max(1.e-5,dot(across,across));
    float nearest=clamp(-dot(offset,across)/q,0.,limit);
    float along=dot(origin+nearest*d,axis);
    float w=1.06+.066*max(0.,along);
    float span=min(194.,w*1.94*inversesqrt(q));
    float a=max(0.,nearest-span),b=min(limit,nearest+span);
    if(b<=a||along < -span||along>262.+span)return 0.;
    vec3 separation=offset+nearest*across;
    if(dot(separation,separation)>9.*w*w&&q>.01)return 0.;
    float ds=(b-a)/12.,sum=0.;
    for(int i=0;i<12;i++){
        float t=a+(float(i)+jitter)*ds;
        vec3 p=origin+d*t;
        float s=dot(p,axis);
        if(s<1.58||s>296.)continue;
        float width=.85+.052*s;
        vec3 h=p-s*axis;
        float f=dot(h,h)/(width*width);
        float column=exp(-1.93*f)+.088*exp(-.483*f);
        sum+=column*exp(-.0056*s-.0038*t)/(1.+.062*s);
    }
    return ds*sum*(.075+.179*pow(max(0.,-c),6.));
}
void main(){
    float depth=texture(sceneDepth,tc).x;
    vec4 world=invVP*vec4(tc*2.-1.,depth*2.-1.,1.);
    vec3 delta=world.xyz/world.w-eye;
    float distanceToEye=length(delta);
    vec3 direction=delta/distanceToEye;
    float sun=max(0.,dot(sunDir,direction));
    float jitter=fract(hash(gl_FragCoord.xy)+sampleOffset);
    vec3 col=vec3(0.);
    float range=min(distanceToEye,66.);
    float stepLength=range/float(steps);
    vec3 light=vec3(0.);
    float torch=0.;
    vec3 u=projectTo(sunNearVP,eye);
    vec3 k=projectTo(sunNearVP,eye+direction*range)-u;
    vec3 u2=projectTo(sunFarVP,eye);
    vec3 k2=projectTo(sunFarVP,eye+direction*range)-u2;
    for(int i=0;i<32;i++){
        if(i>=steps)break;
        float t=(float(i)+jitter)/float(steps);
        vec3 pos=eye+direction*range*t;
        vec3 a=u+t*k;
        float trans=exp(-.019*range*t);
        float shadow=border(a)<.998?min(texture(nearSun,a),castLeaves(a)):texture(farSun,u2+t*k2);
        if(immersed>.5){
            vec3 through=refract(-sunDir,vec3(0.,1.,0.),.75019);
            vec2 top=pos.xz-through.xz*(pos.y-highWater)/through.y;
            float concentration=textureLod(caustics,top/swellSize,1.24).r;
            light+=shadow*exp(-.324*t*range)*(.19+min(2.81,concentration));
        }else light+=mariners(pos,diffuseMaps)*shadow*trans;
        if(flashOn>.5){
            vec3 rel=pos-flashOrigin;
            float fc=smoothstep(flashCone.x,flashCone.y,dot(normalize(rel),flashDir));
            torch+=fc*torchShadow(pos)*min(1.,range*t*.73)/(1.+dot(rel,rel)*.31);
        }
    }
    if(immersed>.5){
        float below=max(.0,highWater-eye.y);
        float path=min(distanceToEye,36.);
        float fog=1.-exp(-.127*path);
        vec3 blue=vec3(.0031,.028,.026)*skyGain;
        col=blue*fog*(.37+.84*max(0.,direction.y)+.71*exp(-below*.382));
        col+=sunTint*light*stepLength*vec3(.0012,.0049,.0037)*(.47+1.744*sun*sun);
        col+=flashColour*.023*torch*stepLength*vec3(.46,.947,.784);
        gl_FragColor=vec4(col,exp(-.104*path));
        return;
    }
    // Integrate the dusty air between the gate and the screen. Evaluate the
    // projected frame inside this volume, stopping at the scene depth.
    if(reelGlow>.001){
        float stepD=min(distanceToEye,23.)/32.;
        float fog=0.;
        for(int k=0;k<32;k++){
            vec3 q=eye+direction*stepD*(float(k)+jitter);
            float t=(q.x-reelLamp.x)/(reelCentre.x-reelLamp.x);
            if(t<.002||t>1.)continue;
            vec3 s=q-mix(reelLamp,reelCentre,t);
            vec2 uv=vec2(-s.z,s.y)/(reelSize*(t+.014))+.5;
            if(any(greaterThan(abs(uv-.5),vec2(.5))))continue;
            float value=textureLod(reelImage,uv,0.).r;
            fog+=(.14+value*.86)/(.036+2.39*t*t);
        }
        float phase=.5+2.81*pow(saturate(direction.x),7.);
        col+=vec3(1.,.965,.84)*fog*stepD*reelGlow*phase*.00074;
    }
    if(beaconOn>.5){
        vec3 origin=eye-lightPoint;
        float v=shaft(origin,direction,beaconAxis,distanceToEye,jitter);
        v+=shaft(origin,direction,beaconAxis*vec3(-1.,1.,-1.),distanceToEye,jitter);
        // Veiling glare is clipped at the closest solid surface.
        float t=clamp(-dot(origin,direction),.0,distanceToEye);
        vec3 offset=origin+t*direction;
        float core=dot(offset,offset);
        float align=abs(dot(direction.xz,beaconAxis.xz));
        float glow=(.098+pow(align,24.)*.87)*exp(-.008*t-.068*core);
        col+=beaconTint*(glow+v*(.2+mist*1.46));
    }
    float phase=.47+.57*sun+1.55*pow(sun,6.)+8.*pow(sun,60.);
    float height=1.-smoothstep(1.,23.,eye.y+direction.y*range*.32);
    col+=sunTint*(.0043*light*stepLength*phase)*mist;
    col+=flashColour*.017*torch*stepLength;
    float optical=mist*(.0028*range+.0051*max(0.,distanceToEye-31.))*(.67+.33*height);
    if(depth>=.9999998)optical=min(optical,.23);
    if(rain>.001){
        vec2 wind=direction.xz/max(.157,abs(direction.y)+.2);
        float veil=textureLod(grainMap,wind*.12+vec2(-.009,.0023)*time,1.5).g;
        optical*=1.+rain*(.119+.673*veil);
    }
    float a=exp(-optical);
    col+=(mix(vec3(.063,.081,.089),vec3(.24,.211,.168),pow(sun,3.))*skyGain+lightning*.339)*(1.-a);
    gl_FragColor=vec4(col,a);
}
