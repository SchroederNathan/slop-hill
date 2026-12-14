varying vec2 tc;
void main(){
    tc=position.xy*.5+.5;
    gl_Position=vec4(position.xy,0.,1.);
}
