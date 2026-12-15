uniform float crossing;
uniform vec2 pixel;
attribute vec4 source;
attribute vec4 speed;
attribute vec4 seed;
varying vec2 local;
varying vec4 blend;
varying vec2 coords;
varying float altitude;
void main(){
    gl_Position=vec4(0.,0.,2.,1.);
    float a=crossing-source.w;
    if(a<0.||a>seed.z)return;
    float r=a/seed.z;
    float k=speed.w;
    float mist=step(.04,seed.w);
    float q=exp(-k*a);
    float travelled=(1.-q)/k;
    vec3 wind=vec3(1.213,.031,.418)*mist;
    vec3 g=vec3(0.,-9.81*mix(1.,.314,mist),0.);
    vec3 vel=speed.xyz-wind;
    vec3 p=source.xyz+vel*travelled+wind*a+g*(a-travelled)/k;
    if(p.y< -1.854)return;
    vec3 rate=vel*q+wind+g*travelled;
    vec4 base=viewMatrix*vec4(p,1.);
    local=position.xy*2.;
    altitude=p.y;
    float minimum=-base.z*pixel.y/max(.21,projectionMatrix[1].y);
    float size=seed.x*(1.+mist*(a*3.07+.237*seed.w));
    float w=max(minimum*1.31,size);
    float energy=seed.y*(size/w)*(1.-smoothstep(.567,1.,r));
    if(mist>.5){
        float angle=seed.w*61.72+a*1.364;
        float c=cos(angle),s=sin(angle);
        base.xy+=mat2(c,s,-s,c)*local*w;
        energy*=smoothstep(.0,.146,a)*.637/(1.+3.12*a*a*a);
    }else{
        vec3 motion=(viewMatrix*vec4(rate,0.)).xyz;
        vec2 up=normalize(motion.xy+vec2(.0007));
        float height=w+min(.092,.0126*length(motion.xy));
        energy*=.72*w/height;
        base.xy+=up*local.y*height+vec2(up.y,-up.x)*local.x*w;
    }
    coords=local*.304+vec2(source.w*9.145-a*.162,seed.w*8.713+a*.266);
    blend=vec4(energy,mist,seed.w,r);
    gl_Position=projectionMatrix*base;
}
