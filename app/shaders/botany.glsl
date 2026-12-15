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
