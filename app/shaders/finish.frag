varying vec2 tc;
uniform sampler2D sceneDepth;
uniform sampler2D sceneImage;
uniform sampler2D caustics;
uniform float swellSize;
uniform sampler2D bloomTex;
uniform sampler2D air;
uniform mat4 invVP;
uniform vec3 eye;
uniform vec2 pixel;
#ifdef PLATE
uniform vec4 printWindow;
#endif
uniform float exposure;
uniform vec3 whiteBalance;
uniform float sampleOffset;
uniform sampler2D meter;
uniform float film;
uniform float ao;
uniform float strength;
uniform vec3 firePos[3];
vec3 positionAt(vec2 st){
    float d=texture(sceneDepth,st).x;
    vec4 h=invVP*vec4(st*2.-1.,d*2.-1.,1.);
    return h.xyz/h.w;
}
// horizon integral
void main(){
    vec2 uv=tc;
    #ifdef PLATE
        vec2 vignetteUV=(uv*printWindow.zw+printWindow.xy)*2.-1.;
    #else
        vec2 vignetteUV=uv*2.-1.;
    #endif
    float r2=dot(vignetteUV,vignetteUV);
    float edge=r2*r2;
    vec3 p=positionAt(uv);
    float d=length(p-eye);
    vec3 n=normalize(cross(dFdx(p),dFdy(p)));
    vec3 airRay=normalize(p-eye);
    vec3 rel=firePos[0]-eye;
    float along=dot(airRay,rel);
    if(along>.38&&along<min(17.,d-.08)){
        vec3 offset=airRay*along-rel;
        offset.x-=.211*offset.y;
        float heat=(1.-smoothstep(.08,.593,length(offset.xz)))*smoothstep(-.45,.31,offset.y)
            *(1.-smoothstep(.43,2.5,offset.y));
        if(heat>.001){
            vec2 noise=texture(grainMap,vec2(offset.x+offset.z,offset.y-time*1.024)*.231).rg-.5;
            uv+=pixel*noise*heat*min(18.,55./along);
        }
    }
    vec4 sceneSample=texture(sceneImage,uv);
    vec3 colour=sceneSample.rgb;
    if(film>.0){
        vec2 j=vignetteUV*pixel*(.135+.11*edge)*film;
        colour.r=texture(sceneImage,uv+j).r;
        colour.b=texture(sceneImage,uv-j).b;
    }
    if(d<42.&&ao>.01)colour*=mix(obscurance(),1.,smoothstep(27.,42.,d));
    if(immersed>.5){
        vec3 ray=refract(-sunDir,vec3(0.,1.,0.),.75019);
        float depth=max(0.,highWater-p.y);
        vec2 uvSun=(p.xz+ray.xz*depth/ray.y)/swellSize;
        float intensity=texture(caustics,uvSun).r;
        float lit=sunTap(p+sunDir*.085)*saturate(dot(n,-ray))*(1.-cloud);
        float focus=clamp(intensity,0.,5.4)-1.;
        float blend=smoothstep(.26,1.53,depth);
        colour*=1.+blend*lit*focus*.703;
        colour*=exp(-vec3(.204,.015,.027)*(d+depth*.56));
        colour+=.016*sunTint*lit*blend*max(0.,focus)*vec3(.139,.982,.821);
    }
    vec4 haze=texture(air,uv);
    colour=colour*haze.a+haze.rgb;
    colour+=strength*texture(bloomTex,uv).rgb;
    // Slight veiling glare near the actual sun, occluded by architecture.
    vec3 dir=normalize(p-eye);
    float align=max(0.,dot(dir,sunDir));
    if(align>.85&&immersed==0.){
        float visibility=sunTap(eye+dir*.08);
        colour+=sunTint*(1.-cloud)*visibility*(.006*pow(align,18.)+.05*pow(align,104.));
    }
    float gain=exposure*exp2(textureLod(meter,vec2(.5),0.).r);
    colour*=whiteBalance*gain*(1.-min(.58,film*(.117*r2+.106*edge)));
    #ifndef PLATE
        colour=tone(colour);
    #else
        // Add radiance over the aperture, including highlights that
        // would already have clipped on a display.
        colour=clamp(colour,vec3(0.),vec3(360.));
    #endif
    #ifdef PLATE
        gl_FragColor=vec4(colour,1.);
    #else
        // The temporal pass gathers this coverage with its colour taps.
        gl_FragColor=vec4(colour,float(sceneSample.a>0.));
    #endif
}
