// An 8 by 8 atlas holds 64 spherical shells, close together near the
// viewer. The depth test is applied after integration at the actual pixel.
uniform vec2 fogGrid;
uniform float fogReach;
uniform sampler2D scattering;
ivec2 fogTile(int layer){
    return ivec2(layer&7,layer>>3);
}
void addressInFog(out ivec2 pixel,out int layer){
    ivec2 d=ivec2(fogGrid);
    ivec2 xy=ivec2(gl_FragCoord.xy);
    ivec2 tile=xy/d;
    pixel=xy-tile*d;
    layer=tile.x+8*tile.y;
}
float radiusAt(float boundary){
    return fogReach*boundary*boundary/4096.;
}
vec4 storeFog(vec4 v){
    #ifdef BYTE_FOG
        return sqrt(clamp(vec4(v.rgb,1.-v.a),0.,1.));
    #else
        return v;
    #endif
}
vec4 readFog(vec4 v){
    #ifdef BYTE_FOG
        v*=v;
        v.a=1.-v.a;
    #endif
    return v;
}
vec4 fogAt(ivec2 pixel,int layer){
    return readFog(texelFetch(scattering,pixel+fogTile(layer)*ivec2(fogGrid),0));
}
vec4 fogOver(vec4 nearValue,vec4 farValue){
    return vec4(nearValue.rgb+nearValue.a*farValue.rgb,nearValue.a*farValue.a);
}
