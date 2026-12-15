varying vec4 colour;
void main(){
    vec2 uv=gl_PointCoord*2.-1.;
    gl_FragColor=colour*(1.-smoothstep(.031,1.,dot(uv,uv)));
}
