varying vec3 location;
varying vec3 axis;
varying vec4 skin;
uniform sampler2D reelImage;
uniform vec3 reelLamp;
uniform vec3 reelCentre;
uniform vec2 reelSize;
uniform float reelGlow;

vec3 filmLight(vec3 p){
    float along=(p.x-reelLamp.x)/(reelCentre.x-reelLamp.x);
    if(reelGlow<.01||along<.0||along>1.)return vec3(0.);
    vec3 diff=p-mix(reelLamp,reelCentre,along);
    vec2 slide=vec2(-diff.z,diff.y)/(reelSize*(along+.008));
    if(max(abs(slide.x),abs(slide.y))>.5)return vec3(0.);
    return vec3(1.,.873,.729)*(.037+textureLod(reelImage,.5+slide,.0).r)*reelGlow*.137;
}
void main(){
    if(mirrorPass>2.5)discard;
    vec3 p=location;
    vec3 eye=normalize(cameraPosition-p);
    vec3 n=normalize(axis);
    if(dot(eye,n)<0.)n=-n;
    float edge=1.-abs(dot(eye,n));
    vec3 sun=-refract(-sunDir,vec3(0.,1.,0.),.75019);
    float shadow=sunTap(p+.034*sunDir);
    float part=skin.x;
    float shine=0.;
    vec3 pearl=vec3(.478,.521,.493);
    vec3 colour;
    if(part<.5){
        // The mirror-like flank is made of overlapping scales. Fade them
        // before the interleaved rows would become smaller than one pixel.
        vec2 m=skin.yz;
        vec3 mottled=texture(grainMap,m*vec2(1.768,.31)).rgb-.5;
        vec2 q=m*vec2(84.,10.6)+mottled.xz*.42;
        q.y+=.671*sin(7.47*m.x);
        float near=1.-smoothstep(.21,.821,max(fwidth(q.x),fwidth(q.y)));
        q.x+=.5*mod(floor(q.y),2.);
        vec2 cell=fract(q)-.5;
        float rim=smoothstep(.342,.504,length(cell-vec2(-.161,.0)));
        float back=smoothstep(.069,.716,skin.z+.117*mottled.g);
        float ripples=hash(floor(q))-.5;
        float fleck=near*(ripples*.379-.23*rim)*(1.-smoothstep(.18,.269,skin.y));
        vec3 blue=mix(vec3(.017,.049,.088),vec3(.041,.107,.079),skin.w);
        float iridescent=sin(9.47*dot(eye,n)+skin.w*6.14+skin.y*5.16+fleck*3.417);
        colour=pearl*mix(vec3(.642,.864,1.),vec3(1.,.93,.667),.5+.5*iridescent);
        colour=mix(colour,blue,back);
        float scute=.6+.4*sin(q.y*1.617+q.x*.329);
        colour*=1.+fleck+mottled.b*.37-.211*scute*back+.068*sin(53.13*skin.z+5.71*skin.y);
        float gills=skin.y-.317+min(.032,.035*(1.-skin.z*skin.z));
        colour*=1.-.417*(1.-smoothstep(.002,.011,abs(gills)));
        colour*=1.-.318*smoothstep(.315,.379,skin.y)*smoothstep(-.496,.473,skin.z);
        colour*=1.-.137*smoothstep(.76,.975,skin.z);
        float line=1.-smoothstep(.013,.057,abs(skin.z-.04+.076*skin.y));
        colour*=1.-.177*line;
        shine=(.051+.551*(1.-back))*(1.+fleck);
        n=normalize(n+near*vec3(.013*cell.y,.063*cell.y,.084*cell.x));
    }else if(part<2.5){
        float vein=smoothstep(.871,.996,cos(skin.y*64.823));
        colour=mix(vec3(.167,.211,.213),vec3(.328,.291,.173),skin.w);
        colour*=.468+vein*.71+.41*skin.z;
        shine=.11;
    }else{
        colour=part>5.5?vec3(.126,.176,.212):part>4.5?vec3(.012,.013,.018):
            part>3.5?vec3(.839,.683,.319):vec3(.143,.211,.219);
        shine=part>4.5?.37:.594;
    }
    vec4 bounce=probeLight(p,n);
    float open=bounce.a*bounce.a;
    vec3 sky=skyGain*(.083+open);
    vec3 light=sky*vec3(.143,.192,.193)+.551*bounce.rgb;
    vec3 glint=reflect(-eye,n);
    float soft=pow(max(0.,dot(sun,glint)),26.);
    light+=sunTint*shadow*(.124*max(.0,dot(sun,n))+.009);
    light+=filmLight(p)*1.49;
    float strip=pow(max(0.,glint.y),3.);
    vec3 c=colour*light+.081*edge*edge*sky*shine;
    c+=shine*(sky*strip*.407+sunTint*shadow*(.117*soft+1.647*soft*soft*soft));
    if(flashOn>.5){
        vec3 d=p-flashOrigin;
        vec3 dir=normalize(d);
        float cone=smoothstep(flashCone.x,flashCone.y,dot(dir,flashDir));
        vec3 brightness=flashColour*cone*torchShadow(p)*attenuation(max(.28,dot(d,d)),flashCone.z);
        float spec=pow(max(0.,dot(glint,-dir)),126.);
        c+=brightness*(colour*max(0.,dot(-dir,n))*.234+shine*spec);
    }
    gl_FragColor=vec4(c,1.);
}
