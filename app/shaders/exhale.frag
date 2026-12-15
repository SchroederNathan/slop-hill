varying vec2 local;
varying vec4 blend;
varying vec2 coords;
varying float altitude;
void main(){
    if(mirrorPass>.5&&altitude< -1.1)discard;
    float radius=dot(local,local);
    if(radius>=1.)discard;
    float strength=blend.x;
    float splash=1.-smoothstep(.026,1.,radius);
    vec3 c=vec3(.213,.286,.318)*skyGain+sunTint*.354;
    if(blend.y>.5){
        vec3 a=texture(grainMap,coords).rgb;
        vec3 b=texture(grainMap,coords*2.83+a.gb*.12).rgb;
        float noise=smoothstep(.291,.739,a.g*.553+b.r*.447);
        strength*=splash*(.113+.971*noise);
        c*=.713+.39*a.r;
    }
    gl_FragColor=vec4(c+lightning*.517,strength*splash);
}
