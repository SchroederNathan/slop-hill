attribute vec4 drop;
uniform vec3 eye;
uniform vec2 pixel;
uniform vec3 firePos[3];
uniform vec3 fireColour[3];
varying vec2 local;
varying vec4 wet;
varying float striking;
void main(){
    bool nearDrop=drop.w<.353;
    float density=fract(drop.w*352.861);
    float speed=6.31+3.82*density;
    float extent=nearDrop?7.2:22.36;
    vec3 size=vec3(2.*extent,nearDrop?10.08:22.71,2.*extent);
    vec3 velocity=vec3(rainDrift.x,-1.,rainDrift.y)*speed;
    vec3 p=eye+mod(drop.xyz*size+velocity*time-eye+.5*size,size)-.5*size;
    vec3 offset=p-eye;
    float d=length(offset);
    gl_Position=vec4(0.,0.,2.,1.);
    if(d>=extent||d<.237)return;
    if((viewMatrix*vec4(p,1.)).z>.137)return;
    float floorY=rainHeight(p);
    float age=(floorY-p.y)/speed;
    if(age>.144||age>0.&&d>11.)return;
    float fade=(1.-smoothstep(extent*.741,extent,d))*smoothstep(.231,.733,d);
    float spread=smoothstep(.15,1.,density);
    float footprint=pixel.y*d/max(.21,projectionMatrix[1].y);
    float exposure=.0082+.0107*drop.x;
    local=position.xy*2.;
    vec3 dir=offset/d;
    float alpha=fade*mix(.093,.326,spread)*smoothstep(.0,.157,rain);
    if(age>0.){
        // Each falling streak turns into a drop kicked up from the very
        // surface that stopped it. Recover the collision point analytically.
        float a=6.28318*drop.x;
        p-=velocity*age;
        p.xz+=vec2(sin(a),cos(a))*age*(.22+density*.572);
        p.y+=.008+age*(.973-4.905*age);
        striking=age/.144;
        float w=max(.0031+.004*spread,footprint*1.68);
        vec4 clip=viewMatrix*vec4(p,1.);
        clip.xy+=local*w*vec2(1.,1.49);
        gl_Position=projectionMatrix*clip;
        alpha*=(1.-striking)*1.23;
    }else{
        striking=-1.;
        float w=max(.00101+.00124*spread,footprint*1.23);
        // A very close streak goes out of focus. Preserve its energy.
        w+=.00175*(1.-smoothstep(.42,1.61,d));
        alpha*=.00195/w;
        vec3 right=cross(dir,velocity);
        right*=inversesqrt(max(.00002,dot(right,right)));
        p+=right*local.x*w-velocity*uv.y*exposure;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }
    float lit=sunTap(p);
    float light=pow(max(0.,dot(dir,sunDir)),8.);
    vec3 c=vec3(.157,.188,.209)+sunTint*lit*(.143+.746*light)+1.37*lightning;
    if(flashOn>.5){
        float spot=smoothstep(flashCone.x,flashCone.y,dot(flashDir,dir));
        c+=flashColour*spot*1.016/(.7+d*d);
    }
    for(int i=0;i<3;i++){
        vec3 delta=firePos[i]-p;
        c+=fireColour[i]*.387/(.284+dot(delta,delta));
    }
    wet=vec4(c,alpha);
}
