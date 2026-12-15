uniform float crossing;
attribute vec4 releaseSpeed;
attribute vec3 fall;
varying vec4 sheet;
varying vec3 ws;
void main(){
    float t=crossing-releaseSpeed.w;
    float a=clamp(t,0.,1.13);
    ws=position+releaseSpeed.xyz*a;
    ws.y-=4.905*a*a;
    sheet=vec4(fall,t);
    gl_Position=projectionMatrix*viewMatrix*vec4(ws,1.);
}
