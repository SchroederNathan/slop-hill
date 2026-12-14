varying vec3 ray;
uniform float reelFrame;
uniform vec3 boatAt;

float daylight(vec3 d){
    vec3 q=skyLight(normalize(vec3(d.x,d.y+.073,d.z)));
    float cloud=dot(q,vec3(.35,.42,.23));
    return min(1.,.156+1.378*sqrt(cloud));
}
void main(){
    vec3 d=normalize(ray);
    float c=daylight(d);
    float elevation=max(0.,d.y);
    float az=atan(d.z,d.x);
    float hills=.018+.022*sin(6.73*az)+.012*sin(18.4*az)+.022*texture(grainMap,vec2(az*1.97,.41)).r;
    if(d.y<hills)c=.427-.152*elevation+.078*sin(6.*az);
    if(d.y<-.0005){
        float range=-cameraPosition.y/d.y;
        vec2 p=cameraPosition.xz+d.xz*range;
        vec2 a=p*vec2(.027,.103);
        vec2 r=texture(grainMap,a+vec2(.006,-.024)*reelFrame).rg-.5;
        vec2 v=texture(grainMap,a*3.66+vec2(.081,.046)*reelFrame).rg-.5;
        vec3 n=normalize(vec3(.95*r.x+.257*v.x,1.,.49*r.y+.28*v.y));
        vec3 b=reflect(d,n);
        float sparkle=max(0.,dot(b,normalize(vec3(-.222,.383,-.913))));
        c=.119+.613*daylight(b)*(.21+.67*pow5(1.-saturate(dot(n,-d))));
        c+=1.538*pow(sparkle,184.);
        vec2 boat=p-boatAt.xz;
        float wake=(1.-smoothstep(.0,1.63,abs(abs(boat.y)-1.374+.252*min(boat.x,0.)+r.x)))*(1.-smoothstep(5.,6.,boat.x));
        c+=wake*exp(-.087*max(0.,-boat.x))*(.31+.642*v.x);
        float shadow=(1.-smoothstep(3.,7.1,abs(boat.x+r.x*2.8)))*(1.-smoothstep(0.,10.,abs(boat.y)));
        c*=1.-.483*shadow;
        c=mix(c,.513,smoothstep(105.,434.,range));
    }
    gl_FragColor=vec4(vec3(c),1.);
}
