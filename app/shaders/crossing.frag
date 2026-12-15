uniform float pixels;
varying vec2 parcel;
varying float flux;
void main(){
    // Ratio of the footprint on the surface to that of this projected
    // triangle. Overlapping triangles add their light at the fold.
    vec2 a=dFdx(parcel)*pixels,b=dFdy(parcel)*pixels;
    float compression=abs(a.x*b.y-a.y*b.x);
    gl_FragColor=vec4(min(7.,compression*flux),0.,0.,1.);
}
