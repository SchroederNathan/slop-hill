// The two scales are in the same ink sheet. Draw needles at the original
// engraving scale, then filter their coverage by the pixel footprint.
uniform vec4 meters[4];
uniform float insertIndex;
vec3 meterLight(vec3 paper,vec3 n,vec3 v){
    vec4 state=meters[int(paint.g+.5)];
    bool band=paint.r<1.5;
    vec2 q=st*1024.-.5-(band?BAND_INK:COIL_INK);
    vec2 size=band?vec2(991.,247.):vec2(479.,275.);
    vec2 border=min(q,size-q);
    vec2 a;
    vec2 dir;
    float len;
    if(band){
        a=vec2(34.+924.*state.x,7.);
        dir=vec2(0.,1.);
        len=188.;
    }else{
        float angle=(state.y-.5)*1.842;
        a=vec2(240.,295.);
        dir=vec2(sin(angle),-cos(angle));
        len=247.;
    }
    vec2 d=q-a;
    vec2 toNeedle=d-dir*clamp(dot(d,dir),0.,len);
    float r=length(toNeedle);
    float spread=clamp(fwidth(r),1.,23.);
    float width=band?4.4:2.85;
    float stroke=(1.-smoothstep(width-.48*spread,width+.53*spread,r))*min(1.,width*1.74/spread);
    float shadow=length(toNeedle-vec2(5.,3.));
    float shade=1.-.53*exp(-.0065*shadow*shadow);
    vec3 ink=band?vec3(.29,.012,.003):vec3(.009,.006,.004);
    float lamp=smoothstep(0.,91.,border.x)*smoothstep(0.,32.,border.y);
    float falloff=(.09+.54*lamp+.37*smoothstep(.0,.56,border.y/size.y));
    vec3 light=mix(paper*shade,ink,stroke);
    vec3 warm=vec3(1.39,.547,.167)*falloff;
    float lock=smoothstep(.06,.856,state.z);
    if(!band)warm=mix(warm,vec3(.541,1.14,.548)*falloff,lock);
    float lateral=max(0.,1.-border.x/132.);
    float ends=exp(-.013*max(0.,border.x))*(.25+border.y/size.y);
    light*=state.w*.633*(warm+vec3(.777,.269,.058)*ends+vec3(.181,.031,.003)*lateral);
    // Reflection in slightly convex glass over the printed face.
    vec2 xy=q/size-.5;
    vec3 axis=normalize(vec3(n.z,0.,-n.x));
    vec3 normal=normalize(n+.079*xy.x*axis-vec3(0.,.061*xy.y,0.));
    float window=dot(v,normal);
    float strip=dot(v,axis)+.29*v.y-.046;
    float glare=pow(max(0.,1.-abs(strip)),17.);
    return light+(.005+.035*glare+.132*pow5(1.-saturate(window)))*vec3(.56,.691,.784);
}
