// Reproject after the tone curve, so a hot glint cannot leave an HDR trail.
varying vec2 tc;
uniform vec2 pixel;
uniform sampler2D nowTex;
uniform sampler2D prevTex;
uniform sampler2D depthTex;
uniform sampler2D scene;
uniform mat4 toPrev;
uniform float history;
uniform vec2 sampleShift;
uniform vec3 filterX;
uniform vec3 filterY;
// Five bilinear taps approximate a separable Catmull-Rom filter. Avoid
// accumulating bilinear softness on every pass through the history buffer.
vec3 reconstruct(vec2 uv,out float wasStatic){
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
    vec4 central=texture2D(prevTex,centre);
    wasStatic=central.a;
    vec3 v=central.rgb*bc.x*bc.y
      +texture2D(prevTex,vec2(lo.x,centre.y)).rgb*a.x*bc.y
      +texture2D(prevTex,vec2(hi.x,centre.y)).rgb*d.x*bc.y
      +texture2D(prevTex,vec2(centre.x,lo.y)).rgb*bc.x*a.y
      +texture2D(prevTex,vec2(centre.x,hi.y)).rgb*bc.x*d.y;
    return v/(bc.x+bc.y-bc.x*bc.y);
}
vec2 skinShift(float code){
    uint pair=packHalf2x16(vec2(code,0.))-0x8400u;
    if(pair>=119u*119u)return vec2(0.);
    vec2 r=(vec2(pair%119u,pair/119u)-59.)/59.;
    return 32.*pixel*r*abs(r);
}
// At a strand's edge two different jitter positions can see the moving
// surface and the street. Follow the nearest covering surface through
// this footprint, including when only the background hit the centre.
float adjacentJoint(ivec2 at){
    const ivec2 offsets[8]=ivec2[8](
        ivec2(1,0),ivec2(0,-1),ivec2(-1,0),ivec2(0,1),
        ivec2(1,1),ivec2(1,-1),ivec2(-1,-1),ivec2(-1,1)
    );
    for(int i=0;i<8;i++){
        ivec2 p=clamp(at+offsets[i],ivec2(0),textureSize(scene,0)-1);
        float code=texelFetch(scene,p,0).a;
        if(code<0.)return code;
    }
    return 0.;
}
void main(){
    vec3 cur=texture2D(nowTex,tc).rgb;
    float code=texelFetch(scene,ivec2(gl_FragCoord.xy),0).a;
    bool body=code<=.0;
    float still=body?0.:1.;
    gl_FragColor=vec4(cur,still);
    if(history<=0.||code==.0)return;
    float depth=texture2D(depthTex,tc).x;
    vec4 h=toPrev*vec4(tc*2.-1.,depth*2.-1.,1.);
    vec2 uv=h.xy/h.w*.5+.5;
    // Clip the reprojected colour to this frame's local distribution. The
    // wider stationary box keeps fine wire, grass and cable silhouettes.
    vec3 mean=vec3(0.),squared=vec3(0.),centre=vec3(0.);
    float background=0.;
    for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
        vec4 tap=texture2D(nowTex,tc+vec2(x,y)*pixel);
        background+=tap.a;
        vec3 c=tap.rgb;
        centre+=c*filterX[1+x]*filterY[1+y];
        mean+=c;
        squared+=c*c;
    }
    mean*=1./9.;
    vec3 sigma=sqrt(max(squared/9.-mean*mean,vec3(0.)));
    float edge=float(background>.5&&background<8.5);
    if(body)uv=tc+skinShift(code);
    else if(edge>.5){
        float nearCode=adjacentJoint(ivec2(gl_FragCoord.xy));
        if(nearCode<0.)uv=tc+skinShift(nearCode);
    }
    uv-=sampleShift;
    vec2 shift=(uv-tc)/pixel;
    if(dot(shift,shift)<.0036)uv=tc;
    if(h.w<=0.||any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))return;
    float wasStatic;
    vec3 prev=reconstruct(uv,wasStatic);
    float speed=length((uv-tc)/pixel);
    float motion=smoothstep(.71,5.43,speed);
    float moving=smoothstep(.078,.73,speed);
    // When reprojection is uncertain, sample the current reconstruction
    // at the pixel centre instead of leaving a half-pixel offset.
    cur=mix(cur,centre,moving);
    vec3 bound=sigma*mix(1.91-.36*moving,1.1,motion)+.004;
    vec3 k=abs(prev-mean)/bound;
    vec3 clip=mean+(prev-mean)/max(1.,max(k.r,max(k.g,k.b)));
    float change=length(cur-clip);
    // Recover subpixel wire and leaves when the history is still valid.
    // Keep the short response to flashes and light passing across a wall.
    float weight=min(history,mix(.916-.143*moving,.572,motion)-.25*smoothstep(.52,1.21,change));
    // If both surfaces still cover this footprint, a stationary strand
    // can land on alternating sides of the sample. Accumulate that
    // coverage, but reject a silhouette that has left this footprint.
    if(edge>.5){
        cur=mix(cur,mean,.093*smoothstep(.17,2.,speed));
        weight=min(history,mix(.874,.652,motion));
    }else{
        weight*=1.-smoothstep(.09,.84,abs(still-wasStatic));
        if(body)weight*=mix(.98,.612,motion);
    }
    gl_FragColor=vec4(mix(cur,clip,weight),still);
}
