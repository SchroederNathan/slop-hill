attribute vec2 chart;
attribute vec4 ink;
varying vec3 worldPos;
varying vec3 geom;
varying vec2 st;
varying vec2 lightUV;
varying vec4 paint;
uniform float time;
void main(){
    vec3 pos=position;
    vec3 n=normal;
    #ifdef USE_INSTANCING
        pos=(instanceMatrix*vec4(pos,1.)).xyz;
        n=mat3(instanceMatrix)*n;
    #endif
    worldPos=(modelMatrix*vec4(pos,1.)).xyz;
    geom=normalize(mat3(modelMatrix)*n);
    st=uv;
    lightUV=chart;
    paint=ink;
    gl_Position=projectionMatrix*viewMatrix*vec4(worldPos,1.);
}
