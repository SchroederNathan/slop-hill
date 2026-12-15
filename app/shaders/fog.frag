varying vec2 tc;
uniform sampler2D sceneDepth;
uniform vec3 eye;
uniform mat4 invVP;
vec4 fogTap(vec2 p,int k){
    vec2 t=(vec2(fogTile(k))+p)*.125;
    return readFog(textureLod(scattering,t,0.));
}
void main(){
    float depth=texture(sceneDepth,tc).x;
    vec4 q=invVP*vec4(tc*2.-1.,depth*2.-1.,1.);
    float d=min(fogReach,length(q.xyz/q.w-eye));
    float i=min(63.,floor(sqrt(d/fogReach)*64.));
    vec2 p=clamp(tc,.5/fogGrid,1.-.5/fogGrid);
    vec4 front=i<1.?vec4(0.,0.,0.,1.):fogTap(p,int(i)-1);
    vec4 back=fogTap(p,int(i));
    float f=clamp((d-radiusAt(i))/(radiusAt(i+1.)-radiusAt(i)),0.,1.);
    // Interpolate optical depth inside the last shell, where a railing
    // or the edge of a hand can lie much nearer than the next pixel.
    float a=back.a/max(front.a,1.e-6);
    if(a<.976)f=(1.-pow(max(.00001,a),f))/(1.-a);
    gl_FragColor=mix(front,back,f);
}
