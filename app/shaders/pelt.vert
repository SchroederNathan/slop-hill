#include <common>
#include <skinning_pars_vertex>
attribute vec4 _surface;
varying vec3 ws;
varying vec3 norm;
varying vec3 rest;
varying vec3 painted;
varying vec4 tissue;
varying mat3 warp;
void main(){
    #include <skinbase_vertex>
    vec3 objectNormal=normal;
    #include <skinnormal_vertex>
    vec3 transformed=position;
    #include <skinning_vertex>
    rest=position;
    norm=normal;
    warp=mat3(modelMatrix)*mat3(skinMatrix);
    tissue=_surface;
    painted=color.rgb;
    vec4 w=modelMatrix*vec4(transformed,1.);
    ws=w.xyz;
    gl_Position=projectionMatrix*viewMatrix*w;
}
