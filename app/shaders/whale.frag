varying vec3 ws;
varying vec3 sn;
varying vec3 hide;
varying vec4 marks;
uniform float calf;
uniform float meanWater;

vec3 pigment(vec3 q,vec3 small,vec3 grain,float fleck){
    vec3 ink=mix(vec3(.027,.035,.041),vec3(.059,.067,.073),calf);
    float part=marks.x;
    vec3 pale=vec3(.647,.619,.547);
    float grey=small.g*.48+fleck*.52;
    float mottle=grain.g*.38+small.b*.27+fleck*.35;
    ink*=.61+.513*grey+.331*grain.r;
    vec3 coat=ink;
    if(part<.5){
        // Ragged white belly fields, the jaw crease and parallel ridges
        // folded underneath the chin. They taper out behind the flippers.
        float paleSkin=smoothstep(.629,.761,-marks.z+.72*(mottle-.5));
        paleSkin*=smoothstep(-5.31,-2.071,q.x);
        coat=mix(ink,pale*(.564+.452*mottle),paleSkin);
        float chin=smoothstep(1.79,2.23,marks.w)*smoothstep(-2.2,.36,q.x)*(1.-smoothstep(4.426,5.066,q.x));
        float grooves=(PI-marks.w)*52.21+.926*q.x;
        coat*=1.-chin*(.071+.239*pow(1.-abs(cos(grooves)),3.)+.118*sin(grooves));
        float line=1.624+.063*sin((q.x-1.9)*1.271)-.062*smoothstep(3.712,4.825,q.x);
        float smile=(1.-smoothstep(.008,.046,abs(marks.w-line)))*smoothstep(1.519,1.764,q.x);
        coat*=1.-.772*smile;
        // Pale rake scars cross the otherwise smooth back.
        vec2 pos=q.xy+vec2(.73+q.z*.281,-.936);
        float area=length(pos*vec2(.63,1.37));
        float trail=pos.x*.596+pos.y+.078*sin(pos.x*3.14)+.063*small.r;
        float thin=abs(fract(trail*13.41)-.5);
        float scratches=(1.-smoothstep(.013,.11,thin))*(1.-smoothstep(.284,.637,area));
        coat+=vec3(.239,.199,.146)*scratches*smoothstep(.39,.677,grain.b);
    }
    if(part>.5&&part<1.5)coat=vec3(.011,.008,.008)+marks.w*vec3(.016,.008,.005);
    if(part>1.5&&part<2.5)coat=vec3(.449,.387,.291)*marks.z*(.213+.579*marks.w);
    if(part>2.5&&part<3.5)coat=vec3(.011,.009,.008)*(1.-.74*marks.w);
    if(part>3.5&&part<4.5){
        // Number 17-D. The asymmetric white comma and two small scars on
        // the right lobe distinguish the returning adult from her calf.
        float z=abs(q.z);
        float field=smoothstep(1.274,1.535,z+1.568*(mottle-.5)+.413*(q.x+7.73));
        float cuff=1.-smoothstep(1.95,2.864,z);
        float wave=sin((q.x+.652*z)*6.173)*.279;
        float marksWhite=smoothstep(.379,.731,field*cuff+.422*mottle+wave);
        float ventral=1.-smoothstep(-.341,.24,marks.z);
        coat=mix(ink,pale,ventral*marksWhite*(.419+.36*calf));
        vec2 v=q.xz-vec2(-7.884,1.192);
        v.x+=v.y*.314+.061*(small.r-.5);
        float circle=length(v*vec2(1.39,.983));
        float comma=1.-smoothstep(.244,.263,circle);
        vec2 dir=vec2(.58,-.816);
        float stepOn=clamp(dot(v,dir),0.,.632);
        float tail=length(v-stepOn*dir-vec2(-.602*stepOn*stepOn,.071*stepOn));
        float width=.194-.296*stepOn;
        comma=max(comma,1.-smoothstep(width,width+.027,tail));
        coat=mix(coat,pale*(.836+.302*grain.r),comma*(1.-calf)*(.24+.76*ventral));
        float edge=1.-smoothstep(.038,.336,abs(marks.z));
        coat+=edge*vec3(.092,.096,.089)*smoothstep(.273,.71,small.r);
    }
    if(part>4.5&&part<5.5){
        float whiten=smoothstep(.42,.742,.316+marks.w*.632+.671*(.5-mottle)-.164*marks.z);
        coat=mix(ink,pale,whiten);
    }
    if(part>6.5)coat*=.651+marks.w+.653*small.b;
    // Fine salt crust and lichen at the scars catch the raking light.
    float lichen=smoothstep(.741,.874,.311*fleck+.422*grain.b+.267*small.g);
    float pits=smoothstep(.763,.854,grain.r);
    return mix(coat,vec3(.717,.671,.54),saturate(lichen+.329*pits)*(.951-calf*.509));
}

void main(){
    vec3 v=normalize(cameraPosition-ws);
    vec3 ng=normalize(sn);
    if(dot(v,ng)<0.)ng=-ng;
    vec2 uv=vec2(hide.x+hide.y*.53,hide.z+hide.y*.947);
    float fleck=texture(grainMap,uv*.216).b;
    vec3 small=texture(grainMap,uv*.913+fleck*.121).rgb;
    vec3 grain=texture(grainMap,uv*4.61+small.bg*.071).rgb;
    vec3 base=pigment(hide,small,grain,fleck);
    float wave=clamp((ws.y-meanWater)*.47+.5,0.,1.);
    float angle=dot(ng,v);
    float lit=directShadow(ws,ng);
    vec3 n=normalize(ng+(grain-.5)*.141+(small-.5)*.123);
    float x=max(0.,dot(n,sunDir));
    vec3 direct=sunTint*lit;
    vec3 environment=mix(vec3(.047,.059,.056),vec3(.294,.344,.386),.5+.5*n.y)*skyGain;
    vec3 c=base*(environment+direct*x*.318+lightning*.194);
    if(flashOn>.5){
        vec3 offset=ws-flashOrigin;
        vec3 d=normalize(offset);
        float cone=smoothstep(flashCone.x,flashCone.y,dot(flashDir,d));
        c+=base*flashColour*cone*torchShadow(ws)*max(0.,dot(n,-d))*attenuation(max(.41,dot(offset,offset)),flashCone.z)*.318;
    }
    #ifdef SOUNDER
      // Top surface linear radiance and signed height for refraction.
      gl_FragColor=vec4(sqrt(max(c,vec3(0.))*3.21),clamp((ws.y-meanWater+5.)*.1,.004,1.));
    #else
      if(mirrorPass>.5&&ws.y<meanWater-.093)discard;
      vec3 d=reflect(-v,n);
      float gloss=.022+.531*pow5(1.-saturate(dot(n,v)));
      vec3 glint=min(skyLight(vec3(d.x,max(.001,d.y),d.z)),vec3(1.539));
      glint=mix(vec3(.018,.034,.038)*skyGain,glint,smoothstep(-.129,.497,d.y));
      c+=glint*gloss;
      vec3 h=normalize(v+sunDir);
      float alignment=saturate(dot(n,h));
      c+=direct*(.113*pow(alignment,82.)+1.73*pow(alignment,617.));
      // Longitudinal rivulets and broken highlights run down the skin.
      vec2 run=vec2((ws.x+.337*ws.z)*3.73,ws.y*.51+time*1.372);
      vec3 rills=texture(grainMap,run+small.rg*.263).rgb;
      float rivulet=smoothstep(.631,.786,rills.r*.686+grain.g*.314);
      c+=glint*(.091+.271*(1.-angle))*rivulet*wave;
      c*=.717+.283*wave;
      float aerial=1.-exp(-.0019*length(cameraPosition-ws));
      c=mix(c,vec3(.108,.154,.172)*skyGain,aerial);
      gl_FragColor=vec4(c,1.);
    #endif
}
