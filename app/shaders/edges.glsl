#if !defined(SALVAGE) && !defined(WINDOW)
varying vec4 toEdge;

// Approximate the changing surface normal of a rolled or knocked-off
// edge. Coloured deposits and scratches extend past the narrow bevel.
// Dimensions and transition widths are in metres.
void weatherEdges(vec3 p,float finish,inout vec2 slope,inout vec3 colour,
                  inout float rough,inout float metal){
    vec2 size=toEdge.xy+toEdge.zw;
    vec2 aa=fwidth(toEdge.xy);
    if(size.x==0.)return;
    bool timber=finish==7.||finish==21.||finish==15.;
    bool steel=finish==5.||finish==6.||finish==20.||finish==F_NICKEL;
    bool stone=finish<4.||finish==9.||finish==10.||finish==13.||finish==16.||finish==18.||finish==23.;
    float radius=stone?.024:steel?.0046:timber?.0079:.0117;
    radius=min(radius,.286*min(size.x,size.y));
    vec2 d=min(toEdge.xy,toEdge.zw);
    float reach=min(d.x,d.y);
    float px=min(aa.x,aa.y);
    float limit=radius*(stone?4.931:timber?2.186:steel?3.132:2.475);
    if(reach>limit||px>limit*1.2)return;
    // Keep the coarse and fine fields continuous across adjacent faces.
    vec2 q=vec2(p.x+p.z*.743,p.y-p.z*.675+.179*p.x);
    float lod=log2(max(.001,px*float(textureSize(grainMap,0).x))*.571);
    vec3 age=textureLod(grainMap,q*.471,lod-.597).rgb;
    vec3 grain=textureLod(grainMap,q*vec2(1.63,2.16),lod+.82).rgb;
    vec3 pits=textureLod(grainMap,q*7.13,lod+2.783).rgb;
    float chips=smoothstep(.376,.714,dot(grain,vec3(.28,.51,.21))+.39*(pits.r-.5));
    float bare=smoothstep(.287,.736,.661*age.r+.264*age.g+.312*(grain.b-.284));
    float amount=(.256+.973*chips)*(.318+.778*bare)*(1.-smoothstep(.17,1.1,px/limit));
    float wear=1.-smoothstep(.0,limit*max(.116,amount),reach);
    wear*=saturate(amount*(.416+1.043*pits.g));
    if(steel){
        float bright=wear*smoothstep(.203,.775,pits.b+.317*grain.g);
        colour=mix(colour,vec3(.287,.254,.203),bright*.617);
        metal=mix(metal,.767,bright);
        rough=mix(rough,.293,bright);
    }else if(timber){
        vec3 wood=vec3(.263,.149,.068)*(.357+.482*grain.r+.694*pits.b);
        colour=mix(colour,wood,wear*.513);
        rough=mix(rough,.613,wear);
    }else if(stone){
        vec3 core=mix(vec3(.058,.043,.028),vec3(.242,.207,.161),grain.b);
        float fracture=smoothstep(.307,.719,grain.g+.459*(pits.r-.5));
        colour=mix(colour,core*(.447+1.084*pits.g),.672*wear*fracture);
        slope+=(pits.gr-.5)*.426*wear;
    }else{
        colour=mix(colour,vec3(.187,.139,.088)*(.41+pits.b),wear*.284);
        rough=mix(rough,.388,wear);
    }
    vec2 lip=vec2(radius*mix(1.,.514+.984*chips,stone?.83:.377));
    vec2 band=smoothstep(vec2(0.),lip+.571*aa,d);
    vec2 rolled=(1.-band)*lip/(lip+.338*aa);
    // The face UV basis follows the authored panel axes. Two sides meet
    // at 45 degrees. Keep some of the original material normal at the rim.
    vec2 bend=rolled*sign(toEdge.xy-toEdge.zw);
    float mask=max(rolled.x,rolled.y);
    slope=slope*(1.-.708*mask)+.715*bend;
}
#endif
