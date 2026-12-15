#ifdef SALVAGE
// growth = individual maturity, fractional view of the sky through the
// crown, height on the stem, 0 for props / 1 for foliage / 2 for wood.
bool foliage(){
    return growth.w>.5&&growth.w<1.5;
}
void pigments(inout vec3 base,inout float rough,float layer,vec3 tint,vec3 texel,vec3 wear,float grain){
    float age=growth.x;
    float exposed=growth.y;
    float dry=smoothstep(.618,1.,age+.343*(wear.r-.5)+.259*(grain-.5)+.117*(exposed-.5));
    // Conifers keep green needles year round. Flowers keep the colour of
    // the scan. Only the more exposed deciduous crowns turn ochre.
    float shedding=(layer==33.||layer==34.)?dry:0.;
    vec3 colour=pow(texel*mix(vec3(1.),tint,.55),vec3(2.2));
    float luma=dot(colour,vec3(.224,.71,.066));
    vec3 green=mix(vec3(.631,.841,1.191),vec3(1.031,.984,1.049),smoothstep(.04,.654,age));
    if(layer==96.||layer==105.)green=vec3(.649,1.13,.866);
    vec3 autumn=mix(vec3(1.751,.839,.318),vec3(2.095,.481,.192),smoothstep(.757,.982,age));
    vec3 colouration=mix(colour*green,luma*autumn,shedding);
    float moisture=.93+.07*exposed-rain*.114;
    base=colouration*moisture*(.874+.175*wear.b+.169*grain);
    if(layer==123.){
        // Tough, waxy tissue. Shaded nodes lose much of the light that
        // would come up through a free-hanging leaf in the canopy.
        base=mix(base,vec3(luma),.236)*vec3(.546,.482,.413);
    }
    rough=clamp(rough-.133*rain+.043*(1.-exposed),.363,.736);
}

// Thin leaves scatter incident skylight onto both faces. Strong forward
// scattering is confined to a cone around a visible light source.
vec3 canopyLight(vec3 base,vec3 f0,float rough,vec3 ng,vec3 n,vec3 v,vec3 p,vec3 incident){
    float sky=growth.y;
    float upper=smoothstep(.01,.52,growth.z);
    vec3 scatter=vec3(.061,.079,.066)*(.47+.53*sky)*skyGain;
    vec3 ambient=incident*(.532+.413*sky)+scatter;
    vec3 c=(base+f0*.097)*ambient*(.678+.322*upper);
    float vis=sunTap(p+sunDir*.057);
    if(vis>.003){
        float facing=dot(n,sunDir);
        float through=saturate(-facing);
        float phase=saturate(dot(-v,sunDir));
        float forward=phase*phase;
        float thin=.397+.603*upper;
        float transmission=(.122+.477*through+.146*forward+.687*forward*forward)*thin;
        vec3 filtered=base*vec3(1.243,1.139,.614)*transmission;
        vec3 front=brdf(base,f0,n,v,sunDir,rough);
        vec3 direct=front*.697+base*.159+filtered;
        c+=sunTint*vis*direct*mariners(p,rockMaps);
    }
    return c;
}
#endif

#ifdef SALVAGE
// Blend the old scan at the scale of the whole tree with centimetre
// fissures. Use unbent coordinates so the grain follows each moving limb.
void weatherBark(inout vec3 base,inout vec3 n,inout float rough,vec3 ng,vec3 v,
                 float layer,vec3 wear,float grain,float dist){
    float contact=1.-smoothstep(3.54,18.,dist);
    if(contact<=0.)return;
    float live=step(1.5,growth.w);
    float tall=float(layer==31.||layer==103.||layer==94.);
    float scale=mix(1.374,.816,tall);
    vec3 p=restPosition*scale;
    p.y*=-.809;
    p+=vec3(4.671,2.736,.83)*growth.x;
    vec2 band=vec2(p.x+p.z*.75,p.y);
    vec3 drift=textureLod(grainMap,band*vec2(.078,.037),1.8).rgb-.5;
    p+=vec3(.163,.243,.182)*drift;
    vec3 rate=abs(ng);
    rate=rate*rate*rate*rate;
    rate/=max(.0001,rate.x+rate.y+rate.z);
    float lod=max(0.,log2(.551*dist*scale));
    vec3 a=vec3(p.zy,31.);
    vec3 b=vec3(p.xy,31.);
    vec3 c=vec3(p.xz,31.);
    vec4 x=textureLod(rockNormals,a,lod);
    vec4 z=textureLod(rockNormals,b,lod);
    vec4 y=textureLod(rockNormals,c,lod);
    vec2 gx=x.xy*2.-1.,gz=z.xy*2.-1.,gy=y.xy*2.-1.;
    vec3 bump=rate.x*vec3(0.,-gx.y,gx.x)+rate.z*vec3(gz.x,-gz.y,0.)+rate.y*vec3(gy.x,0.,gy.y);
    float furrow=(dot(rate,vec3(x.a,y.a,z.a))-.247)*1.328;
    vec3 shift=v*.0093*clamp((furrow-.34)/max(.216,dot(ng,v)),-1.2,1.3);
    shift.y=-shift.y;
    a.xy+=shift.zy;
    b.xy+=shift.xy;
    c.xy+=shift.xz;
    vec3 tile=textureLod(rockMaps,a,lod+.651).rgb*rate.x
            +textureLod(rockMaps,b,lod+.651).rgb*rate.z
            +textureLod(rockMaps,c,lod+.651).rgb*rate.y;
    // The ash-grey patches of exposed cambium interrupt the regular
    // furrows on long branches and near annual knots.
    vec3 pale=textureLod(rockMaps,vec3(band*.731,12.),lod+.46).rgb;
    float weather=smoothstep(.522,.762,.431+.49*drift.y+.494*drift.z+.163*grain);
    vec3 timber=mix(tile*tile*vec3(.846,.856,.988),pale*pale*vec3(.364,.406,.484),weather*.733);
    float pores=smoothstep(.02,.322,furrow);
    float lichen=smoothstep(.541,.791,wear.g*.49+grain*.163+.177*ng.y+.331*wear.b+
               .164*(1.-growth.y)*live+.371*max(0.,tile.g-tile.r)-.1);
    vec3 moss=textureLod(rockMaps,vec3((p.xy+p.zy)*1.063,13.),lod).rgb;
    timber=mix(timber,moss*moss*vec3(.729,.93,.764),lichen*.83);
    float strength=(.712+.248*tall)*contact;
    float wet=.871*rain+.129*(1.-growth.z);
    base=mix(base,timber*(.361+.779*pores)*(.77+1.41*base)*(1.-.216*wet),strength);
    rough=mix(rough,.816-.391*wet+.083*lichen,strength);
    vec3 slope=bump-ng*dot(bump,ng);
    n=normalize(mix(n,ng,.57*strength)+slope*(.736+.238*grain)*strength*(1.-.53*weather));
}
#endif
