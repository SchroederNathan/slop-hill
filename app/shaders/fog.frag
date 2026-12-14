varying vec2 tc;
uniform sampler2D sceneDepth;
uniform mat4 invVP;
uniform vec3 eye;
uniform float mist;
uniform int steps;
void main(){
    float depth=texture(sceneDepth,tc).x;
    vec4 world=invVP*vec4(tc*2.-1.,depth*2.-1.,1.);
    vec3 delta=world.xyz/world.w-eye;
    float distanceToEye=length(delta);
    vec3 direction=delta/distanceToEye;
    float sun=max(0.,dot(sunDir,direction));
    float jitter=hash(gl_FragCoord.xy+floor(time*60.)*vec2(21.12,6.782));
    vec3 col=vec3(0.);
    float range=min(distanceToEye,66.);
    float stepLength=range/float(steps);
    float light=0.,torch=0.,smoke=0.;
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
        float shadow=border(a)<.998?texture(nearSun,a):texture(farSun,u2+t*k2);
        light+=shadow*trans;
        if(flashOn>.5){
            vec3 rel=pos-flashOrigin;
            float fc=smoothstep(flashCone.x,flashCone.y,dot(normalize(rel),flashDir));
            torch+=fc*torchShadow(pos)*min(1.,range*t*.73)/(1.+dot(rel,rel)*.31);
        }
    }
    float phase=.47+.57*sun+1.55*pow(sun,6.)+8.*pow(sun,60.);
    float height=1.-smoothstep(1.,23.,eye.y+direction.y*range*.32);
    col+=sunTint*(.0043*light*stepLength*phase)*mist;
    col+=flashColour*.017*torch*stepLength;
    float optical=mist*(.0028*range+.0051*max(0.,distanceToEye-31.))*(.67+.33*height);
    if(depth>=.99999)optical=min(optical,.23);
    float a=exp(-optical);
    col+=mix(vec3(.063,.081,.089),vec3(.24,.211,.168),pow(sun,3.))*(1.-a);
    gl_FragColor=vec4(col,a);
}
