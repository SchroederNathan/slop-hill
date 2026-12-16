varying vec2 tc;
uniform sampler2D fogDepth;
uniform sampler2D incidentImage;
uniform vec3 fogEye;
uniform mat4 fogVP;
vec4 fogTap(vec2 p,int k){
    vec2 t=(vec2(fogTile(k))+p)*.125;
    return readFog(textureLod(scattering,t,0.));
}
void main(){
    // The reflection occupies the lower-left part of the larger
    // camera target. Only the fog grid spans the full UV rectangle.
    float depth=texelFetch(fogDepth,ivec2(gl_FragCoord.xy),0).x;
    vec4 q=fogVP*vec4(tc*2.-1.,depth*2.-1.,1.);
    float d=min(fogReach,length(q.xyz/q.w-fogEye));
    float i=min(63.,floor(sqrt(d/fogReach)*64.));
    vec2 p=clamp(tc,.5/fogGrid,1.-.5/fogGrid);
    vec4 front=i<1.?vec4(0.,0.,0.,1.):fogTap(p,int(i)-1);
    vec4 back=fogTap(p,int(i));
    float f=clamp((d-radiusAt(i))/(radiusAt(i+1.)-radiusAt(i)),0.,1.);
    // Interpolate optical depth inside the last shell, where a railing
    // or the edge of a hand can lie much nearer than the next pixel.
    float a=back.a/max(front.a,1.e-6);
    if(a<.976)f=(1.-pow(max(.00001,a),f))/(1.-a);
    vec4 air=mix(front,back,f);
    #ifdef RETURNING
        gl_FragColor=vec4(air.rgb+air.a*texelFetch(incidentImage,ivec2(gl_FragCoord.xy),0).rgb,1.);
    #else
        gl_FragColor=air;
    #endif
}
