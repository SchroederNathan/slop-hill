uniform vec3 firePos[3];
uniform vec3 fireColour[3];
uniform float fireRange;
uniform vec3 fireRoot;
uniform float traceFire;
uniform vec2 incidence;
uniform int cachedFire;
uniform vec3 origins[4];
uniform vec3 bPosition[9];
uniform vec3 bNormal[9];
uniform vec3 bPower[9];
uniform float gi;

vec3 brdf(vec3 base,vec3 f0,vec3 n,vec3 v,vec3 l,float r){
    float nl=saturate(dot(n,l)),nv=max(.04,dot(n,v));
    vec3 h=normalize(v+l);
    float nh=saturate(dot(n,h)),vh=saturate(dot(v,h));
    float a=r*r, a2=a*a;
    float dd=1.+nh*nh*(a2-1.);
    float D=a2/max(.000001,dd*dd);
    float k=(r+1.)*(r+1.)*.125;
    float vis=.25/(mix(nv,1.,k)*mix(nl,1.,k));
    vec3 F=f0+(1.-f0)*pow5(1.-vh);
    vec3 result=nl*((1.-F)*base+D*F*vis);
    #ifdef FIGURE
      result+=diffuseWrap(base,n,v,l);
    #endif
    return result;
}
vec3 torchBounce(vec3 p,vec3 n){
    vec3 c=vec3(0.);
    for(int i=0;i<9;i++){
        vec3 d=bPosition[i]-p;
        float d2=dot(d,d);
        if(d2<25.){
            vec3 l=d*inversesqrt(max(.00001,d2));
            c+=bPower[i]*(saturate(dot(n,l))*saturate(dot(bNormal[i],-l))*(1.-smoothstep(8.,25.,d2))/(.25+d2));
        }
    }
    return c;
}
#ifndef CACHED_FIRE_ONLY
bool obstructed(int cursor,vec3 from,vec3 ray){
    if(cursor<0)return false;
    int end=int(treeAt(cursor).w);
    vec3 inv=1./(ray+vec3(.0000003));
    // Both the left child and the escape link are strictly forward.
    // The root's end address bounds traversal even in a dense corner.
    while(cursor<end){
        vec4 boxA=treeAt(cursor),boxB=treeAt(cursor+1);
        vec3 t=(boxA.xyz-from)*inv,s=(boxB.xyz-from)*inv;
        vec3 enter=min(t,s),leave=max(t,s);
        if(max(0.,max3(enter))<=min(1.,-max3(-leave))){
            int count=int(boxB.w);
            if(count==0){cursor+=2;continue;}
            for(int k=0;k<5;k++){
                if(k>=count)break;
                int j=cursor+2+3*k;
                vec3 a=treeAt(j).xyz,e=treeAt(j+1).xyz,h=treeAt(j+2).xyz;
                vec3 p=cross(ray,h);
                float det=dot(e,p);
                if(abs(det)<1.e-7)continue;
                vec3 w=from-a;
                float u=dot(w,p)/det;
                if(u<0.||u>1.)continue;
                vec3 q=cross(w,e);
                float v=dot(ray,q)/det;
                if(v<0.||v+u>1.)continue;
                float d=dot(h,q)/det;
                if(d>.003&&d<.991)return true;
            }
        }
        cursor=int(boxA.w);
    }
    return false;
}
#endif
float cachedShadow(vec3 from,vec3 source){
    float occluded=0.;
    for(int i=0;i<4;i++){
        vec3 ray=from-source-origins[i];
        vec2 uv=ray.xy/dot(abs(ray),vec3(1.));
        if(ray.z<0.)uv=(1.-abs(uv.yx))*(2.*step(vec2(0.),uv)-1.);
        vec2 at=clamp(floor((uv*.5+.5)*incidence.y),vec2(0.),vec2(incidence.y-1.));
        at+=vec2(incidence.y*float(i),incidence.x);
        vec4 plane=texelFetch(fireTree,ivec2(at),0);
        occluded+=step(plane.w+.003,dot(ray,plane.xyz));
    }
    return occluded*.25;
}
float fireVisibility(int i,vec3 p,vec3 ng,vec3 d,float d2){
    if(traceFire<.5||d2>42.||mirrorPass>.5||dot(ng,d)<.012)return 1.;
    if(i==cachedFire){
        float blocked=cachedShadow(p+ng*.019,p+d);
        return 1.-.816*blocked*(1.-smoothstep(22.,42.,d2));
    }
    #ifdef CACHED_FIRE_ONLY
    return 1.;
    #else
    // Each sub-pixel samples a different point within the moving flame.
    // Accumulating those samples produces a penumbra on the street.
    vec2 px=gl_FragCoord.xy+floor(time*60.)*vec2(1.17,4.13);
    vec3 jitter=vec3(hash(px),hash(px.yx*1.81),hash(px*1.67+1.37))-.5;
    vec3 from=p+ng*.019;
    vec3 ray=firePos[i]+jitter*vec3(.136,.29,.136)-from;
    bool blocked=obstructed(int(fireRoot[i]),from,ray);
    return blocked?mix(.184,1.,smoothstep(22.,42.,d2)):1.;
    #endif
}
// leaf optics
vec3 litSurface(vec3 base,vec3 f0,float rough,vec3 ng,vec3 n,vec3 v,vec3 p,vec3 relief){
    vec4 ir=irradiance(p,ng,n);
    ir.a*=ir.a;
    vec3 skylight=vec3(.178,.227,.264)*ir.a*skyGain;
    vec3 incident=skylight+ir.rgb*.79*gi+.0019*skyGain+lightning*.34*ir.a;
    vec3 result=(base+f0*.21)*incident*relief.z;
    float nl=dot(ng,sunDir);
    #ifdef SALVAGE
    if(foliage()){
        result=canopyLight(base,f0,rough,ng,n,v,p,incident);
    }else
    #endif
    if(nl>-.045){
        float sh=directShadow(p,ng)*relief.x;
        #ifdef SALVAGE
          vec3 filterLight=mariners(p,rockMaps);
        #else
          vec3 filterLight=mariners(p,diffuseMaps);
        #endif
        result+=sh*sunTint*filterLight*brdf(base,f0,n,v,sunDir,rough)*smoothstep(-.05,.055,nl);
    }
    if(beaconOn>.5&&p.y>6.&&p.z< -61.){
        vec3 off=p-lightPoint;
        float beam=beamEnergy(off);
        result+=beaconTint*beam*brdf(base,f0,n,v,-normalize(off),max(.31,rough));
    }
    if(flashOn>.5){
        vec3 d=flashOrigin-p;
        float d2=dot(d,d);
        vec3 l=d*inversesqrt(max(d2,.0001));
        float alignment=dot(-l,flashDir);
        if(alignment>flashCone.x&&d2<flashCone.z*flashCone.z){
            float cone=smoothstep(flashCone.x,flashCone.y,alignment);
            float hotspot=.48+.52*smoothstep(.984,.9997,alignment);
            float beam=attenuation(.36+d2,flashCone.z)*cone*hotspot;
            #ifdef OPERATOR
            // Part of the beam spills across raised sleeves. Suppress
            // the hot centre inside the lamp's near field.
            beam*=.131+.61*smoothstep(.12,.73,d2);
            #endif
            result+=brdf(base,f0,n,v,l,rough)*flashColour*beam*relief.y*torchShadow(p+ng*.012);
        }
        result+=gi*base*torchBounce(p,n);
    }
    for(int i=0;i<3;i++){
        vec4 source=vec4(firePos[i],1.);
        if(i==0&&cachedFire==0)source=texelFetch(fireTree,ivec2(0,int(incidence.x+incidence.y)),0);
        vec3 d=source.xyz-p;
        float d2=dot(d,d);
        if(d2<fireRange*fireRange){
            vec3 l=d*inversesqrt(max(d2,.006));
            float visibility=fireVisibility(i,p,ng,d,d2)*mix(.134,1.,figureShadow(-2-i,p,ng));
            result+=fireColour[i]*source.w*brdf(base,f0,n,v,l,rough)*attenuation(.21+d2,fireRange)*visibility;
        }
    }
    int header=lampCell(p);
    vec4 indices=vec4(0.);
    for(int i=0;i<MAX_LAMPS;i++){
        if(i>=(header&63))break;
        if((i&3)==0)indices=treeAt((header>>6)+(i>>2));
        int id=int(indices[i&3]);
        vec4 lamp=treeAt(FIRST_LAMP+id*2);
        vec3 d=lamp.xyz-p;
        float r=lamp.w;
        float d2=dot(d,d);
        if(d2<r*r){
            vec3 l=d*inversesqrt(max(d2,.001));
            vec3 light=emissiveColour(treeAt(FIRST_LAMP+id*2+1),lamp.xyz);
            #ifdef SALVAGE
              float visibility=lampShadow(rockMaps,id,-d,r,ng);
            #else
              float visibility=lampShadow(diffuseMaps,id,-d,r,ng);
            #endif
            visibility=min(visibility,figureShadow(id,p,ng));
            result+=light*(brdf(base,f0,n,v,l,max(.28,rough))+.073*base)*attenuation(.158+d2,r)*mix(.084,1.,visibility);
            #if !defined(SALVAGE) && !defined(FIGURE) && !defined(MAPPED)
            // The bath reflects the whole red dome, including its wire guard.
            if(rough<.144&&ng.y>.93&&(paint.a==F_BATH||paint.a==F_BILL&&paint.g==3.)){
                vec3 ray=reflect(-v,n);
                vec2 offset=ray.xz*((d.y+.142)/max(.029,ray.y))-d.xz;
                float r=length(offset);
                float edge=1.-smoothstep(.148,.211,r);
                float bars=smoothstep(.009,.022,abs(fract((offset.x+offset.y*.127)*16.45+.5)-.5)*.061);
                float sheen=.029+.439*pow5(1.-saturate(dot(n,v)));
                result+=vec3(4.23,.126,.017)*sheen*visibility*edge*(.721+.279*bars);
            }
            #endif
        }
    }
    return result;
}
