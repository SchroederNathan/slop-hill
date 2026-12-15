attribute vec4 spit;
attribute vec4 jet;
attribute vec4 detail;
uniform vec2 pixel;
uniform vec3 firePos[3];
uniform vec3 fireColour[3];
varying vec4 tone;
varying vec3 cut;
varying vec2 uvLocal;
void main(){
    gl_Position=vec4(0.,0.,2.,1.);
    float t=time-spit.w;
    if(t<0.||t>=detail.z)return;
    float k=jet.w;
    float e=exp(-k*t),b=(1.-e)/k;
    // Exact drag and gravity solution over the elapsed presentation
    // time. A drop leaves a short streak centred on its current position.
    vec3 gravity=vec3(0.,-9.81,0.);
    vec3 p=spit.xyz+b*jet.xyz+gravity*((t-b)/k);
    if(p.y<detail.w)return;
    vec4 eyePoint=viewMatrix*vec4(p,1.);
    if(eyePoint.z>=-.059)return;
    float dust=step(1.0,detail.y),salt=step(2.0,detail.y);
    float depth=-eyePoint.z;
    float phase=fract(detail.y);
    vec2 velocity=mat3(viewMatrix)[0].xy*(jet.x*e)+mat3(viewMatrix)[2].xy*(jet.z*e);
    velocity+=mat3(viewMatrix)[1].xy*(jet.y*e-9.81*b);
    vec2 up=normalize(velocity+vec2(.0001,.0003));
    float angle=phase*34.5+t*(7.+24.*phase);
    up=mix(up,vec2(sin(angle),cos(angle)),dust);
    vec2 across=vec2(up.y,-up.x);
    float radius=detail.x;
    float width=max(1.16*pixel.y*depth/projectionMatrix[1].y,radius);
    float streak=min(.012,.00312*length(velocity));
    float size=width+mix(streak,width*(.34+1.31*phase),dust);
    vec2 st=2.*position.xy;
    eyePoint.xy+=across*st.x*width+up*st.y*size;
    gl_Position=projectionMatrix*eyePoint;
    float alpha=smoothstep(.065,.194,depth)*(1.-smoothstep(detail.z*.5,detail.z,t));
    alpha*=radius*radius/(width*size)*(.62+.47*phase);
    vec3 radiance=vec3(.228,.278,.326)*skyGain+sunTint*.23+lightning*.419;
    if(flashOn>.5){
        vec3 delta=p-flashOrigin;
        float cone=smoothstep(flashCone.x,flashCone.y,dot(flashDir,normalize(delta)));
        radiance+=flashColour*(cone*.404/(.59+dot(delta,delta)));
    }
    for(int i=0;i<3;i++){
        vec3 d=firePos[i]-p;
        radiance+=fireColour[i]*(.294/(.32+dot(d,d)));
    }
    float glint=pow(max(0.,sin(angle*2.6)),7.);
    float light=pow(max(0.,dot(normalize(p-cameraPosition),sunDir)),6.);
    vec3 drop=radiance*(.49+5.96*glint+2.42*light);
    vec3 chip=mix(vec3(.417,.342,.263),vec3(.77,.673,.521),salt);
    vec3 tint=mix(drop,radiance*chip*(.55+1.89*phase),dust);
    tone=vec4(tint,min(1.,alpha*(1.+1.89*dust)));
    cut=vec3(dust,phase,glint);
    uvLocal=st;
}
