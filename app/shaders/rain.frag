varying vec2 local;
varying vec4 wet;
varying float striking;
void main(){
    float radial=local.x*local.x;
    float edge=striking<0.?(.37+.63*(1.-local.y)*.5)*(1.-smoothstep(.79,1.,abs(local.y))):1.;
    if(striking>=0.)radial+=local.y*local.y;
    float alpha=wet.a*edge*(1.-smoothstep(.013,1.,radial));
    gl_FragColor=vec4(wet.rgb*alpha,alpha);
}
