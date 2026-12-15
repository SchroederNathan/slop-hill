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
uniform vec4 whaleChart;
uniform vec4 surfacing[2];
uniform vec4 flukes[2];
uniform sampler2D sounding;

// The dynamic bathymetry holds linear radiance and the height of the
// nearest dorsal surface. Follow the refracted ray through a few metres
// of water without a readback or a screen-space silhouette restriction.
vec4 underwaterAnimal(vec3 p,vec3 dir,vec2 uv){
    float last=0.,t=.024;
    vec4 colour=vec4(0.);
    for(int k=0;k<11;k++){
        vec3 q=p+dir*t;
        vec2 loc=uv+dir.xz*vec2(1.,-1.)*(t*whaleChart.z);
        vec4 body=textureLod(sounding,loc,0.);
        float delta=body.a*10.-5.+tide-q.y;
        if(delta>0.&&body.a>.054){
            float near=last,far=t;
            for(int j=0;j<3;j++){
                float mid=.5*(near+far);
                vec2 tap=uv+dir.xz*vec2(1.,-1.)*(mid*whaleChart.z);
                vec4 value=textureLod(sounding,tap,0.);
                if(value.a*10.-5.+tide>p.y+dir.y*mid){
                    far=mid;
                    body=value;
                }else near=mid;
            }
            vec3 lit=body.rgb*body.rgb/3.21;
            vec3 loss=exp(-vec3(1.3,.62,.551)*far);
            vec3 haze=vec3(.007,.039,.037)*skyGain;
            colour=vec4(lit*loss+haze*(1.-loss),1.-smoothstep(1.33,3.96,far));
            break;
        }
        last=t;
        t=t*1.342+.069;
    }
    return colour;
}

// The bow wave follows the breathing animal. As it sounds, the pressure
// ridge folds back into the pool of bubbles left by the trailing flukes.
vec3 wakes(vec2 p,float grit,float rough){
    vec3 outflow=vec3(0.);
    for(int i=0;i<2;i++){
        float size=i==0?1.:.461;
        vec4 row=surfacing[i],tail=flukes[i];
        float age=row.w;
        vec2 nose=vec2(cos(row.z),-sin(row.z));
        vec2 right=vec2(-nose.y,nose.x);
        vec2 q=(p-row.xy)/size;
        float x=dot(nose,q),y=dot(right,q);
        float side=abs(y);
        float sweep=smoothstep(2.2,4.7,age);
        float diving=smoothstep(6.82,10.74,age);
        float swell=smoothstep(.739,2.347,age)*(1.-smoothstep(9.24,10.851,age));
        float front=4.53-.967*sweep-6.287*diving;
        float aft=front-x;
        float beam=1.183+.829*smoothstep(.3,5.123,aft)+max(0.,aft-5.413)*.228;
        float band=side-beam+.407*sin(aft*1.053+time*.541)+.62*(grit-.5);
        float arch=length(vec2(min(aft,0.),y))-1.30;
        float arc=aft<0.?arch:band;
        float roll=1.-smoothstep(.041,.612+.042*max(0.,aft),abs(arc+1.138*(rough-.5)));
        float bow=roll*swell*(1.-smoothstep(5.184,13.747,aft));
        float wash=smoothstep(1.174,5.,aft)*(1.-smoothstep(10.,18.,aft));
        wash*=1.-smoothstep(.737,3.477,side);
        wash*=smoothstep(1.431,4.46,age)*(1.-smoothstep(8.141,11.41,age));
        float radius=length((p-tail.xy)/size);
        float reach=min(5.42,1.32+1.18*max(0.,age-9.23));
        float breach=smoothstep(8.51,9.82,age)*(1.-smoothstep(12.74,15.917,age));
        float ring=radius-reach+.683*(grit-.5);
        float pool=(1.-smoothstep(0.,1.44,ring))*breach;
        float ridge=.61+.41*cos(ring*6.21+time*1.219+3.*rough);
        float flux=.722*bow+.36*wash+pool*(.321+.438*ridge);
        vec2 slope=right*sign(y)*(bow*sin(arc*7.74)*.174)+nose*wash*.041;
        slope+=(p-tail.xy)*pool*sin(ring*7.64+grit*1.46)*.073/max(.7,length(p-tail.xy));
        outflow+=vec3(slope,flux);
    }
    return outflow;
}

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
    vec2 bodyUV=(p.xz-whaleChart.xy)*vec2(1.,-1.)*whaleChart.z+.5;
    bool tracked=whaleChart.z>0.&&max(abs(bodyUV.x-.5),abs(bodyUV.y-.5))<.495;
    float fringe=0.,chopFoam=0.;
    if(tracked){
        vec3 waves=wakes(p.xz,small.g,lumps.b);
        normalOffset+=waves.xy;
        chopFoam=waves.z;
        float level=textureLod(sounding,bodyUV,0.).a*10.-5.+tide-p.y;
        fringe=1.-smoothstep(.014,.149+.257*small.r,abs(level));
        normalOffset+=.516*(small.rb-.5)*min(1.,chopFoam+.63*fringe);
    }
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
    if(tracked){
        vec4 below=underwaterAnimal(p,refract(-v,n,.7502),bodyUV);
        water=mix(water,below.rgb,below.a);
        f*=1.-.473*below.a;
    }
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
    if(tracked){
        vec3 rip=texture(grainMap,flow*4.37+small.rb*.213+normalOffset*.271).rgb;
        float bubbles=.437*micro.g+.271*small.g+.292*rip.r;
        float growth=.762+.476*lumps.g;
        float air=min(1.,growth*(.628*fringe+.572*chopFoam));
        float line=smoothstep(.834,1.194,bubbles+air+.24*(micro.b-.5));
        foam=max(foam,min(1.,.946*line));
        c+=vec3(.021,.036,.031)*skyGain*(.277+small.g)*air*(.41+.57*shadow);
    }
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
