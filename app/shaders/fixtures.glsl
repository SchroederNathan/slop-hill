uniform sampler2D fireTree;
uniform float drive;
uniform float reelGlow;
uniform float received;
uniform float callPower;
uniform float stopPower;
uniform vec3 delivered;
vec4 treeAt(int address){
    return texelFetch(fireTree,ivec2(address&1023,address>>10),0);
}
// The cell header and four indices share a texel. Empty cells cost one fetch
// regardless of the number of lights in the city or distance to the camera.
int lampCell(vec3 p){
    ivec3 q=ivec3(floor((p-GRID_ORIGIN)/CELL_WIDTH));
    if(any(lessThan(q,ivec3(0)))||any(greaterThanEqual(q,GRID_SHAPE)))return 0;
    int cell=q.x+GRID_SHAPE.x*(q.y+GRID_SHAPE.y*q.z);
    return int(treeAt(cell>>2)[cell&3]);
}
vec3 emissiveColour(vec4 power,vec3 lamp){
    float s=power.w;
    if(s==-2.){
        float t=time*7.938+lamp.x*5.826+lamp.z*1.991;
        return power.rgb*(.918+.086*sin(t)+.069*sin(2.43*t));
    }
    if(s==27.)return mix(power.rgb,vec3(.262,.71,.40),drive);
    if(s==14.)return power.rgb*reelGlow;
    if(s==37.)return power.rgb*stopPower;
    if(s==35.)return power.rgb*(.387+callPower);
    if(s>=32.&&s<35.)return power.rgb*delivered[int(s)-32];
    if(s>=0.){
        if(mod(floor(received/exp2(s)),2.)>.5)return vec3(.011,.057,.041);
        return power.rgb*(.813+.327*sin(time*4.86));
    }
    return power.rgb*(.985+.015*sin(lamp.x+time*15.53));
}
// Each lamp has a ray-traced, octahedral range map. Reflect taps across a
// folded edge instead of bleeding depth from the next square in the atlas.
float lampTap(highp sampler2DArray source,ivec2 st,ivec3 tile,int side,int channel,float compare){
    if(st.x<0||st.x>=side)st=ivec2(st.x<0?-st.x-1:2*side-st.x-1,side-1-st.y);
    if(st.y<0||st.y>=side)st=ivec2(side-1-st.x,st.y<0?-st.y-1:2*side-st.y-1);
    float limit=texelFetch(source,tile+ivec3(st,0),0)[channel];
    return step(compare,limit*limit);
}
float lampShadow(highp sampler2DArray source,int id,vec3 dir,float r,vec3 n){
    int side=textureSize(source,0).x/4;
    vec3 q=dir+n*.014;
    float d=max(length(q),.0001);
    vec3 a=q/max(.0001,dot(abs(q),vec3(1.)));
    vec2 o=a.xz;
    if(a.y>0.)o-=a.y*(2.*step(vec2(0.),o)-1.);
    vec2 uv=(o*.5+.5)*float(side)-.5;
    ivec2 lo=ivec2(floor(uv));
    ivec3 tile=ivec3((id%4)*side,(id/4%4)*side,int(roseIndex)+1+id/48);
    int channel=id%48/16;
    float slope=1.-saturate(dot(n,-q)/d);
    float bias=.011+d*(2.4+9.2*slope)/float(side);
    float compare=(d-bias)/r;
    float a0=lampTap(source,lo,tile,side,channel,compare);
    float a1=lampTap(source,lo+ivec2(1,0),tile,side,channel,compare);
    float a2=lampTap(source,lo+ivec2(0,1),tile,side,channel,compare);
    float a3=lampTap(source,lo+ivec2(1,1),tile,side,channel,compare);
    vec2 t=fract(uv);
    return mix(mix(a0,a1,t.x),mix(a2,a3,t.x),t.y);
}
