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
vec4 probeLight(vec3 p,vec3 ng){
    vec4 skyPaths;
    vec3 solar,fixtures;
    vec3 cell=clamp((p+ng*.42-gridStart)/gridStep,vec3(0.),gridDims-1.);
    vec2 a=(cell.xz+.5)/gridDims.xz;
    float y=floor(cell.y);
    vec2 q=vec2(a.x/3.,(a.y+y)/gridDims.y);
    skyPaths=probeBand(q,fract(cell.y));
    solar=probeBand(q+vec2(1./3.,0.),fract(cell.y)).rgb;
    fixtures=probeBand(q+vec2(2./3.,0.),fract(cell.y)).rgb;
    skyPaths.a*=sqrt(max(.2,1.+ng.y*.7));
    skyPaths.a=mix(skyPaths.a,.55,smoothstep(15.,21.,p.y));
    return decodeLight(skyPaths,solar,fixtures);
}
