uniform sampler2D velocity;
uniform sampler2D pressure;
const ivec3 X=ivec3(1,0,0),Y=ivec3(0,1,0),Z=ivec3(0,0,1);
vec3 v(ivec3 i){return texelFetch(velocity,at(i),0).xyz;}
float p(ivec3 i){return texelFetch(pressure,at(i),0).r;}
void main(){
    ivec2 pixel=ivec2(gl_FragCoord.xy);
    ivec3 i=cellOf(pixel);
    // The cell size cancels between the pressure Laplacian and gradient.
    // Keep both pressure and divergence in velocity units until projection.
    #ifdef DIVERGENCE
        float div=(v(i+X).x-v(i-X).x+v(i+Y).y-v(i-Y).y+v(i+Z).z-v(i-Z).z)*.5;
        gl_FragColor=vec4(-div/6.,div,0.,0.);
    #elif defined(PROJECT)
        vec3 gradient=vec3(p(i+X)-p(i-X),p(i+Y)-p(i-Y),p(i+Z)-p(i-Z));
        gl_FragColor=vec4(v(i)-.5*gradient,0.);
    #else
        float div=texelFetch(pressure,pixel,0).g;
        float sum=p(i+X)+p(i-X)+p(i+Y)+p(i-Y)+p(i+Z)+p(i-Z);
        gl_FragColor=vec4((sum-div)/6.,div,0.,0.);
    #endif
}
