uniform float gatherRain;
uniform sampler2D transmission;
uniform sampler2D beadField;
uniform vec2 pixel;
uniform mat4 projectionMatrix;

// Sample either side, since we can walk up to a broken window from
// indoors or from the street. The central sample catches sloping glass.
float openSky(vec3 p){
    return 1.-smoothstep(.108,.793,rainHeight(p)-p.y);
}
float sprayed(vec3 p,vec3 n){
    float hit=openSky(p);
    vec3 side=n*vec3(.197,.088,.197);
    float edge=max(openSky(p+side),openSky(p-side));
    float drift=max(openSky(p+side*2.33),openSky(p-side*2.33));
    // Water blown off the lintel reaches the sheltered side of exterior
    // glass. Interior cases have no street capture and receive none.
    float blown=0.;
    if(localProbe.w>-.5){
        float sky=max(irradiance(p+.361*n,n).a,irradiance(p-.361*n,-n).a);
        blown=.53*smoothstep(.091,.532,sky);
    }
    return max(blown,max(hit,.691*edge+.302*drift));
}
float reliefAt(vec2 w){
    return textureLod(beadField,w,0.).r;
}
vec4 droplets(vec4 pane,vec3 p,vec3 ng,vec3 v,bool cabin,bool inside,float fade){
    vec3 side=cross(vec3(0.,1.,0.),normalize(geom));
    vec3 right=dot(side,side)>.0001?normalize(side):vec3(1.,0.,0.);
    vec3 up=cross(normalize(geom),right);
    up*=up.y<-.001?-1.:1.;
    vec3 local=localProbe.w>-.5?localProbe.xyz:p;
    vec2 at=vec2(dot(right,local),dot(up,local));
    // Automotive glass already has a continuous unfolded chart. Use
    // the car centre for the offset, preventing repeated windscreens.
    if(cabin)at=st*vec2(1.373,.674)+(p-localProbe.xyz).xz;
    vec2 uv=at*(1./.768);
    vec2 a=dFdx(uv),b=dFdy(uv);
    vec3 dx=dFdx(p),dy=dFdy(p);
    vec3 du=cross(dy,ng)*a.x+cross(ng,dx)*b.x;
    vec3 dv=cross(dy,ng)*a.y+cross(ng,dx)*b.y;
    float footprint=sqrt(length(cross(dx,dy)));
    fade*=1.-smoothstep(.0024,.00756,footprint);
    if(fade<.001)return pane;
    float wet=fade*sprayed(p,ng);
    if(wet<.001)return pane;
    float mm=768./float(textureSize(beadField,0).x);
    float w=max(mm*.721,min(2.234,footprint*546.));
    vec2 eps=vec2(w/768.,0.);
    float h=reliefAt(uv);
    vec2 slope=vec2(reliefAt(uv-eps.xy)-reliefAt(uv+eps.xy),
                    reliefAt(uv-eps.yx)-reliefAt(uv+eps.yx))*(2.5/w);
    float area=smoothstep(.009,.081,h+.057*length(slope));
    if(area<.003)return pane;
    vec3 slope3=slope.x*du*inversesqrt(1.e-21+dot(du,du))+slope.y*dv*inversesqrt(1.e-21+dot(dv,dv));
    vec3 cap=normalize(ng+slope3*1.43);
    // The middle glass interfaces are parallel. Collapse them to a
    // water boundary, entering the curved side first from outside.
    vec3 through=inside?refract(-v,ng,.75019):refract(-v,cap,.75019);
    vec3 ray=refract(through,inside?normalize(ng-slope3*1.43):ng,1.333);
    vec3 eyeRay=mat3(viewMatrix)*ray;
    vec3 straight=mat3(viewMatrix)*(-v);
    vec2 focal=.5*vec2(projectionMatrix[0].x,projectionMatrix[1].y);
    vec2 bent=eyeRay.xy/max(.19,-eyeRay.z)-straight.xy/max(.19,-straight.z);
    vec2 centre=gl_FragCoord.xy*pixel;
    vec2 displacement=focal*bent;
    vec2 hit=centre+displacement/(1.+length(displacement)*5.1);
    vec2 margin=min(hit,1.-hit);
    float valid=smoothstep(.03,.236,-eyeRay.z)*smoothstep(.01,.057,min(margin.x,margin.y));
    vec3 image=textureLod(transmission,mix(centre,hit,valid),0.).rgb;
    vec3 reflected=reflect(-v,cap);
    vec3 light=streetLight(reflected,.074);
    float angle=saturate(dot(cap,v));
    float rim=.026+.961*pow5(1.-angle);
    float caustic=pow(saturate(dot(reflected,sunDir)),177.)*(1.-cloud);
    float gloss=smoothstep(.434,.938,reflected.y)*(.044+.037*slope.y);
    vec3 spec=min(vec3(.677),light)*(.067+.263*rim)+skyGain*gloss+caustic*sunTint;
    if(inside)spec*=.39;
    float cover=wet*area;
    vec3 lens=image*(.57+.37*angle)*(.21+.79*valid)*(1.-rim);
    lens+=spec+pane.rgb*pane.a*.398;
    // Preserve the fraction of the background not covered by the drop.
    float alpha=mix(pane.a,1.,cover);
    return vec4(mix(pane.rgb*pane.a,lens,cover)/max(.001,alpha),alpha);
}

void main(){
    vec3 p=worldPos;
    if(mirrorPass>.5){
        if(mirrorPass>2.5){if(p.y<mirrorPlane-.21)discard;}
        else if(mirrorPass>1.5?p.y>mirrorPlane-.016:p.y<mirrorPlane+.016)discard;
    }
    vec3 ng=normalize(geom)*(gl_FrontFacing?1.:-1.);
    vec3 eye=cameraPosition-p;
    float distanceToEye=length(eye);
    vec3 v=eye/distanceToEye;
    float finish=floor(paint.a+.5);
    bool cabin=finish==F_SAFETY;
    bool inside=cabin?dot(localProbe.xyz,ng)<0.:dot(localProbe.xyz,ng)>0.;
    vec2 stainUV=vec2(p.x+p.z*.86,p.y-p.z*.68+p.x*.11);
    vec3 wear=texture(grainMap,stainUV*.107).rgb;
    float dry=texture(grainMap,stainUV*.713).y;
    float layer=finish>=32.?6.:finish;
    vec3 maps=texture(normalMaps,vec3(st,layer)).rgb;
    vec3 dye=texture(diffuseMaps,vec3(st,layer)).rgb*paint.rgb/255.;
    vec3 base=pow(dye,vec3(2.2))*(.472+.574*wear.r);
    vec3 n=perturb(ng,p,st,(maps.rg*2.-1.)*.83);
    vec3 c=litSurface(base,vec3(.038),.34+.46*maps.b,ng,n,v,p,vec3(1.));
    float openness=irradiance(p,ng).a;
    float fres=pow5(1.-saturate(dot(ng,v)));
    vec3 refl=skyLight(reflect(-v,n))*(.025+.41*smoothstep(.047,.57,openness));
    float grime=smoothstep(.35,.92,wear.g*.74+dry*.51);
    c=mix(c*.92+.006*skyGain,refl,.054+.612*fres);
    vec4 pane=vec4(c,.126+.40*grime+.39*fres);
    if(finish==F_DISPLAY){
        float film=smoothstep(.53,.832,.41*wear.g+.31*dry+.28*texture(grainMap,st*12.7).b);
        pane=vec4(.16*c+.005*skyGain,.049+.196*film+.49*fres);
    }
    if(cabin||localProbe.w>-.5){
        float runs=texture(grainMap,st*vec2(6.43,.57)).r;
        float dirt=smoothstep(.361,.747,.33*wear.r+.36*dry+.286*runs);
        float g=(cabin?.47:inside?.109:.219)+.31*dirt+.22*fres;
        vec3 dirtColour=vec3(.016,.016,.012)*skyGain*dirt;
        vec3 street=streetLight(reflect(-v,normalize(mix(ng,n,.073))),.157+dirt*.216);
        float factor=inside&&!cabin?.026:.137+.59*fres;
        pane=vec4(dirtColour+c*.093+street*factor*(1.-.515*dirt),g);
    }
    if(mirrorPass>.5){
        pane.rgb=mix(pane.rgb,vec3(.138,.178,.19)*skyGain,1.-exp(-.006*distanceToEye));
    }else if(gatherRain>.001&&finish!=F_DISPLAY){
        float intensity=smoothstep(.0,.913,gatherRain);
        pane=droplets(pane,p,ng,v,cabin,inside,intensity);
    }
    gl_FragColor=pane;
}
