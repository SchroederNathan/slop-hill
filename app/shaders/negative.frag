varying vec2 filmUV;
uniform sampler2D reelImage;
uniform float reelAge;
uniform float reelGlow;
void main(){
    vec2 p=filmUV;
    float frame=floor(reelAge*16.);
    vec2 jitter=vec2(hash(vec2(frame,6.183)),hash(vec2(frame,41.718)))-.5;
    vec2 q=p+.0026*jitter;
    float value=texture(reelImage,q).r;
    float wear=texture(grainMap,p*vec2(2.4,1.1)).g;
    float grain=hash(floor(vec2(851.,377.)*p)+frame*vec2(.295,.184))-.5;
    float lines=abs(q.x-(.174+.006*jitter.y+.0012*sin(6.28*p.y+frame*.23)));
    lines=min(lines,abs(q.x-(.829+sin(frame*.17)*.003+.002*jitter.x)));
    vec2 cell=p*vec2(151.,67.);
    float speck=fract(sin(dot(floor(cell),vec2(31.784,52.113))+frame)*3948.18);
    float dirt=step(.994,speck)*(1.-smoothstep(.051,.28,length(fract(cell)-.5)));
    float tear=1.-smoothstep(.0001,.0014,lines);
    value=pow(smoothstep(.028,.978,value),1.541);
    value+=.135*grain+.073*tear-.281*dirt;
    value*=.893+.21*wear;
    vec2 rim=abs(p*2.-1.);
    float fade=(1.-smoothstep(.972,1.,max(rim.x,rim.y)))*(1.-.189*dot(rim,rim));
    float edge=.24+.76*smoothstep(.0,.33,reelGlow);
    vec3 tint=vec3(.368,.339,.293);
    gl_FragColor=vec4(tint*(.021+max(0.,value)*fade)*edge,1.);
}
