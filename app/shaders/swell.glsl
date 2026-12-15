uniform float time;
uniform float tide;
uniform sampler2D swell;
void train(vec2 dir,float lengthWave,float amp,float phase,vec2 uv,inout vec3 p,inout vec2 slope){
    float k=6.283185/lengthWave;
    float theta=dot(uv,dir)*k-sqrt(9.81*k)*time+phase;
    p.xz-=dir*amp*.67*sin(theta);
    p.y+=amp*cos(theta);
    slope-=amp*k*dir*sin(theta);
}
vec3 displacement(vec2 q,vec2 observer,out float energy,out vec2 slope){
    vec3 p=vec3(q.x,tide,q.y);
    slope=vec2(0.);
    float bar=smoothstep(106.,151.,-p.z);
    energy=.57+.43*bar;
    train(vec2(.195,.981),32.63,.237*energy,1.73,q,p,slope);
    train(vec2(-.447,.894),21.29,.143*energy,6.02,q,p,slope);
    train(vec2(.829,.559),11.64,.072*energy,2.06,q,p,slope);
    train(vec2(-.935,.355),6.61,.048*energy,.27,q,p,slope);
    #ifdef SPECTRUM
    vec4 h=textureLod(swell,q/PATCH,0.);
    float fade=1.-smoothstep(45.,165.,length(q-observer));
    p.y+=energy*h.r*fade;
    p.xz-=energy*h.ba*1.28*fade;
    #endif
    return p;
}
