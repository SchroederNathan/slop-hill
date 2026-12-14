uniform float time;
uniform float tide;
uniform sampler2D swell;
uniform vec2 tileOrigin;
varying vec3 positionWS;
varying vec3 waveNormal;
varying vec2 samplePoint;
varying float breaker;
void train(vec2 dir,float lengthWave,float amp,float phase,vec2 uv,inout vec3 p,inout vec2 slope){
    float k=6.283185/lengthWave;
    float theta=dot(uv,dir)*k-sqrt(9.81*k)*time+phase;
    p.xz-=dir*amp*.67*sin(theta);
    p.y+=amp*cos(theta);
    slope-=amp*k*dir*sin(theta);
}
void main(){
    vec2 seed=vec2(position.x,-position.y);
    vec2 q=tileOrigin+seed*(11.6+625.*pow(abs(seed),vec2(2.63)));
    vec3 p=vec3(q.x,tide,q.y);
    vec2 slope=vec2(0.);
    float bar=smoothstep(106.,151.,-p.z);
    float energy=.57+.43*bar;
    train(vec2(.195,.981),32.63,.237*energy,1.73,q,p,slope);
    train(vec2(-.447,.894),21.29,.143*energy,6.02,q,p,slope);
    train(vec2(.829,.559),11.64,.072*energy,2.06,q,p,slope);
    train(vec2(-.935,.355),6.61,.048*energy,.27,q,p,slope);
    #ifdef SPECTRUM
    vec4 h=textureLod(swell,q/PATCH,0.);
    float fade=1.-smoothstep(45.,165.,length(q-cameraPosition.xz));
    p.y+=energy*h.r*fade;
    p.xz-=energy*h.ba*1.28*fade;
    #endif
    samplePoint=q;
    breaker=energy;
    positionWS=p;
    waveNormal=vec3(-slope.x,1.,-slope.y);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    gl_Position.z=min(gl_Position.z,.999993*gl_Position.w);
}
