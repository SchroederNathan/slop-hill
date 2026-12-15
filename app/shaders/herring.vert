attribute vec3 details;
attribute vec3 fin;
varying vec3 location;
varying vec3 axis;
varying vec4 skin;
void main(){
    vec3 p=position;
    float angle=fin.x,power=fin.y;
    float trail=.507-p.z;
    float phase=angle-6.71*trail;
    // A travelling wave increases in amplitude towards the fork of
    // the tail. Rotate each cross-section as well as moving its centre.
    float amp=(.009-.033*trail+.143*trail*trail)*power;
    float bend=((.286*trail-.033)*sin(phase)-6.71*amp/power*cos(phase))*power;
    vec3 right=normalize(vec3(1.,0.,bend));
    mat3 local=mat3(right,vec3(0.,1.,0.),vec3(-right.z,0.,right.x));
    p+=position.x*(right-vec3(1.,0.,0.));
    p.x+=amp*sin(phase);
    p.z+=.029*power*power*trail*trail*trail*trail;
    if(details.x==2.)p.y+=.051*details.z*sin(angle*.52);
    vec4 world=instanceMatrix*vec4(p,1.);
    location=world.xyz;
    axis=mat3(instanceMatrix)*local*normal;
    skin=vec4(details,fin.z);
    gl_Position=projectionMatrix*viewMatrix*world;
}
