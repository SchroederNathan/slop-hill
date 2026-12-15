// Coordinates in metres. Each passing pressure wave reaches a small plant
// and the crown behind it at related times. Short wavelengths only reach
// the flexible tips. Root coordinates are shared across all mesh LODs.
#ifdef SALVAGE
uniform vec2 rainDrift;
uniform float rain;
uniform vec4 passage[7];
vec3 brush(vec3 root,vec3 stem,float tip){
    float crush=0.;
    vec2 deflect=vec2(0.);
    for(int j=0;j<7;j++){
        vec3 d=root-passage[j].xyz;
        float weight=passage[j].w*(1.-smoothstep(.017,.427,dot(d,d)));
        if(weight>crush){
            crush=weight;
            deflect=d.xz*inversesqrt(max(.011,dot(d.xz,d.xz)));
        }
    }
    float height=max(.0,stem.y);
    float stress=tip*crush;
    vec2 movement=height*deflect*.729*stress;
    return vec3(movement.x,-.641*height*stress,movement.y);
}
varying vec4 growth;
float strain(vec2 p){
    vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.1297));
    q+=dot(q,q.yzx+31.37);
    return fract((q.x+q.y)*q.z);
}
vec4 bend(inout vec3 p,vec3 root,float layer,vec2 biometry,vec2 st,float t,vec2 wind,float rainStrength){
    bool tree=biometry.x<0.;
    bool spray=layer==33.||layer==34.||layer==96.||layer==105.;
    bool ivy=layer==35.||layer==36.;
    bool runner=layer==123.;
    bool grass=layer>=37.&&layer<40.;
    bool field=ivy||grass||spray||runner;
    bool bush=(layer>=25.&&layer<=27.)||layer==93.||(layer>=109.&&layer<=111.);
    if(!field&&!bush&&!tree)return vec4(0.);
    float age=strain(root.xz);
    float h=biometry.y;
    float open=-biometry.x;
    vec3 stem=p-root;
    vec2 flow=wind*inversesqrt(max(.00001,dot(wind,wind)));
    vec2 across=vec2(-flow.y,flow.x);
    float x=dot(p.xz,flow);
    float z=dot(p.xz,across);
    float rootX=dot(root.xz,flow);
    float ambient=.346+.849*rainStrength;
    float gust=sin(.167*x+.037*z-t*1.31);
    float pulsing=.58+.19*gust+.23*sin(.329*x-.166*z-2.617*t+.63*gust);
    float wake=.41*sin(x*1.479+.562*z-7.47*t+1.69*gust)
              +.24*sin(.931*x-p.y*2.62-z*2.3-4.77*t);
    if(tree){
        // Bending moment rises from a clamped foot. Woody branches and
        // the centre of each tuft share both the lateral and vertical arc.
        float sway=.402+.312*sin(.179*rootX-t*1.313+.733*age)
                        +.144*sin(.317*rootX-t*2.744+.114*stem.y+age*2.681)+.258*gust;
        float moment=h*h*(1.706-.706*h);
        float slope=moment*.039*ambient*sway;
        vec2 lean=slope*(flow+across*.29*sin(t*1.92+.713*age));
        float reach=max(0.,stem.y);
        p.xz+=lean*reach;
        p.y-=dot(lean,stem.xz)+.5*dot(lean,lean)*reach;
        float branch=smoothstep(.118,.792,h+.072*length(stem.xz));
        float flex=ambient*branch*(.041+.071*open);
        p.xz+=flow*flex*(pulsing+.497*wake);
        p.y+=flex*.443*wake;
        if(spray){
            float flutter=sin(p.y*11.77+x*4.193-z*8.773-t*13.184);
            float amplitude=flex*length(st-.5)*.396;
            p.xz+=across*amplitude*flutter;
            p.y+=amplitude*(flutter+.43*gust);
        }
    }else{
        // Drape cutouts are attached at the lintel. The other plants
        // attach to the soil, including ferns growing in pots upstairs.
        float tip=ivy?st.y:1.-st.y;
        if(runner)tip=1.-fract(st.y*2.);
        if(bush)tip=clamp(stem.y*3.31,0.,1.);
        h=tip;
        open=.441+.559*tip;
        float freeEnd=tip*tip*(2.-tip);
        float reach=bush?min(.146,.262*max(0.,stem.y)):runner?.019:ivy?.189:grass?.139:.072;
        float pressure=freeEnd*reach*ambient;
        float arc=pressure*(pulsing+.714*wake);
        p.xz+=flow*arc+across*pressure*(wake*.243+.227*gust);
        p.y-=abs(arc)*(ivy?-.133:.185);
        vec3 local=root-passage[6].xyz;
        if((grass||bush)&&dot(local,local)<25.)p+=brush(root,stem,freeEnd);
    }
    return vec4(age,open,h,tree&&!spray?2.:1.);
}
#endif
