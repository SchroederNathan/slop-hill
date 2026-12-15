uniform sampler2D soles;
uniform sampler2D grainMap;
varying vec2 sheet;
varying vec4 pressure;
varying vec2 street;
void main(){
    // Under pressure water migrates to the rim, leaving grit in the middle.
    vec3 grit=textureLod(grainMap,street*5.83,0.).rgb;
    vec2 uv=sheet+(grit.rg-.5)*vec2(.0032,.007);
    float f=texture(soles,uv,-.86).r;
    float pad=texture(soles,uv+vec2(.0007,.0123)).r;
    float water=max(f,.21*pad);
    float fading=smoothstep(.21,.663,grit.b+pressure.w*.337);
    float mark=water*pressure.x*clamp(.417+grit.r*1.18,.13,1.32)*fading;
    if(mark<.049)discard;
    float salt=pressure.z*(.254+.438*abs(f-pad)+.383*grit.g);
    gl_FragColor=mark*vec4(1.,pressure.y,salt,pressure.w);
}
