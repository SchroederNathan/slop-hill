precision highp sampler2DShadow;
uniform vec3 sunDir;
uniform vec3 sunTint;
uniform vec3 directGain;
uniform vec3 skyGain;
uniform float cloud;
uniform float night;
uniform vec4 rosePlane;
uniform vec3 roseAxis;
uniform float roseIndex;
// Intersect the ray to the sun with the real leadwork plane. The finite
// solar disc softens the projected image with distance from the glass.
vec3 mariners(vec3 from,highp sampler2DArray table){
    if(from.x<96.||from.z<86.||from.y>13.1)return vec3(1.);
    vec3 r=from-rosePlane.xyz;
    float t=-dot(r,roseAxis)/max(.003,dot(sunDir,roseAxis));
    if(t<.026||t>37.)return vec3(1.);
    vec3 q=r+t*sunDir;
    vec2 panel=vec2(dot(q.xz,vec2(roseAxis.z,-roseAxis.x)),q.y)*rosePlane.w;
    if(dot(panel,panel)>.25)return vec3(1.);
    float pixels=float(textureSize(table,0).x)*rosePlane.w;
    float level=log2(max(1.,pixels*t*.00426));
    vec3 transmission=textureLod(table,vec3(.5-panel,roseIndex),level).rgb;
    return pow(transmission,vec3(2.32))*vec3(.822,.86,.916);
}
uniform sampler2D sky;
uniform sampler2D grainMap;
uniform sampler2DShadow nearSun;
uniform sampler2DShadow farSun;
uniform vec3 boatPosition;
uniform sampler2DShadow motionMap;
uniform mat4 motionVP[4];
uniform vec4 motionZone[4];
uniform sampler2DShadow wheelShade;
uniform mat4 wheelVP;
uniform vec3 wheelHub;
uniform vec3 lightPoint;
uniform float beaconOn;
uniform vec3 beaconAxis;
const vec3 beaconTint=vec3(1.,.763,.39);
uniform mat4 sunNearVP;
uniform mat4 sunFarVP;
uniform vec2 sunPixel;
uniform float canopyScale;
uniform float time;
uniform vec3 flashDir;
uniform vec3 flashOrigin;
uniform vec3 flashColour;
uniform vec3 flashCone;
uniform sampler2DShadow flashMap;
uniform mat4 flashVP;
uniform float flashOn;
uniform float lightning;
uniform float mirrorPass;
uniform float highWater;
uniform float immersed;
const float PI = 3.14159265;
float saturate(float a) { return clamp(a,0.,1.); }
float max3(vec3 c){return max(c.r,max(c.g,c.b));}
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
float pow5(float v){float a=v*v;return a*a*v;}

vec3 hemisphere(float u,float h,float scale,float layer){
    float v=clamp(.5-atan(tan(clamp(h,0.,1.57072))*scale)/PI,.00046,.495);
    vec3 c=textureLod(sky,vec2(u,(2.*v+layer)/3.),0.).rgb;
    return (exp2(10.*c)-1.)*.25;
}
vec3 skyLight(vec3 d) {
    float h=asin(clamp(d.y,-1.,1.));
    float u=atan(d.z*sunDir.x-d.x*sunDir.z,d.x*sunDir.x+d.z*sunDir.z)/6.2831853+.5;
    // Reproject the apparent elevation of each source to the directional
    // light. Rotate the overcast layer separately, keeping the moon fixed.
    float sun=saturate(dot(d,sunDir));
    vec3 dome;
    vec3 air=vec3(.187,.215,.225)*skyGain+sunTint*(.06+.117*sun);
    if(night>.5){
        vec3 c=hemisphere(u,h,.588,2.);
        dome=pow(min(c,vec3(8.)),vec3(1.656))*vec3(.0062,.0082,.0106);
        dome+=vec3(.663,.819,.998)*.006*max(vec3(0.),c-4.);
    }else{
        vec3 c=hemisphere(u+.0037*sin(time*.023),h,2.27,0.);
        vec3 noon=vec3(1.,.748,.496);
        dome=pow(c,vec3(1.53))*.142*mix(vec3(.945,1.008,1.08),noon*1.24,sun*sun);
    }
    if(cloud>.0){
        vec3 bank=hemisphere(u+time*.000617,h,1.247,1.);
        float drift=smoothstep(.21,.91,d.y)*.234;
        float visibility=clamp(cloud+(cloud-cloud*cloud)*(.428-bank.r*.414)+drift*cloud*(1.-cloud),0.,1.);
        vec3 water=pow(bank,vec3(2.18))*vec3(.094,.107,.114);
        if(night>.5)water*=vec3(.063,.098,.152);
        dome=mix(dome,water,visibility);
    }
    vec3 c=mix(air,dome,smoothstep(-.017,.21,d.y));
    float disk=.34*pow(sun,50.)+1.4*pow(sun,490.)+14.*smoothstep(.99991,.99999,sun);
    return c+sunTint*disk*(1.-cloud)*mix(1.,.177,night)+lightning;
}
vec3 projectTo(mat4 vp,vec3 p){
    vec4 s=vp*vec4(p,1.);
    return s.xyz/s.w*.5+.5;
}
float border(vec3 p){
    return max3(abs(p-.5))*2.;
}
uniform mat4 localVP[4];
uniform vec4 localID;
float figureShadow(int id,vec3 p,vec3 n){
    bvec4 matchID=equal(vec4(float(id)),localID);
    if(!any(matchID))return 1.;
    int i=matchID.x?0:matchID.y?1:matchID.z?2:3;
    vec3 t=projectTo(localVP[i],p+n*.021);
    if(t.z<=0.||t.z>=1.)return 1.;
    float edge=max(abs(t.x-.5),abs(t.y-.5));
    if(edge>=.491)return 1.;
    t.xy=(t.xy+vec2(i%2,i/2))*vec2(.125,.25);
    t.z-=.00049;
    return mix(texture(motionMap,t),1.,smoothstep(.386,.491,edge));
}
float movingShadow(vec3 p){
    float value=1.;
    vec3 radial=p-wheelHub;
    if(dot(radial,radial)<109.*109.){
        vec3 wh=projectTo(wheelVP,p+sunDir*.033);
        if(border(wh)<.999)value=texture(wheelShade,wh);
    }
    for(int i=1;i<4;i++){
        vec3 off=p-motionZone[i].xyz;
        if(dot(off,off)<motionZone[i].w){
            vec3 q=projectTo(motionVP[i],p+sunDir*.025);
            if(border(q)<.996){
                q.xy=(q.xy+vec2(i%2,i/2))*vec2(.25,.5);
                value=min(value,texture(motionMap,q));
            }
        }
    }
    return value;
}
float castLeaves(vec3 tc){
    // Right half of the motion atlas uses the exact near cascade matrix.
    return texture(motionMap,vec3(.5+.5*tc.x*canopyScale,tc.y*canopyScale,tc.z-.000027));
}
float sunTap(vec3 p) {
    vec3 a=projectTo(sunNearVP,p);
    if(border(a)<.998)return min(movingShadow(p),min(texture(nearSun,a),castLeaves(a)));
    vec3 b=projectTo(sunFarVP,p);
    return min(movingShadow(p),border(b)<.998?texture(farSun,b):1.);
}
float directShadow(vec3 p,vec3 ng) {
    float ndl=abs(dot(ng,sunDir));
    vec3 offset=ng*(.012+.014*(1.-ndl))+sunDir*.013;
    vec3 a=projectTo(sunNearVP,p+offset);
    float edge=smoothstep(.84,.998,border(a));
    float result=0.;
    if(edge<1.){
        vec2 r=sunPixel.x*vec2(.834,.372);
        result=.25*(texture(nearSun,a+vec3(r,0))+texture(nearSun,a-vec3(r,0))
               +texture(nearSun,a+vec3(-r.y,r.x,0))+texture(nearSun,a+vec3(r.y,-r.x,0)));
        vec3 d=vec3(sunPixel.x*vec2(.763,1.141),0.);
        result=min(result,.5*(castLeaves(a+d)+castLeaves(a-d)));
    }
    if(edge>0.){
        vec3 b=projectTo(sunFarVP,p+offset*4.);
        float farValue=border(b)<.998?texture(farSun,b):1.;
        result=mix(result,farValue,edge);
    }
    return min(result,movingShadow(p+ng*.017));
}
float torchShadow(vec3 p){
    vec3 a=projectTo(flashVP,p);
    if(border(a)>1.)return 0.;
    return texture(flashMap,a-vec3(0,0,.00022));
}
float attenuation(float d2,float range){
    float x=d2/(range*range);
    float k=max(0.,1.-x*x);
    return k*k/max(d2,.0001);
}

// Opposed lenses dip slightly towards the water. Cross-sectional area grows
// quadratically, so the same optical power reaches every slice of a beam.
vec3 lensAxis(vec3 offset){
    return dot(offset.xz,beaconAxis.xz)>0.?beaconAxis:beaconAxis*vec3(-1.,1.,-1.);
}
float beamEnergy(vec3 off){
    vec3 axis=lensAxis(off);
    float s=max(.1,dot(off,axis));
    vec3 d=off-s*axis;
    float w=.886+.055*s;
    float cone=exp(-2.*dot(d,d)/(w*w));
    return cone*32.*exp(-.0079*s)/(w*w);
}
// An impact and every point above it use the same projected roof coordinate.
uniform sampler2D rainDepth;
uniform vec4 rainSheet;
uniform vec2 rainRange;
uniform vec2 rainDrift;
uniform float rain;
vec2 rainUV(vec2 intercept){
    return .5+(intercept-rainSheet.xy)*vec2(rainSheet.z,-rainSheet.z);
}
float topOfRain(vec2 uv){
    return rainRange.x-rainRange.y*textureLod(rainDepth,uv,0.).r;
}
float rainHeight(vec3 p){
    return topOfRain(rainUV(p.xz+p.y*rainDrift));
}
uniform vec3 ringArea;
uniform vec4 treadArea;
uniform sampler2D ringMap;
vec2 ringsAt(vec3 p){
    vec2 p2=(p.xz-ringArea.xy)*ringArea.z;
    float fade=1.-smoothstep(.371,.498,max(abs(p2.x),abs(p2.y)));
    if(fade<=0.)return vec2(0.);
    vec4 s=textureLod(ringMap,vec2(p2.x+.5,.25+.5*p2.y),0.);
    return (s.xy-s.zw)*fade;
}
