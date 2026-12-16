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
// Each octahedral range map includes its folded border. The alpha
// channels of the first surface layers hold eight maps each.
float lampShadow(highp sampler2DArray source,int id,vec3 dir,float r,vec3 n){
    int side=textureSize(source,0).x/4;
    vec3 q=dir+n*.014;
    float d=max(length(q),.0001);
    vec3 a=q/max(.0001,dot(abs(q),vec3(1.)));
    vec2 o=a.xz;
    if(a.y>0.)o-=a.y*(2.*step(vec2(0.),o)-1.);
    vec2 uv=(o*.5+.5)*float(side)-.5;
    ivec2 lo=ivec2(floor(uv));
    int cell=id&7;
    ivec3 tile=ivec3((side+2)*ivec2(cell%3,cell/3)+lo+1,id>>3);
    float slope=1.-saturate(dot(n,-q)/d);
    float bias=.011+d*(2.4+9.2*slope)/float(side);
    float compare=(d-bias)/r;
    vec4 ranges=vec4(texelFetch(source,tile,0).a,
        texelFetchOffset(source,tile,0,ivec2(1,0)).a,
        texelFetchOffset(source,tile,0,ivec2(0,1)).a,
        texelFetchOffset(source,tile,0,ivec2(1,1)).a);
    vec4 hit=step(vec4(compare),ranges*ranges);
    vec2 t=fract(uv);
    return mix(mix(hit.x,hit.y,t.x),mix(hit.z,hit.w,t.x),t.y);
}
