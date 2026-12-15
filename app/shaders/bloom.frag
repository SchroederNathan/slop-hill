varying vec2 tc;
uniform sampler2D src;
uniform sampler2D air;
uniform vec2 axis;
uniform float threshold;
void main(){
    vec3 sum=vec3(0.);
    float weight=0.;
    for(int j=-5;j<=5;j++){
        float p=float(j);
        vec2 uv=tc+p*axis;
        vec3 c=texture(src,uv).rgb;
        if(threshold>0.){
            vec4 fog=texture(air,uv);
            c=c*fog.a+fog.rgb;
        }
        float v=max(max(c.r,c.g),c.b);
        float w=exp(-p*p*.107);
        sum+=min(vec3(4.),c)*max(0.,1.-threshold/max(v,.0001))*w;
        weight+=w;
    }
    gl_FragColor=vec4(sum/weight,1.);
}
