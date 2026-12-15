precision highp sampler2DArray;
uniform sampler2DArray diffuseMaps;
uniform sampler2DArray swatches;
uniform sampler2DArray nap;
uniform vec4 tension;
uniform vec3 variation;
uniform float mirrorPlane;
varying vec3 ws;
varying vec3 norm;
varying vec3 rest;
varying vec3 painted;
varying vec4 tissue;
varying mat3 warp;
#ifdef MOTION
varying vec3 priorClip;
uniform vec2 pixel;
// Pack a pair of 119-step signed speeds in the finite negative half
// floats between -2^-14 and -1. Zero rejects history. Positive is scenery.
float motionCode(){
    if(priorClip.z<.05)return 0.;
    vec2 delta=(.5+.5*priorClip.xy/priorClip.z)/pixel-gl_FragCoord.xy;
    if(any(greaterThan(abs(delta),vec2(32.))))return 0.;
    uvec2 ij=uvec2(59.5+sign(delta)*sqrt(abs(delta)/32.)*59.);
    return unpackHalf2x16(0x8400u+ij.y*119u+ij.x).x;
}
#endif
#ifdef OPERATOR
varying vec3 casePoint;
varying vec3 caseEye;
vec3 dialInk(vec2 at){return texture(swatches,vec3(at,6.)).rgb;}
// Red is the dial lettering, green holds fine scratches, blue is the
// height of water on the crystal. Project the view ray to the glass
// separately from the enamel so scratches pass in front of the hands.
vec3 crystal(vec3 c,int mat,float air,vec3 n,vec3 v){
    vec3 p=casePoint;
    float r=length(p.xy);
    if(p.z< -8.||p.z>8.||r>31.||mat<7||mat==8||mat==9||mat==15)return c;
    float rim=(1.-smoothstep(22.4,30.7,r))*smoothstep(-7.,.3,p.z);
    float under=1.-smoothstep(16.9,17.78,r);
    vec3 look=normalize(caseEye-p);
    vec2 face=vec2(.5)+p.xy*vec2(1.,-1.)/48.;
    vec2 cover=face+(6.23-p.z)*look.xy*vec2(1.,-1.)/(48.*max(.32,look.z));
    vec3 mark=dialInk(face);
    vec3 coat=dialInk(cover);
    vec2 dx=vec2(1./1024.,0.);
    vec2 slope=vec2(dialInk(cover+dx).b-dialInk(cover-dx).b,
        dialInk(cover-dx.yx).b-dialInk(cover+dx.yx).b);
    float edge=1.-under;
    float dew=saturate(rain*2.66)*rim;
    vec3 spec=normalize(vec3(p.xy*.014-slope*dew*1.83,1.));
    vec3 ray=reflect(-look,spec);
    float window=ray.y-.41*ray.x;
    float glint=exp(-8.4*abs(window-.364))+.34*exp(-58.*abs(window-.212));
    float grain=texture(grainMap,p.xy*.114).r;
    float wear=clamp(.69+.61*grain,0.,1.14);
    if(mat==10){
        // White enamel minute track over a fine concentric cut.
        c+=vec3(.0032,.0051,.0042)*mix(1.,.54,smoothstep(12.5,17.2,r))*wear;
        c+=vec3(.086,.073,.047)*mark.r*wear;
    }else if(mat==14){
        c*=.483+.46*grain;
    }else if(mat==7){
        vec3 gold=vec3(1.,.737,.428);
        vec3 k=reflect(-v,n);
        float key=exp(-12.*abs(k.y+.31*k.x-.38))+.234*exp(-3.52*abs(k.x-.73));
        c+=gold*(.010+.083*key+.061*mark.r*edge)*wear*rim;
        c+=vec3(.83,.91,1.)*.098*rim*pow(max(0.,dot(k,normalize(vec3(-.73,.77,.19)))),17.);
    }
    float scratch=mix(coat.g,mark.g,edge)*rim;
    float shield=under*air*smoothstep(2.8,3.61,p.z);
    c*=1.-.55*dew*coat.b;
    c+=vec3(.719,.885,.92)*shield*(.0013+.037*glint+.096*pow5(1.-saturate(ray.z)));
    c+=vec3(.953,.846,.67)*scratch*(.036+.082*glint);
    c+=vec3(.673,.808,.879)*dew*coat.b*(.029+.262*glint);
    return c;
}
#endif
vec4 irradiance(vec3 p,vec3 ng,vec3 n){
    return probeLight(p,ng,n);
}
vec3 soft;
float plush;
vec3 diffuseWrap(vec3 base,vec3 n,vec3 v,vec3 l){
    float facing=dot(n,l);
    float span=saturate((facing+.374)*.728);
    float edge=pow5(1.-saturate(dot(n,v)));
    float light=pow(saturate(dot(-v,l+n*.27)),3.)*1.27;
    // A small forward lobe at the rim of the gill and through fingertips.
    vec3 scatter=soft*(.071*span+.122*light+.28*light*edge);
    float grazing=pow(1.-saturate(dot(v,normalize(v+l))),2.);
    vec3 satin=mix(vec3(.036),sqrt(base),.761)*plush*span;
    return scatter+satin*(.044*grazing+.039*edge);
}
// direct lighting

// Stay in the reference pose for all three projections. Apply the
// derivative in the deformed tangent frame after blending the projections.
void sampleCover(float layer,vec3 coords,vec3 normal,out vec3 pigment,out vec3 offset,out float rough){
    vec3 a=normal*normal;
    a=a*a*a;
    a/=max(.00001,dot(a,vec3(1.)));
    vec3 x=texture(swatches,vec3(coords.zy,layer)).rgb;
    vec3 y=texture(swatches,vec3(coords.xz,layer)).rgb;
    vec3 z=texture(swatches,vec3(coords.xy,layer)).rgb;
    pigment=x*a.x+y*a.y+z*a.z;
    vec3 i=texture(nap,vec3(coords.zy,layer)).rgb;
    vec3 j=texture(nap,vec3(coords.xz,layer)).rgb;
    vec3 k=texture(nap,vec3(coords.xy,layer)).rgb;
    rough=dot(a,vec3(i.z,j.z,k.z));
    offset=vec3(0.,i.yx-.5)*a.x+vec3(j.x-.5,0.,j.y-.5)*a.y+vec3(k.xy-.5,0.)*a.z;
    offset-=normal*dot(normal,offset);
}
void main(){
    if(mirrorPass>.5){
        if(mirrorPass>2.5){if(ws.y<mirrorPlane-.21)discard;}
        else if(mirrorPass>1.5?ws.y>mirrorPlane-.016:ws.y<mirrorPlane+.016)discard;
    }
    int mat=int(tissue.r*255.+.5);
    #ifdef OPERATOR
    if(mat==15&&mirrorPass<.5)discard;
    #endif
    bool skin=mat<=1;
    bool cloth=mat==3||mat==4||mat==8||mat==13||mat==15;
    bool iron=mat==7;
    bool hide=mat==5||mat==6;
    bool lens=mat==11;
    bool hair=mat==9;
    bool plate=mat==12;
    float layer=skin?0.:cloth?((mat==3||mat==8)?1.:2.):hide?3.:iron?4.:5.;
    vec3 v=normalize(cameraPosition-ws);
    vec3 raw=normalize(norm);
    vec3 ng=normalize(warp*raw);
    if(dot(ng,v)<0.)ng=-ng;
    vec3 tone,bump;
    float rough;
    float repeatRate=skin?2.61:iron?3.91:plate?2.02:hide?3.19:2.84;
    vec3 coords=rest*repeatRate+vec3(variation.z,variation.x,variation.y);
    sampleCover(layer,coords,raw,tone,bump,rough);
    // Break the tiling at coat scale. Running stains follow gravity in
    // the bind pose, even after a sleeve is raised above the shoulder.
    vec2 lay=vec2(rest.x+rest.z*.613,rest.y-.277*rest.z);
    vec3 salt=texture(grainMap,lay*1.38+variation.zy).rgb;
    vec3 scab=texture(grainMap,lay*8.19+salt.bg*.107).rgb;
    vec3 run=texture(grainMap,lay*vec2(6.751,1.576)+salt.rg*.0926).rgb;
    float edge=saturate((tissue.g-.113)*1.18);
    float rot=smoothstep(.553,.779,.472*salt.x+.212*run.y+.316*scab.b);
    float saltCrust=smoothstep(.51,.721,.38*salt.b+.27*scab.r+.35*run.b);
    float freckle=tone.r-.5;
    float burnish=clamp(tone.b,0.,1.);
    float wet=.214+rain*.764;
    float speckle=(salt.r-.5)*.942+(scab.g-.5)*.513;
    float stain=clamp(.146+.621*rot+.381*(1.-tissue.g),0.,.784);
    float occ=clamp(.088+.94*tissue.g,.08,1.);
    vec3 base=painted;
    float metal=0.;
    soft=vec3(0.);
    plush=0.;
    float bumpPower=1.17;
    float glisten=.04;
    if(skin){
        float vein=saturate(tone.b*1.383-.08);
        float swell=saturate((tone.g-.26)*1.92-.33*vein+.171*rot);
        base*=vec3(1.,1.-.357*swell,1.-.352*swell);
        base*=mix(vec3(1.),vec3(.54,.551,.786),vein);
        base*=vec3(.87,.914,.94)*clamp(1.04+1.261*freckle+speckle,.34,1.63);
        base=mix(base,vec3(.053,.017,.011),rot*.52);
        base*=1.-.363*stain;
        float gum=float(mat==1);
        rough=clamp(rough*.614+.13+.147*salt.g-wet*.09-.13*gum,.137,.57);
        // The inner folds hold water on the ridges. Keep the cavity
        // in shadow even when the jaw opens at night.
        float damp=gum*saturate(.36+.74*edge+.51*(tone.g-.5));
        rough=clamp(rough+gum*(.11-.17*damp+.071*scab.r),.158,.61);
        bumpPower=mix(.974,1.12-.29*damp,gum);
        soft=sqrt(base)*vec3(.894,.288,.167)*(.262+.827*tissue.b);
        glisten=.022+.018*damp;
    }else if(cloth){
        plush=mat==8?.184:.927;
        base*=variation;
        base*=clamp(1.169+freckle*1.764+speckle,.314,1.88);
        base*=mix(vec3(.913,.988,1.046),vec3(.314,.148,.09),rot*.829);
        base=mix(base,vec3(.169,.127,.082),saltCrust*(.11+.197*burnish));
        base*=1.-.481*tissue.a;
        rough=clamp(rough-.13*wet-.21*tissue.a+.086*speckle,.38,.893);
        bumpPower=1.426;
        glisten=.022;
    }else if(hide){
        base*=clamp(1.+freckle*2.076+speckle,.331,1.817);
        base=mix(base,vec3(.138,.088,.042),saturate(burnish*rot*.83+saltCrust*.181));
        rough=clamp(rough+.086*speckle-.126*wet+.131*(1.-edge),.24,.86);
        bumpPower=1.54;
    }else if(iron){
        float oxide=smoothstep(.323,.741,tone.g+.317*speckle+.184*rot);
        base*=.961+freckle*1.37;
        base=mix(base,vec3(.036,.071,.061),.751*oxide);
        metal=.919-.682*oxide;
        rough=clamp(rough+.073*speckle,.213,.862);
        bumpPower=1.193;
    }else if(lens||hair||mat==10){
        rough=lens?.111:hair?.187:.61;
        bumpPower=lens?.184:.681;
        glisten=lens?.086:.024;
        base*=.986+speckle;
    }else{
        base*=clamp(1.+freckle*1.668+speckle*.631,.29,1.86);
        base*=mix(vec3(.976,1.,1.052),vec3(.26,.153,.086),clamp(rot*.683+.551*burnish+.166*stain,0.,.87));
        rough=clamp(rough+.186*rot+.113*salt.g-.08*wet,.218,.691);
        soft=sqrt(base)*tissue.b*vec3(.273,.18,.113);
        bumpPower=plate?1.161:.74;
    }
    float grit=saturate(.451+speckle+.064*scab.r);
    vec3 n=normalize(ng+(warp*bump)*bumpPower);
    // Keep the specular lobe stable below a single pixel.
    vec3 dx=dFdx(n),dy=dFdy(n);
    float filterWidth=min(.112,.183*(dot(dx,dx)+dot(dy,dy)));
    rough=min(.96,sqrt(rough*rough+filterWidth));
    vec3 f0=mix(vec3(glisten),base,metal);
    vec3 body=base*(1.-.83*metal);
    vec3 c=litSurface(body,f0,rough,ng,n,v,ws,vec3(1.));
    vec4 env=probeLight(ws,ng,reflect(-v,n));
    float grazing=pow5(1.-saturate(dot(n,v)));
    vec3 R=reflect(-v,n);
    vec3 sky=min(skyLight(R),vec3(.83))*(.038+.297*env.a*env.a);
    vec3 image=sky+min(env.rgb,vec3(.28))*.72+vec3(.0013,.0017,.0021);
    c+=image*mix(f0,vec3(.73),grazing)*(1.-rough*.76);
    c+=plush*image*pow(1.-saturate(dot(ng,v)),2.1)*.147;
    c*=occ*(.917+.116*grit);
    c+=vec3(.0021,.0031,.0037)*sqrt(base)*(.5+.5*edge);
    if(iron&&tissue.a>.5){
        // Fire shows through worn patches in the scale as the bell rings.
        // Between swings, leave the clapper in the shadow of the bronze.
        float scale=smoothstep(.21,.754,tone.g+speckle*.372+rot*.179);
        float exposed=mix(.122,1.,1.-scale)*(.37+.63*grit);
        float warmth=saturate(.42-.52*n.y+.21*n.x)*exposed;
        c+=vec3(.613,.224,.071)*(.014*warmth+.004*grazing);
        c+=vec3(1.,.197,.043)*tension.y*(.093+2.11*exposed);
    }
    #ifdef OPERATOR
    // Very close to the eyes the jacket sees the whole envelope
    // of light carried back from the fog, including behind the camera.
    vec3 wrap=normalize(vec3(.683,.815,-.294)-v*.188);
    float scatter=.027+.103*saturate(.43+.57*dot(n,wrap));
    float sheen=.023+.182*pow(saturate(dot(n,normalize(wrap+v))),13.);
    float nightAir=.523+.477*env.a;
    vec3 diffuse=base*vec3(.819,.942,1.03)*scatter;
    vec3 softbox=mix(vec3(.068),base*.429,metal)*sheen*(1.-rough*.52);
    c+=nightAir*occ*(diffuse+softbox+.27*grazing*sqrt(base)*scatter);
    if(mat==14)c+=vec3(.212,.338,.217);
    c=crystal(c,mat,nightAir,n,v);
    #endif
    if(mat==1)c*=1.+vec3(.45,-.11,-.09)*(.63*tension.x+.37*tension.z);
    c=mix(c,c*vec3(1.64,.651,.496),tension.z*.484);
    float code=0.;
    #ifdef MOTION
    if(mirrorPass<.5)code=motionCode();
    #endif
    gl_FragColor=vec4(max(c,vec3(.0)),mirrorPass>.5?1.:code);
}
