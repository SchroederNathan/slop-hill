uniform sampler2D probes;
uniform vec3 gridDims;
uniform vec3 gridStart;
uniform vec3 gridStep;
vec4 probeBand(vec2 uv,float t){
    return mix(textureLod(probes,uv,0.),textureLod(probes,uv+vec2(0.,1./gridDims.y),0.),t);
}
vec4 decodeLight(vec4 skyPaths,vec3 solar,vec3 fixtures){
    return vec4(skyPaths.rgb*skyPaths.rgb*skyGain+solar*solar*directGain+fixtures*fixtures,skyPaths.a);
}
// A clamped cosine for a collimated source and uniform irradiance for
// a diffuse one. Broaden the terminator so the integral over all normals
// remains one. The two solutions meet when the width equals the moment.
float bounceShape(vec3 coeff,vec3 band,vec3 n){
    float energy=.5*dot(band*band,vec3(.213,.715,.072));
    vec3 m=coeff/3.*inversesqrt(max(energy,1.e-7));
    float a=min(1.,length(m));
    float x=clamp(dot(m,n),-a,a);
    float width=a<=.75?.5*(1.+sqrt(1.-1.3333333*a*a)):sqrt(3.*a*(1.-a));
    float side=max(0.,width-abs(x));
    return 4.*max(0.,x)+side*side/max(.001,width);
}
float skyShape(vec3 m,vec2 diagonal,vec3 n){
    // Clamped-cosine convolution through order two. The unit direction
    // has trace one. Approximate cross terms using its measured mean.
    vec3 q=vec3(diagonal,-diagonal.x-diagonal.y)/1.7320508;
    float x=dot(n,m);
    float crossTerm=x*x-dot(n*n,m*m);
    return clamp(1.+2.*x+1.875*(dot(q,n*n)+.8*crossTerm),0.,4.);
}
vec4 probeLight(vec3 p,vec3 ng,vec3 n){
    vec3 cell=clamp((p+ng*.42-gridStart)/gridStep,vec3(0.),gridDims-1.);
    vec2 a=(cell.xz+.5)/gridDims.xz;
    float y=min(gridDims.y-2.,floor(cell.y));
    vec2 q=vec2(a.x/6.,(a.y+y)/gridDims.y);
    float t=cell.y-y;
    vec4 dome=probeBand(q,t);
    vec4 sun=probeBand(q+vec2(1./6.,0.),t);
    vec4 bulbs=probeBand(q+vec2(2./6.,0.),t);
    vec4 m0=(255.*probeBand(q+vec2(3./6.,0.),t)-128.)/120.;
    vec4 m1=(255.*probeBand(q+vec2(4./6.,0.),t)-128.)/120.;
    vec4 m2=(255.*probeBand(q+vec2(5./6.,0.),t)-128.)/120.;
    float inv=1./max(.018,dome.a);
    vec2 diagonal=(255.*vec2(sun.a,bulbs.a)-128.)/120.;
    float sky=dome.a*dome.a*skyShape(m0.rgb*inv,diagonal*inv,n);
    vec3 d=dome.rgb*dome.rgb*skyGain*bounceShape(m1.rgb,dome.rgb,n);
    vec3 s=sun.rgb*sun.rgb*directGain*bounceShape(m2.rgb,sun.rgb,n);
    vec3 lamp=bulbs.rgb*bulbs.rgb*bounceShape(vec3(m0.a,m1.a,m2.a),bulbs.rgb,n);
    float outside=smoothstep(17.7,22.3,p.y);
    sky=mix(sky,.308+.393*n.y+.092*n.y*n.y,outside);
    return vec4(d+s+lamp,sqrt(sky));
}
vec4 probeLight(vec3 p,vec3 normal){
    return probeLight(p,normal,normal);
}
