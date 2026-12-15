varying float flicker;
varying vec2 local;
#ifdef SPILL
void main(){
    float r=length(local);
    float l=1.-smoothstep(.43,1.,r);
    // The channels carry the lamp, a near-field falloff and the tiny
    // concentric ripples travelling out from this boat, respectively.
    vec2 d=local*1.17;
    float wave=.5+.5*cos(81.*r-5.6*time);
    gl_FragColor=vec4(l*vec3(flicker/(1.+67.*dot(d,d)),exp(-9.*r*r),wave*wave*exp(-4.*r*r)),1.);
}
#elif defined(GLOW)
void main(){
    float r=length(local);
    float scatter=exp(-6.6*r)+.076*exp(-3.9*r*r);
    float flame=7.3*exp(-472.*r*r);
    float veil=.154+.139*night;
    vec3 col=vec3(1.,.32,.052)*(flame+scatter*veil);
    gl_FragColor=vec4(col*flicker,1.);
}
#else
uniform sampler2D signatures;
uniform float hasInk;
uniform vec3 wick;
varying float paper;
varying vec3 nWorld;
varying vec3 pWorld;
varying vec3 printed;
varying vec3 model;
void main(){
    if(paper>5.5){
        float hot=smoothstep(.088,.112,model.y);
        float gold=smoothstep(.111,.157,model.y);
        vec3 colour=mix(vec3(.57,.39,1.28),mix(vec3(12.,7.2,1.6),vec3(6.3,1.4,.056),gold),hot);
        gl_FragColor=vec4(colour*flicker,1.);
        return;
    }
    vec3 v=normalize(cameraPosition-pWorld);
    vec3 n=normalize(nWorld);
    if(dot(v,n)<0.)n=-n;
    float lit=sunTap(pWorld+sunDir*.023);
    vec3 lighting=skyGain*(.123+.067*n.y);
    lighting+=sunTint*(.061+.413*abs(dot(n,sunDir)))*lit;
    vec3 base=mix(vec3(.751,.586,.336),vec3(.741,.719,.601),printed.z);
    if(printed.z<.184)base=vec3(.663,.231,.086);
    if(printed.z>.913)base=vec3(.284,.502,.412);
    vec2 grain=texture(grainMap,19.832*model.xy+model.z*3.72).rg;
    float dist=distance(model,wick);
    vec3 wickLight=vec3(1.,.359,.064)*flicker/(.027+82.*dist*dist);
    if(paper<2.5){
        vec2 at=clamp(local,.013,.987);
        vec3 ink=texture(signatures,(printed.xy+at)/20.).rgb;
        if(paper>.5&&paper<1.5){
            float inside=1.-smoothstep(.447,.493,max(abs(local.x-.5),abs(local.y-.5)));
            base*=mix(vec3(1.),ink*ink,inside*hasInk);
        }
        float wet=smoothstep(.006,.041,model.y+.017*grain.x);
        base*=mix(.314,.963,wet)*(.826+.344*grain.y);
        if(paper>1.5)base*=.751;
        lighting+=wickLight*(.531+.449*abs(dot(n,v)));
    }else if(paper<3.5){
        base=vec3(.228,.207,.162);
        lighting+=wickLight*(.19+3.4*pow5(1.-abs(dot(n,v))));
    }else if(paper<4.5){
        base=vec3(.741,.713,.581);
        lighting+=wickLight*.68;
    }else base=vec3(.017);
    gl_FragColor=vec4(base*lighting,1.);
}
#endif
