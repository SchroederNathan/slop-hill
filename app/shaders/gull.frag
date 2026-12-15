varying vec3 p;
varying vec3 n;
varying vec3 albedo;
varying vec3 part;
void main(){
    vec3 v=normalize(cameraPosition-p);
    vec3 normal=normalize(n);
    normal*=dot(v,normal)<0.?-1.:1.;
    float facing=dot(normal,v);
    float sun=dot(normal,sunDir);
    float lit=directShadow(p,normal);
    vec3 ambient=mix(vec3(.042,.046,.045),vec3(.203,.24,.27),.5+.5*normal.y);
    vec3 light=ambient*skyGain+sunTint*(max(0.,sun)*.318+.056*max(0.,-sun))*lit;
    if(flashOn>.5){
        vec3 to=p-flashOrigin;
        vec3 d=normalize(to);
        float cone=smoothstep(flashCone.x,flashCone.y,dot(flashDir,d));
        light+=flashColour*cone*torchShadow(p)*max(0.,dot(normal,-d))*attenuation(max(.28,dot(to,to)),flashCone.z)*.318;
    }
    vec2 coord=part.xy*vec2(2.7,1.8);
    float fleck=texture(grainMap,coord).r-.5;
    float feather=sin(166.*part.y+part.x*16.+fleck*2.86)*smoothstep(.41,.82,part.x);
    float soft=part.z==2.?.061*feather:0.;
    vec2 strands=part.yx*vec2(1.23,.321);
    float vane=texture(grainMap,strands+vec2(fleck*.018,part.y*.12)).g-.5;
    float flock=texture(grainMap,strands*vec2(3.,.7)).r-.5;
    vec3 base=albedo*(1.+fleck*.119+vane*.148+flock*.212+soft);
    base*=1.-.078*smoothstep(.68,.996,abs(vane)+abs(flock));
    vec3 c=base*(light+lightning*.147);
    c+=pow5(1.-facing)*.03*skyGain;
    if(mirrorPass>.5)c=mix(c,vec3(.138,.178,.19)*skyGain,1.-exp(-.006*length(cameraPosition-p)));
    gl_FragColor=vec4(c,1.);
}
