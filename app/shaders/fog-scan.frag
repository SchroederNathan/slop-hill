// Inclusive prefix product in base 4. Three passes cover all 64 shells.
// Within each group traverse towards the eye. Extinction commutes, but
// the radiance from a near layer should obscure the layers behind it.
uniform int stride;
void main(){
    ivec2 xy;
    int end;
    addressInFog(xy,end);
    vec4 v=fogAt(xy,end);
    for(int i=1;i<=3;i++){
        int before=end-i*stride;
        if(before>=0)v=fogOver(fogAt(xy,before),v);
    }
    gl_FragColor=storeFog(v);
}
