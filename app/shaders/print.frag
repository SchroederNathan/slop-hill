varying vec2 tc;
uniform sampler2D resolved;
uniform vec2 pixel;
uniform float time;
uniform float film;
uniform float sharpen;
void main(){
    vec3 c=texture2D(resolved,tc).rgb;
    vec3 blur=.25*(texture2D(resolved,tc+pixel*vec2(.72,.72)).rgb
                  +texture2D(resolved,tc-pixel*vec2(.72,.72)).rgb
                  +texture2D(resolved,tc+pixel*vec2(.72,-.72)).rgb
                  +texture2D(resolved,tc-pixel*vec2(.72,-.72)).rgb);
    c+=clamp((c-blur)*sharpen,vec3(-.041),vec3(.041));
    vec2 p=gl_FragCoord.xy+floor(time*24.)*vec2(11.11,41.72);
    float grain=fract(52.982*fract(dot(p,vec2(.06711056,.00583715))))-.5;
    gl_FragColor=vec4(c+grain*.022*film,1.);
}
