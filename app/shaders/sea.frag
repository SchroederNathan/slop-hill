uniform sampler2D slopes;
uniform sampler2D inundation;
uniform sampler2D lanterns;
uniform vec3 sheet;
uniform sampler2D airDepth;
uniform sampler2D airColour;
uniform mat4 airVP;
uniform sampler2D waterImage;
uniform mat4 mirrorVP;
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
    if(highWater>0.)return texture(inundation,p/EXTENT+.5).r*BREAK;
    float dist=box(p-vec2(0.,40.),vec2(160.,120.3));
    dist=min(dist,box(p-vec2(-2.777,-92.85),vec2(3.18,12.843)));
    dist=min(dist,box(p-vec2(88.,-116.95),vec2(3.93,36.97)));
    dist=min(dist,box(p-vec2(-98.,-102.7),vec2(3.91,22.71)));
    dist=min(dist,box(p-vec2(-137.45,-148.2),vec2(17.25,16.5)));
    dist=min(dist,box(p-vec2(-134.25,-121.5),vec2(3.18,3.19)));
    dist=min(dist,box(p-vec2(39.41,-121.5),vec2(44.66,3.933)));
    dist=min(dist,box(p-vec2(-61.77,-121.5),vec2(32.32,3.926)));
    dist=min(dist,box(p-vec2(77.,-150.52),vec2(11.07,3.395)));
    dist=min(dist,box(p-vec2(54.,-154.22),vec2(13.317,12.711)));
    dist=min(dist,box(p-vec2(125.4875,-98.907),vec2(26.0325,18.907)));
    return max(0.,dist);
}
float fresnel(vec3 n,vec3 d){
    return .026+.933*pow5(1.-saturate(dot(n,d)));
}
// Match depth along a ray leaving the sea. The air pass discards the
// buildings below the waterline. A ray leaving the capture falls through
// to the sky. Only the refracted ray is evaluated inside Snell's window.
vec3 windowColour(vec3 p,vec3 d){
    vec3 distant=skyLight(vec3(d.x,max(.013,d.y),d.z));
    vec4 from=airVP*vec4(p,1.),delta=airVP*vec4(d,0.);
    float a=.013,b=.134;
    vec2 uv=vec2(-1.);
    bool hit=false;
    for(int i=0;i<14;i++){
        vec4 clip=from+delta*b;
        if(clip.w<.01)break;
        vec3 point=clip.xyz/clip.w*.5+.5;
        if(max(abs(point.x-.5),abs(point.y-.5))>.5)break;
        float wall=textureLod(airDepth,point.xy,0.).r;
        if(wall<1.&&wall<point.z){hit=true;uv=point.xy;break;}
        a=b;
        b=1.824*b+.202;
    }
    if(!hit)return distant;
    for(int j=0;j<4;j++){
        float q=.5*(a+b);
        vec4 pos=from+delta*q;
        vec3 screen=pos.xyz/pos.w*.5+.5;
        if(textureLod(airDepth,screen.xy,0.).r<screen.z){b=q;uv=screen.xy;}
        else a=q;
    }
    return mix(textureLod(airColour,uv,0.).rgb,distant,smoothstep(.463,.501,max(abs(uv.x-.5),abs(uv.y-.5))));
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
      peak=1.-smoothstep(.691,.909,wide.b);
      normalOffset=(wide.rg+.917*vec2(chop.g,-chop.r)+.704*fleck.rg)
                    *breaker*(1.27+1.952*distanceFade);
    #else
      normalOffset=(lumps.rb+small.rg-.99)*.37;
    #endif
    float calm=1.-smoothstep(72.,312.,depth);
    normalOffset+=(small.rg+micro.bg-1.)*.147*calm;
    normalOffset+=(small.br-.5)*(.361*kettle+.572*churn+.132*bank);
    normalOffset.x+=sign(across)*kettle*.09;
    // Add the small opposing ripples between the dominant swells.
    float row=dot(q,vec2(.411,.934));
    float wind=dot(q,vec2(-.561,.738));
    float close=1.-smoothstep(13.,46.,depth);
    normalOffset+=close*vec2(.341,.967)*sin(21.73*row+lumps.b*5.1-10.46*time)*.041;
    normalOffset+=close*vec2(-.573,.807)*sin(47.61*wind+small.b*3.07-18.37*time)*.024;
    vec3 card=vec3(0.);
    if(highWater>0.&&immersed<.5){
        vec2 uv=.5+.5*(p.xz-sheet.xy)*sheet.z;
        float edge=1.-smoothstep(.438,.496,max(abs(uv.x-.5),abs(uv.y-.5)));
        card=texture(lanterns,uv).rgb*edge;
        normalOffset+=.019*card.b*vec2(cos(row*63.+time),sin(row*43.+time));
    }
    if(rain>.001)normalOffset+=.154*ringsAt(p);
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
        reflected=mix(reflected,min(planar,vec3(highWater>0.?8.:1.35)),borderMask);
    }
    if(immersed>.5){
        // From inside, angles beyond the critical cone reflect the town
        // below. Inside the cone we see daylight bent through the waves.
        vec3 intoAir=refract(-v,-n,1.333);
        vec3 inner=waterOn>.5?min(reflected,vec3(.132)):vec3(.033,.051,.042)*skyGain;
        inner=inner*vec3(.35,.68,.64)+skyGain*vec3(.002,.007,.005);
        if(dot(intoAir,intoAir)>.5){
            vec3 air=windowColour(p,intoAir);
            float reflection=.024+.976*pow5(1.-max(0.,dot(n,intoAir)));
            inner=mix(air*vec3(.84,.966,.927),inner,reflection);
        }
        gl_FragColor=vec4(inner,1.);
        return;
    }
    float scatter=clamp(dot(v,-sunDir)*.5+.5,0.,1.);
    float shoal=smoothstep(-.211,.317,p.y-tide);
    vec3 deep=vec3(.0025,.0063,.0071);
    vec3 shallow=vec3(.011,.029,.024);
    vec3 water=mix(deep,shallow,.163+.381*shoal+.18*bank+.166*lumps.r);
    water*=.519+shadow*(.486+.324*scatter);
    water+=vec3(.036,.061,.049)*shadow*max(0.,dot(n,sunDir))*pow(scatter,4.)*(.49+shoal);
    float vessel=(1.-smoothstep(-.1,2.,box(vec2(across,along+.453),vec2(1.56,4.718))));
    water*=.98-.377*bank-.32*vessel;
    water*=skyGain;
    float f=fresnel(n,v);
    vec3 c=mix(water,reflected*vec3(.83,.814,.747),(.019+.968*f)*(.916-.268*bank));
    c*=.77+.233*shadow;
    vec3 h=normalize(v+sunDir);
    float glint=max(dot(n,h),0.);
    c+=sunTint*shadow*(.099*pow(glint,136.)+1.63*pow(glint,1381.)+3.37*pow(glint,5476.));
    float runup=.057+.591*(.5+.5*sin(coast*5.5+time*1.98+lumps.r*8.31));
    float wash=bank*(.913+runup*.56+.28*shoal);
    float waterLine=1.-smoothstep(.048,.462,coast);
    float ripple=.083*sin(6.68*crest+2.8*along-7.6*time+small.g*5.7);
    float foam=smoothstep(.824,1.171,turbulence+.39*wash+.246*waterLine+.379*peak+(.42+ripple)*kettle+.411*churn);
    foam+=.106*bank*small.r;
    float lace=smoothstep(.36,.51,micro.g)*(.493+.495*small.g);
    vec3 white=vec3(.131,.172,.165)*skyGain+sunTint*shadow*.493;
    c=mix(c,white,foam*(.391+.609*lace)*(.39+.61*calm));
    if(beaconOn>.5){
        vec3 off=p-lightPoint;
        float beam=beamEnergy(off);
        float focus=max(0.,dot(n,normalize(v-normalize(off))));
        c+=beaconTint*beam*(.036+3.61*pow(focus,153.));
    }
    if(highWater>0.){
        float shimmer=saturate(.46+6.77*dot(n.xz,v.xz));
        c*=1.-.37*card.g;
        c+=vec3(1.,.278,.051)*card.r*(.043+.23*shimmer*shimmer+.088*card.b);
    }
    float haze=smoothstep(167.,715.,depth);
    c=mix(c,skyLight(normalize(vec3(-v.x,.001,-v.z)))*.534,haze);
    gl_FragColor=vec4(c,1.);
}
