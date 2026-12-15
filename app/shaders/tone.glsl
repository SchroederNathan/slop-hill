vec3 tone(vec3 c){
    c=max(c,vec3(0.));
    vec3 x=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);
    float lum=dot(x,vec3(.2126,.7152,.0722));
    x=mix(vec3(lum),x,.90);
    x*=mix(vec3(.914,1.011,1.058),vec3(1.05,1.01,.952),smoothstep(.028,.83,lum));
    x+=vec3(.0015,.0025,.003);
    return pow(clamp(x,0.,1.),vec3(.454545));
}
