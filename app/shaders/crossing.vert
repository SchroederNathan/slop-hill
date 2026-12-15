// Project the energy crossing a patch of the wave field onto a plane
// in the water. Pad the simulation tile so crossing rays wrap both seams.
uniform sampler2D slopes;
uniform vec3 sunDir;
uniform float time;
varying vec2 parcel;
varying float flux;
void main(){
    vec2 source=position.xy*1.27;
    parcel=.5+.5*source;
    vec2 slope=textureLod(slopes,parcel,0.).rg;
    slope+=.658*textureLod(slopes,parcel*2.+vec2(-.007,.003)*time,0.).rg;
    vec3 normal=normalize(vec3(-slope.x,1.,-slope.y));
    vec3 d=refract(-sunDir,normal,.75019);
    vec3 flatRay=refract(-sunDir,vec3(0.,1.,0.),.75019);
    vec2 shift=flatRay.xz/flatRay.y-d.xz/d.y;
    flux=clamp(dot(normal,sunDir)/max(.14,sunDir.y),.01,2.5);
    gl_Position=vec4(source+shift*(2.*3.872/PATCH),0.,1.);
}
