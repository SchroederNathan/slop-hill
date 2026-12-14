uniform highp sampler2D field;
uniform int band;
uniform int horizontal;
uniform float t;
const float PI=3.14159265359;
vec2 product(vec2 a,vec2 b){return vec2(a.x*b.x-a.y*b.y,a.x*b.y+a.y*b.x);}
int reverse(int value){
    int reversed=0;
    for(int i=0;i<LOG_N;i++){
        reversed=(reversed<<1)|(value&1);
        value=value>>1;
    }
    return reversed;
}
vec4 readAt(ivec2 p){return texelFetch(field,p&(N-1),0);}
void main(){
    ivec2 p=ivec2(gl_FragCoord.xy);
    if(band==0){
        ivec2 i=ivec2(reverse(p.x),reverse(p.y));
        vec2 k=vec2((i+N/2)%N-N/2)*(2.*PI/PATCH);
        float l=length(k),omega=sqrt(9.81*l);
        vec2 phase=vec2(cos(omega*t),-sin(omega*t));
        vec4 seed=texelFetch(field,p,0);
        vec2 h=product(seed.xy,phase)+product(seed.zw,phase)*vec2(1.,-1.);
        // Pack the two horizontal displacements together as a complex wave.
        vec2 d=product(vec2(k.y,-k.x)/max(l,.00001),h);
        gl_FragColor=vec4(h,d);
    }else if(band<0){
        vec3 dx=(readAt(p+ivec2(1,0)).rba-readAt(p-ivec2(1,0)).rba)*(.5*float(N)/PATCH);
        vec3 dz=(readAt(p+ivec2(0,1)).rba-readAt(p-ivec2(0,1)).rba)*(.5*float(N)/PATCH);
        float compression=(1.-dx.y*1.58)*(1.-dz.z*1.58)-dx.z*dz.y*2.4964;
        gl_FragColor=vec4(dx.x,dz.x,compression,readAt(p).r);
    }else{
        int halfBand=band>>1;
        int i=horizontal==1?p.x:p.y;
        int lo=(i&(~(band-1)))|(i&(halfBand-1));
        ivec2 a=horizontal==1?ivec2(lo,p.y):ivec2(p.x,lo);
        ivec2 b=a+(horizontal==1?ivec2(halfBand,0):ivec2(0,halfBand));
        float angle=2.*PI*float(i&(band-1))/float(band);
        vec2 twiddle=vec2(cos(angle),sin(angle));
        vec4 q=texelFetch(field,b,0);
        gl_FragColor=texelFetch(field,a,0)+vec4(product(twiddle,q.xy),product(twiddle,q.zw));
    }
}
