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
    // The sampling lattice in the fog has no place in the final grain.
    // Permute each silver grain independently and combine two 16-bit
    // variates for a triangular distribution, attenuated at both ends.
    uint cell=uint(gl_FragCoord.x)+16384u*uint(gl_FragCoord.y);
    uint span=uint(mod(floor(time*24.),65536.));
    uint state=(cell+span*2654435761u)*747796405u+2891336453u;
    uint r=((state>>((state>>28u)+4u))^state)*277803737u;
    r=(r>>22u)^r;
    float grain=float((r&65535u)+(r>>16u))/65535.-1.;
    float density=dot(c,vec3(.2126,.7152,.0722));
    float gain=.0071+.037*density*(1.-density);
    gl_FragColor=vec4(c+grain*gain*film,1.);
}
