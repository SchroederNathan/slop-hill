varying vec2 tc;
uniform sampler2D resolved;
uniform vec2 pixel;
uniform float time;
uniform float film;
uniform float grainAmount;
uniform float sharpen;
uniform float eyepiece;
uniform float titleShade;
// Premultiplied display colours of the title scrim in opening.css. Keep
// this outside the temporal history so the first playable frame stays sharp.
vec4 ink(vec4 bytes){return vec4(bytes.rgb/255.,1.)*(bytes.a/255.);}
float ramp(float x,float a,float b){return clamp((x-a)/(b-a),0.,1.);}
vec3 title(vec3 c){
    if(pixel.y<=1.17*pixel.x){
        float y=1.-tc.y;
        vec4 shade=mix(ink(vec4(12,16,17,227)),ink(vec4(14,19,21,92)),ramp(y,0.,.26));
        shade*=1.-ramp(y,.26,.4);
        shade+=ink(vec4(9,11,12,131))*ramp(y,.51,.67);
        shade=mix(shade,ink(vec4(7,10,9,191)),ramp(y,.67,.82));
        shade=mix(shade,ink(vec4(7,8,7,214)),ramp(y,.82,1.));
        return c*(1.-shade.a)+shade.rgb;
    }
    vec4 bottom=ink(vec4(8,9,9,150))*(1.-ramp(tc.y,0.,.28));
    vec4 side=mix(ink(vec4(11,15,16,224)),ink(vec4(13,16,19,163)),ramp(tc.x,0.,.24));
    side*=1.-ramp(tc.x,.24,.58);
    float r=length((tc-vec2(.64,.58))/vec2(.85,1.01));
    vec4 edge=mix(ink(vec4(9,11,12,12))*ramp(r,.13,.53),ink(vec4(4,6,8,148)),ramp(r,.53,1.));
    c=c*(1.-bottom.a)+bottom.rgb;
    c=c*(1.-side.a)+side.rgb;
    return c*(1.-edge.a)+edge.rgb;
}
void main(){
    vec2 uv=tc;
    vec2 offset=vec2(0.);
    float radius=0.;
    vec2 q=vec2(0.);
    if(eyepiece>0.){
        float aspect=pixel.y/pixel.x;
        q=(tc-.5)*2.*max(pixel.x,pixel.y)/pixel;
        float centres=.138+.324*smoothstep(1.,1.72,aspect);
        float a=sqrt(q.x*q.x+.05);
        vec2 pupil=vec2(a-centres,q.y);
        radius=length(pupil)/(.863+.092*smoothstep(.9,1.51,aspect));
        float edge=radius*radius;
        vec2 ray=vec2(q.x*pupil.x/a,pupil.y);
        // Radial distortion and lateral colour are strongest at the field stop.
        uv-=ray*pixel/max(pixel.x,pixel.y)*(.0087*edge*eyepiece);
        offset=ray*pixel*(2.81*edge*eyepiece);
    }
    vec3 c=texture2D(resolved,uv).rgb;
    vec3 blur=.25*(texture2D(resolved,uv+pixel*vec2(.72,.72)).rgb
                  +texture2D(resolved,uv-pixel*vec2(.72,.72)).rgb
                  +texture2D(resolved,uv+pixel*vec2(.72,-.72)).rgb
                  +texture2D(resolved,uv-pixel*vec2(.72,-.72)).rgb);
    c+=clamp((c-blur)*sharpen,vec3(-.041),vec3(.041));
    if(eyepiece>0.){
        c.r=texture2D(resolved,uv+offset).r;
        c.b=texture2D(resolved,uv-offset).b;
        float stem=smoothstep(.373,1.,radius);
        float mount=smoothstep(.949,1.036,radius);
        float ring=exp(-103.*abs(radius-.976));
        vec3 inner=c*vec3(.986,1.,.972)*(1.-.373*stem);
        inner+=vec3(.054,.086,.067)*ring;
        vec3 rubber=vec3(.012,.019,.016)+.023*exp(-23.*abs(radius-1.063));
        c=mix(c,mix(inner,rubber,mount),eyepiece);
    }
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
    c+=grain*gain*film*grainAmount;
    if(titleShade>0.){
        c=clamp(c,0.,1.);
        c=mix(c,title(c),titleShade);
    }
    gl_FragColor=vec4(c,1.);
}
