// A five-point spot meter chooses the middle distance at the crosshair.
// Store its logarithm in two bytes so a still needs just one pixel readback.
uniform sampler2D depths;
uniform sampler2D point;
uniform sampler2D source;
uniform vec2 pixel;
uniform vec2 clip;
uniform vec2 meterAt;
uniform float manualFocus;
uniform float focusScale;
uniform float samples;
uniform int stock;
varying vec2 tc;

float rangeAt(vec2 uv){
    float z=textureLod(depths,uv,0.).r;
    return clip.x*clip.y/(clip.y-z*(clip.y-clip.x));
}
float median(float a,float b,float c,float d,float e){
    float lo=min(a,b),hi=max(a,b);
    float low=max(lo,min(c,d)),high=min(hi,max(c,d));
    return clamp(e,min(low,high),max(low,high));
}
vec3 develop(vec3 c){
    if(stock==1){
        vec3 light=c*c;
        float silver=sqrt(max(0.,dot(vec3(.397,.517,.086),light)));
        float paper=clamp(silver*1.129-.061,.023,1.);
        c=vec3(.008,.014,.016)+paper*vec3(1.,.978,.934);
    }else if(stock==2){
        vec3 lifted=pow(max(c,vec3(0.)),vec3(.893,1.017,1.086));
        c=vec3(.043,.042,.052)+lifted*vec3(.987,.942,.859);
    }
    return c;
}
void main(){
    #if defined(MEASURE)
        vec2 span=max(pixel*2.,vec2(.0037));
        vec2 o=meterAt;
        float z=median(rangeAt(o+vec2(span.x,0.)),rangeAt(o-vec2(span.x,0.)),
            rangeAt(o+vec2(0.,span.y)),rangeAt(o-vec2(0.,span.y)),rangeAt(o));
        if(manualFocus>0.)z=manualFocus;
        float value=floor(65535.*clamp((log2(z)+4.)/14.,0.,1.)+.5);
        gl_FragColor=vec4(floor(value/256.),mod(value,256.),0.,255.)/255.;
    #elif defined(NEGATIVE)
        gl_FragColor=vec4(develop(tone(texture2D(source,tc).rgb/samples)),1.);
    #else
        vec3 centre=texture2D(source,tc).rgb;
        if(focusScale>.0){
            vec2 packedZ=texture2D(point,vec2(.5)).rg;
            float focus=exp2(14.*dot(packedZ,vec2(256.,1.))/257.-4.);
            float z=rangeAt(tc);
            float radius=min(21.,focusScale*abs(1./focus-1./z));
            if(radius>.51){
                // The live finder estimates the blur from the depth image.
                // The saved photograph is integrated from actual scene rays.
                vec2 axis=vec2(radius,0.);
                vec3 sum=centre*centre;
                float weight=1.;
                for(int i=0;i<24;i++){
                    float v=(float(i)+.5)/24.;
                    vec2 p=tc+pixel*axis*sqrt(v);
                    float dz=rangeAt(p);
                    float within=focusScale*abs(1./focus-1./dz);
                    float w=dz>z?1.:smoothstep(-1.,.72,within-radius*sqrt(v));
                    vec3 light=texture2D(source,p).rgb;
                    sum+=w*light*light;
                    weight+=w;
                    axis=mat2(-.73737,.67549,-.67549,-.73737)*axis;
                }
                centre=mix(centre,sqrt(sum/weight),smoothstep(.51,1.672,radius));
            }
        }
        gl_FragColor=vec4(develop(centre),1.);
    #endif
}
