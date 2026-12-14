uniform sampler2D slopes;
uniform sampler2D waterImage;
uniform mat4 mirrorVP;
uniform vec3 boatPosition;
uniform vec3 headingSpeed;
uniform float waterOn;
uniform float tide;
uniform float mirrorPlane;
varying vec3 positionWS;
varying vec3 waveNormal;
varying vec2 samplePoint;
varying float breaker;
float box(vec2 p,vec2 halfSide){
    vec2 d=abs(p)-halfSide;
    return length(max(d,0.))+min(max(d.x,d.y),0.);
}
float shore(vec2 p){
    float dist=box(p-vec2(0.,40.),vec2(160.,120.3));
    dist=min(dist,box(p-vec2(-2.777,-92.85),vec2(3.18,12.843)));
    dist=min(dist,box(p-vec2(88.,-116.95),vec2(3.93,36.97)));
    dist=min(dist,box(p-vec2(-98.,-102.7),vec2(3.91,22.71)));
    dist=min(dist,box(p-vec2(39.41,-121.5),vec2(44.66,3.933)));
    dist=min(dist,box(p-vec2(-61.77,-121.5),vec2(32.32,3.926)));
    dist=min(dist,box(p-vec2(77.,-150.52),vec2(11.07,3.395)));
    dist=min(dist,box(p-vec2(54.,-154.22),vec2(13.317,12.711)));
    return max(0.,dist);
}
float fresnel(vec3 n,vec3 d){
    return .026+.933*pow5(1.-saturate(dot(n,d)));
}
void main(){
    vec3 p=positionWS;
    vec3 v=normalize(cameraPosition-p);
    float depth=length(cameraPosition-p);
    vec2 q=samplePoint;
    float along=dot(q-boatPosition.xz,headingSpeed.xy);
    float across=dot(q-boatPosition.xz,vec2(headingSpeed.y,-headingSpeed.x));
    float speed=headingSpeed.z;
    float edge=abs(across);
    float aft=max(-along,0.);
    float stern=(1.-smoothstep(-41.,-3.,along));
    float crest=along*.358+edge-1.98;
    float curl=.502*sin(1.91*aft-4.6*time);
    float kettle=(1.-smoothstep(.11,1.24+.067*aft,abs(crest+curl*.332)))
        *smoothstep(-46.,-1.,along)*(1.-smoothstep(4.5,6.,along))*smoothstep(.05,3.,speed);
    float churn=smoothstep(-28.,-.7,along)*(1.-smoothstep(-6.,-3.,along))
        *(1.-smoothstep(1.,2.35+aft*.148,edge))*smoothstep(.05,2.3,speed);
    float coast=shore(p.xz);
    float bank=1.-smoothstep(.19,3.98,coast);
    vec2 drift=.013*time*vec2(-.78,-.469);
    vec2 flow=q*.081+drift;
    vec3 lumps=texture(grainMap,flow).rgb;
    vec3 small=texture(grainMap,q*.542+drift*3.416).rgb;
    vec3 micro=texture(grainMap,q*1.876+drift*6.437).rgb;
    float turbulence=lumps.g*.343+small.r*.392+micro.b*.265;
    float shadow=sunTap(p+vec3(.0,.133,.0));
    vec2 normalOffset=vec2(.0);
    float peak=0.;
    #ifdef SPECTRUM
      vec4 wide=texture(slopes,q/PATCH);
      vec4 chop=texture(slopes,vec2(-q.y,q.x)*2.617/PATCH+drift*.296);
      vec4 fleck=texture(slopes,(q+vec2(.364,-.361)*time)*9.612/PATCH);
      float distanceFade=1.-smoothstep(14.,175.,depth);
      peak=1.-smoothstep(.447,.86,wide.b);
      normalOffset=(wide.rg+.631*vec2(chop.g,-chop.r)+.397*fleck.rg)
                    *breaker*(.641+.973*distanceFade);
    #else
      normalOffset=(lumps.rb+small.rg-.99)*.221;
    #endif
    float calm=1.-smoothstep(72.,312.,depth);
    normalOffset+=(small.rg+micro.bg-1.)*.044*calm;
    normalOffset+=(small.br-.5)*(.361*kettle+.572*churn+.132*bank);
    normalOffset.x+=sign(across)*kettle*.09;
    vec3 n=normalize(waveNormal-vec3(normalOffset.x,0.,normalOffset.y));
    vec3 ray=reflect(-v,n);
    vec3 light=skyLight(vec3(ray.x,max(.026,ray.y),ray.z));
    vec3 reflected=min(light,vec3(2.));
    if(waterOn>.5){
        // Virtual camera reflected about mean tide. Distortion vanishes near
        // a shoreline, leaving fenders and hulls anchored to their reflections.
        vec3 target=vec3(p.x,tide+2.*(mirrorPlane-tide),p.z);
        vec2 uv=projectTo(mirrorVP,target).xy;
        vec2 dr=vec2(dot(n.xz,vec2(viewMatrix[0][0],viewMatrix[2][0])),dot(n.xz,normalize(v.xz)));
        uv+=dr*vec2(.146,.318)*(.417+.583*smoothstep(.0,2.7,coast));
        float borderMask=1.-smoothstep(.426,.5,max(abs(uv.x-.5),abs(uv.y-.5)));
        vec3 planar=texture(waterImage,clamp(uv,.002,.998)).rgb;
        reflected=mix(reflected,min(planar,vec3(1.35)),borderMask);
    }
    float scatter=clamp(dot(v,-sunDir)*.5+.5,0.,1.);
    float shoal=smoothstep(-.211,.317,p.y-tide);
    vec3 deep=vec3(.0093,.0277,.0333);
    vec3 shallow=vec3(.027,.084,.087);
    vec3 water=mix(deep,shallow,.163+.381*shoal+.18*bank+.166*lumps.r);
    water*=.519+shadow*(.486+.324*scatter);
    water+=vec3(.056,.099,.091)*shadow*max(0.,dot(n,sunDir))*pow(scatter,4.)*(.49+shoal);
    float vessel=(1.-smoothstep(-.1,2.,box(vec2(across,along+.453),vec2(1.56,4.718))));
    water*=.98-.377*bank-.32*vessel;
    float f=fresnel(n,v);
    vec3 c=mix(water,reflected,(.081+.912*f)*(.973-.328*bank));
    vec3 h=normalize(v+sunDir);
    float glint=max(dot(n,h),0.);
    c+=sunTint*shadow*(.099*pow(glint,136.)+1.63*pow(glint,1381.)+3.37*pow(glint,5476.));
    float runup=.057+.591*(.5+.5*sin(coast*5.5+time*1.98+lumps.r*8.31));
    float wash=bank*(.596+runup*.332+.31*shoal);
    float waterLine=1.-smoothstep(.048,.462,coast);
    float foam=smoothstep(.867,1.136,turbulence+.43*wash+.327*waterLine+.313*peak+.569*kettle+.593*churn);
    float lace=smoothstep(.36,.51,micro.g)*(.493+.495*small.g);
    vec3 white=vec3(.131,.172,.165)+sunTint*shadow*.493;
    c=mix(c,white,foam*(.391+.609*lace)*(.39+.61*calm));
    float haze=smoothstep(128.,650.,depth);
    c=mix(c,skyLight(normalize(vec3(-v.x,.001,-v.z)))*.724,haze);
    gl_FragColor=vec4(c,1.);
}
