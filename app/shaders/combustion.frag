precision highp sampler3D;
uniform sampler3D turbulence;
uniform sampler2D mixture;
uniform sampler2D limits;
uniform sampler2D solid;
uniform float time;
uniform float mirrorPass;
uniform float phase;
uniform float sampleOffset;
uniform vec3 origin;
uniform vec3 skyGain;
uniform float scale;
uniform mat4 projectionMatrix;
varying vec3 local;
float rand(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
float noise(vec3 p){return textureLod(turbulence,p/64.,0.).r-.5;}

// A lower cost source for flames which occupy only a few pixels, and
// for devices without floating-point colour attachments.
vec4 distant(vec3 p,float t){
    float y=max(p.y,0.);
    vec3 q=p-vec3(.165*y*y,0.,-.071*y*y);
    vec3 moving=q*vec3(6.,3.12,6.)+vec3(t*.27,-t*4.737,.16*t);
    vec2 curl=vec2(noise(moving),noise(moving.yzx+15.7));
    q.xz+=curl*(.065+y*.246);
    vec3 lobes=q*vec3(13.,5.13,13.)+vec3(.23*t,-t*7.4,.61*t);
    float eddy=noise(lobes)+.473*noise(lobes*2.73+vec3(0.,t*4.,0.));
    float intensity=.94-.818*y-3.01*length(q.xz)+eddy*.479+curl.x*.571;
    float heat=clamp(intensity,.0,1.)*smoothstep(-.09,.04,p.y);
    return vec4(heat,heat*heat,.092*heat,heat*3.);
}
#ifdef FLOW
vec4 gases(vec3 p,float t){
    float y=max(p.y,0.);
    // The pressure solve handles the big rolls. At the flame front,
    // subcell curls stream upward in the same direction as the gas.
    vec3 flow=p*vec3(10.36,5.73,10.36)-t*vec3(.884,8.263,-.391);
    vec3 curl=vec3(noise(flow),noise(flow.zxy+4.211),noise(flow.yzx-7.773));
    float eddy=noise(flow*2.371+curl*1.46+vec3(-1.,2.16,0.)*t);
    float detail=noise(flow*5.791+curl*2.173);
    float roll=eddy+.478*detail;
    vec3 q=p+(curl+vec3(.308,.146,-.257)*roll)*(.066+.176*y);
    vec4 gas=trilinear(mixture,(q-corner)/dx);
    gas.r+=smoothstep(.012,.287,gas.r)*(.25*curl.y+.317*eddy+.129*detail);
    gas.r*=1.-smoothstep(.161+.54*y,.274+.51*y,length(p.xz));
    return max(gas,vec4(0.));
}
// Soot has a much wider, smoother profile than the reaction sheet.
// Integrate it at lower resolution outside the envelope of hot cells.
void smokeRange(float a,float b,vec3 eye,vec3 ray,float jitter,float t,
                inout vec3 result,inout float trans){
    if(a>=b||trans<.014)return;
    float count=ceil((b-a)*12.4);
    float stepSize=(b-a)/count;
    for(int i=0;i<37;i++){
        if(float(i)>=count)break;
        vec3 p=eye+ray*(a+stepSize*(float(i)+jitter));
        if(p.y<.229||p.y>1.983)continue;
        vec3 flow=p*vec3(10.36,5.73,10.36)-t*vec3(.884,8.263,-.391);
        vec3 curl=vec3(noise(flow),noise(flow.zxy+4.211),noise(flow.yzx-7.773));
        vec3 q=p+curl*(.066+.176*p.y);
        float soot=trilinear(mixture,(q-corner)/dx).b;
        float alpha=soot*smoothstep(.229,.65,p.y)*.721*(1.-smoothstep(1.41,1.983,p.y));
        vec3 colour=vec3(.038,.038,.043)*skyGain+vec3(.458,.078,.006)*exp(-3.041*p.y);
        float opacity=1.-exp(-alpha*stepSize);
        result+=colour*(opacity*trans);
        trans*=1.-opacity;
    }
}
#endif
// Treat the oxygen-poor heart separately from the hot, thin reaction
// sheet. Incandescent soot lights the surrounding smoke from underneath.
vec4 radiation(vec4 gas,float y){
    // With no smoke or fresh reaction energy, cold gas contributes
    // neither light nor absorption. Keep marching at the same stride.
    if(gas.r<=.011&&gas.a<=0.&&gas.b<=0.)return vec4(0.);
    float fuel=gas.g;
    float heat=max(0.,gas.r-.298*fuel);
    float power=clamp(gas.a*.351,0.,1.);
    float skin=1.-smoothstep(.004,.068,abs(heat-.446));
    float sheet=skin*(.47+.53*smoothstep(.019,.64,power+.426*gas.r));
    float core=smoothstep(.344,.781,heat)*(.91-.833*fuel);
    float blue=power*fuel*(1.-smoothstep(.01,.179,y));
    float burn=(sheet*5.29+core*1.97+.48*blue)*(1.-smoothstep(1.42,1.847,y));
    float smoke=gas.b*smoothstep(.229,.65,y)*.721*(1.-smoothstep(1.41,1.983,y));
    // Radiance rises steeply with temperature. The white-hot pockets
    // are smaller than the orange envelope and the thin combustion front.
    float temperature=clamp(.061+heat*.704+.323*power+.106*skin-.319*y,0.,1.);
    vec3 colour=mix(vec3(.69,.016,.0008),vec3(3.21,.384,.022),smoothstep(.073,.573,temperature));
    colour=mix(colour,vec3(9.31,3.319,.856),smoothstep(.581,1.,temperature));
    colour+=vec3(4.81,2.951,.891)*core*core;
    vec3 soot=vec3(.038,.038,.043)*skyGain+vec3(.458,.078,.006)*exp(-3.041*y);
    vec3 radiance=colour*burn+soot*smoke+vec3(.18,.231,.611)*blue;
    return vec4(radiance,burn+smoke);
}
void main(){
    vec3 eye=(cameraPosition-origin)/scale;
    vec3 ray=normalize(local-eye);
    vec3 inv=1./(ray+vec3(.00000001));
    vec3 a=(corner-eye)*inv;
    vec3 b=(corner+extent-eye)*inv;
    vec3 near3=min(a,b),far3=max(a,b);
    float start=max(.01,max(near3.x,max(near3.y,near3.z)));
    float end=min(far3.x,min(far3.y,far3.z));
    float depth=1.;
    if(mirrorPass<.5){
        depth=texelFetch(solid,ivec2(gl_FragCoord.xy),0).r;
        float z=projectionMatrix[3][2]/(2.*depth-1.+projectionMatrix[2][2]);
        float forward=-(mat3(viewMatrix)*ray).z;
        end=min(end,z/(forward*scale));
    }
    if(end<=start)discard;
    float t=time+phase;
    float distanceToEye=length(eye)*1.696/projectionMatrix[1][1];
    float count=mix(78.,28.,smoothstep(3.,26.,distanceToEye));
    if(mirrorPass>.5)count=min(count,27.);
    #ifdef LIGHT
        count=min(count,29.);
    #endif
    float jitter=fract(rand(gl_FragCoord.xy)+sampleOffset);
    float trans=1.,front=end;
    vec3 result=vec3(0.);
    vec3 sight=ray;
    float first=start,last=end;
    #ifdef FLOW
        float angle=.153*sin(phase*4.578);
        vec2 v=vec2(cos(angle),sin(angle));
        mat2 rotation=mat2(v.x,v.y,-v.y,v.x);
        eye.xz=rotation*eye.xz;
        ray.xz=rotation*ray.xz;
        vec3 invGas=1./(ray+vec3(.00000001));
        vec3 c=(texelFetch(limits,ivec2(0),0).xyz-eye)*invGas;
        vec3 d2=(texelFetch(limits,ivec2(1,0),0).xyz-eye)*invGas;
        vec3 enter=min(c,d2),leave=max(c,d2);
        first=max(start,max(enter.x,max(enter.y,enter.z)));
        last=min(end,min(leave.x,min(leave.y,leave.z)));
        if(first>=last){first=end;last=end;}
        smokeRange(start,first,eye,ray,jitter,t,result,trans);
    #endif
    count=clamp(ceil((last-first)/.017),1.,count);
    float stepSize=(last-first)/count;
    float d=first+stepSize*jitter;
    for(int i=0;i<78;i++){
        if(d>=last||trans<.014)break;
        vec3 p=eye+d*ray;
        vec4 gas;
        #ifdef FLOW
            gas=gases(p,t);
        #else
            gas=distant(p,t);
        #endif
        vec4 layer=radiation(gas,max(0.,p.y));
        float opacity=1.-exp(-layer.a*stepSize);
        result+=layer.rgb*(trans*opacity/max(.0001,layer.a));
        trans*=1.-opacity;
        if(trans<.968&&front==end)front=d;
        d+=stepSize;
    }
    #ifdef FLOW
        smokeRange(last,end,eye,ray,jitter,t,result,trans);
    #endif
    if(trans>.997)discard;
    vec4 clip=projectionMatrix*viewMatrix*vec4(cameraPosition+sight*front*scale,1.);
    // Compare the first visible gas, not the rasterised back of the box.
    float surface=clamp(clip.z/clip.w*.5+.5,.0,1.);
    if(surface>depth)discard;
    gl_FragDepth=surface;
    gl_FragColor=vec4(result,1.-trans);
}
