// Reproject after the tone curve, so a hot glint cannot leave an HDR trail.
varying vec2 tc;
uniform vec2 pixel;
uniform sampler2D nowTex;
uniform sampler2D prevTex;
uniform sampler2D depthTex;
uniform mat4 toPrev;
uniform float history;
// Five bilinear taps approximate a separable Catmull-Rom filter. Avoid
// accumulating bilinear softness on every pass through the history buffer.
vec3 reconstruct(vec2 uv){
    vec2 pos=uv/pixel;
    vec2 base=floor(pos-.5)+.5;
    vec2 t=pos-base,t2=t*t;
    vec2 a=t*(-.5+t-.5*t2);
    vec2 b=1.+t2*(-2.5+1.5*t);
    vec2 c=t*(.5+2.*t-1.5*t2);
    vec2 d=t2*(-.5+.5*t);
    vec2 bc=b+c;
    vec2 centre=pixel*(base+c/bc);
    vec2 lo=pixel*(base-1.),hi=pixel*(base+2.);
    vec3 v=texture2D(prevTex,centre).rgb*bc.x*bc.y
      +texture2D(prevTex,vec2(lo.x,centre.y)).rgb*a.x*bc.y
      +texture2D(prevTex,vec2(hi.x,centre.y)).rgb*d.x*bc.y
      +texture2D(prevTex,vec2(centre.x,lo.y)).rgb*bc.x*a.y
      +texture2D(prevTex,vec2(centre.x,hi.y)).rgb*bc.x*d.y;
    return v/(bc.x+bc.y-bc.x*bc.y);
}
void main(){
    vec3 cur=texture2D(nowTex,tc).rgb;
    if(history<=0.){gl_FragColor=vec4(cur,1.);return;}
    float depth=texture2D(depthTex,tc).x;
    vec4 h=toPrev*vec4(tc*2.-1.,depth*2.-1.,1.);
    vec2 uv=h.xy/h.w*.5+.5;
    if(h.w<=0.||any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.)))){
        gl_FragColor=vec4(cur,1.);return;
    }
    // Clip the reprojected colour to this frame's local distribution. The
    // wider stationary box keeps fine wire, grass and cable silhouettes.
    vec3 mean=vec3(0.),squared=vec3(0.);
    for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
        vec3 c=texture2D(nowTex,tc+vec2(x,y)*pixel).rgb;
        mean+=c;
        squared+=c*c;
    }
    mean*=1./9.;
    vec3 sigma=sqrt(max(squared/9.-mean*mean,vec3(0.)));
    vec3 prev=reconstruct(uv);
    float motion=smoothstep(.85,6.,length((uv-tc)/pixel));
    vec3 bound=sigma*mix(1.73,1.1,motion)+.005;
    vec3 k=abs(prev-mean)/bound;
    vec3 clip=mean+(prev-mean)/max(1.,max(k.r,max(k.g,k.b)));
    float change=length(cur-clip);
    float weight=min(history,mix(.884,.723,motion)-.25*smoothstep(.43,1.07,change));
    gl_FragColor=vec4(mix(cur,clip,weight),1.);
}
