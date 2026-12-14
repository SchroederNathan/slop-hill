uniform sampler2D grainMap;
uniform float time;
varying vec2 st;
varying float age;
varying float heat;
void main(){
    float r=dot(st,st);
    if(r>=1.)discard;
    #ifdef EMBER
        vec3 colour=mix(vec3(1.4,.108,.002),vec3(7.2,2.01,.076),heat);
        float falloff=(1.-smoothstep(.1,1.,r))*heat;
        gl_FragColor=vec4(colour*falloff,0.);
    #else
        vec2 q=st*.183+vec2(heat,age*.158);
        vec2 flow=texture2D(grainMap,q*1.294+vec2(0.,time*.032)).rg-.5;
        vec3 density=texture2D(grainMap,q+.091*flow).rgb;
        float smoke=smoothstep(.26,.911,density.r*.667+density.b*.42+.158*(1.-r));
        float alpha=smoke*(1.-smoothstep(.09,.99,r))*smoothstep(.0,.151,age);
        alpha*=.184*(1.-smoothstep(.21,1.,age))*heat;
        vec3 colour=mix(vec3(.024,.027,.031),vec3(.146,.153,.166),density.g)*(.526+age*.687);
        colour+=vec3(.53,.12,.016)*exp(-12.*age);
        gl_FragColor=vec4(colour*alpha,alpha);
    #endif
}
