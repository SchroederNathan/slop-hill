varying vec2 filmUV;
uniform sampler2D reelImage;
uniform sampler2D steam;
uniform float inscription;
uniform float reelAge;
uniform float reelGlow;
uniform float reelFlutter;
void main(){
    vec2 p=filmUV;
    float frame=floor(reelAge*16.);
    vec2 jitter=vec2(hash(vec2(frame,6.183)),hash(vec2(frame,41.718)))-.5;
    vec2 q=p+.0021*jitter*reelFlutter;
    float value=texture(reelImage,q).r;
    // The passenger wrote outwards to the platform. Focus on the
    // water on the glass just above their two hands.
    if(inscription>0.){
        vec2 h=(vec2(.604,.938)-q)/vec2(.166,.341);
        h.x+=h.y*.061;
        vec2 loc=clamp(h,0.,1.);
        float visible=step(.0,min(h.x,h.y))*(1.-step(1.,max(h.x,h.y)));
        vec3 ink=texture(steam,vec2(.5+.5*loc.x,loc.y)).rgb;
        float spread=1.-smoothstep(.161,.546,length(h-vec2(.5,.407))-.147*ink.b);
        float touch=smoothstep(2.552,4.033,inscription)*spread;
        float age=clamp((inscription-8.882)*.297,0.,.907);
        float written=visible*(1.-smoothstep(age-.021,age,ink.r));
        float lift=visible*ink.g*step(1.3,inscription);
        float fade=1.-smoothstep(12.911,14.096,inscription);
        float moisture=touch*(.82+.18*ink.b);
        value=mix(value,.531+.297*ink.b,moisture*.496*fade);
        value*=1.-fade*(.621*written+.116*lift*smoothstep(9.221,12.326,inscription));
    }
    float wear=texture(grainMap,p*vec2(2.4,1.1)).g;
    float grain=hash(floor(vec2(851.,377.)*p)+frame*vec2(.295,.184))-.5;
    float lines=abs(q.x-(.174+.006*jitter.y+.0012*sin(6.28*p.y+frame*.23)));
    lines=min(lines,abs(q.x-(.829+sin(frame*.17)*.003+.002*jitter.x)));
    vec2 cell=p*vec2(151.,67.);
    float speck=fract(sin(dot(floor(cell),vec2(31.784,52.113))+frame)*3948.18);
    float dirt=step(.994,speck)*(1.-smoothstep(.051,.28,length(fract(cell)-.5)));
    float tear=1.-smoothstep(.0001,.0014,lines);
    value=pow(smoothstep(.006,1.,value),2.027);
    value+=.091*grain+.064*tear-.212*dirt;
    value*=.901+.192*wear;
    vec2 rim=abs(p*2.-1.);
    float fade=(1.-smoothstep(.972,1.,max(rim.x,rim.y)))*(1.-.189*dot(rim,rim));
    float edge=.24+.76*smoothstep(.0,.33,reelGlow);
    vec3 tint=vec3(.201,.206,.196);
    gl_FragColor=vec4(tint*(.021+max(0.,value)*fade)*edge,1.);
}
