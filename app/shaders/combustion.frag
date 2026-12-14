// Integrate radiant and absorbing gases along the ray inside a small volume.
// A vertically advected flow distorts the combustion front at several scales.
precision highp sampler3D;
uniform sampler3D turbulence;
uniform float time;
uniform float mirrorPass;
uniform float phase;
uniform vec3 origin;
uniform float scale;
uniform mat4 projectionMatrix;
varying vec3 local;
float rand(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
float noise(vec3 p){return textureLod(turbulence,p/64.,0.).r-.5;}
vec3 flame(vec3 p,float t){
    float y=max(p.y,0.);
    vec3 q=p-vec3(.172*y*y,0.,.038*y*y);
    vec3 moving=q*vec3(6.,3.12,6.)+vec3(t*.27,-t*3.74,.16*t);
    vec2 curl=vec2(noise(moving),noise(moving.yzx+15.7));
    q.xz+=curl*(.065+y*.282);
    vec3 lobes=q*vec3(13.,5.13,13.)+vec3(.23*t,-t*6.43,.61*t);
    float eddy=noise(lobes)+.53*noise(lobes*2.73+vec3(0.,t*4.,0.))+.214*noise(lobes*5.92);
    float centre=length(q.xz);
    float falloff=max(0.,y-.028);
    // A cold, air-fed centre at each opening and a thin hot rim. The skirt
    // stays inside the barrel mouth. The rising tips detach in gusts.
    float a=.702-.877*falloff-3.35*centre+eddy*.87+curl.x*.831;
    float skirt=smoothstep(-.075,.045,p.y)*(1.-smoothstep(.194+.285*y,.264+.251*y,length(p.xz)));
    float burn=smoothstep(.015,.177,a)*skirt;
    float heat=clamp(a+.036-.279*y,.0,1.);
    float glow=exp(-39.*abs(a-.079))*.22*skirt;
    vec3 emission=mix(vec3(.936,.065,.001),vec3(3.1,.587,.017),smoothstep(.016,.46,heat));
    emission=mix(emission,vec3(6.25,2.67,.436),smoothstep(.487,1.,heat));
    return vec3(burn+glow,emission.g,emission.b);
}
void main(){
    vec3 eye=(cameraPosition-origin)/scale;
    vec3 ray=normalize(local-eye);
    vec3 inv=1./(ray+vec3(.00000001));
    vec3 a=(vec3(-.68,-.164,-.68)-eye)*inv;
    vec3 b=(vec3(1.12,1.99,.68)-eye)*inv;
    vec3 near3=min(a,b),far3=max(a,b);
    float start=max(.01,max(near3.x,max(near3.y,near3.z)));
    float end=min(far3.x,min(far3.y,far3.z));
    if(end<=start)discard;
    float t=time+phase;
    float count=mix(58.,27.,smoothstep(6.,28.,length(eye)));
    if(mirrorPass>.5)count=17.;
    #ifdef LIGHT
        count=min(count,21.);
    #endif
    float stepSize=(end-start)/count;
    float d=start+stepSize*rand(gl_FragCoord.xy+floor(time*60.));
    float trans=1.,front=end;
    vec3 result=vec3(0.);
    for(int i=0;i<59;i++){
        if(d>end||trans<.019)break;
        vec3 p=eye+d*ray;
        vec3 gas=flame(p,t);
        float density=gas.x*(1.-smoothstep(1.21,1.912,p.y));
        float opacity=1.-exp(-density*stepSize*5.4);
        vec3 c=vec3(1.05+gas.y*2.652,gas.y,gas.z);
        result+=c*trans*opacity;
        trans*=1.-opacity;
        if(trans<.95&&front==end)front=d;
        d+=stepSize;
    }
    if(trans>.997)discard;
    vec4 clip=projectionMatrix*viewMatrix*vec4(cameraPosition+ray*front*scale,1.);
    gl_FragDepth=clamp(clip.z/clip.w*.5+.5,.0,1.);
    gl_FragColor=vec4(result,1.-trans);
}
