// Reduce along Z, X and finally Y, leaving two XYZ coordinates on
// the GPU. A cool cell can still emit blue light if it has fresh fuel.
// Include a cell on each side for interpolation, then the largest
// displacement caused by the subcell curl in combustion.frag.
uniform sampler2D field;
uniform sampler2D moments;
layout(location=1)out vec4 energy;
void main(){
    ivec2 pixel=ivec2(gl_FragCoord.xy);
    energy=vec4(0.);
    #ifdef ROWS
        ivec2 lo=ivec2(CELLS),hi=ivec2(-1);
        for(int i=0;i<CELLS;i++){
            ivec3 cell=ivec3(pixel,i);
            vec4 m=texelFetch(field,at(cell),0);
            // Integrate hot gas above the fuel. Exclude the cool core and
            // give the burning interface more weight than its exhaust.
            vec3 p=corner+(vec3(cell)+.5)*dx;
            float heat=max(0.,m.r-.298*m.g);
            float radiance=heat*heat*(.417+min(1.,.33*m.a))*smoothstep(-.049,.07,p.y);
            energy+=vec4(p,1.)*radiance;
            if(m.r>.011||m.a>.0001){
                lo=min(lo,cell.xz);
                hi=max(hi,cell.xz);
            }
        }
        gl_FragColor=vec4(lo,hi);
    #elif defined(PLANES)
        vec2 lo=vec2(CELLS),hi=vec2(-1.);
        for(int i=0;i<CELLS;i++){
            vec4 data=texelFetch(field,ivec2(i,pixel.y),0);
            lo=min(lo,data.xy);hi=max(hi,data.zw);
            energy+=texelFetch(moments,ivec2(i,pixel.y),0);
        }
        gl_FragColor=vec4(lo,hi);
    #else
        vec3 lo=vec3(grid),hi=vec3(-1.);
        for(int i=0;i<LEVELS;i++){
            energy+=texelFetch(moments,ivec2(0,i),0);
            vec4 slab=texelFetch(field,ivec2(0,i),0);
            if(slab.x>slab.z)continue;
            lo=min(lo,vec3(slab.x,i,slab.y));
            hi=max(hi,vec3(slab.z,i,slab.w));
        }
        energy=vec4(energy.xyz/max(.00001,energy.w),energy.w*dx*dx*dx);
        vec3 a=corner+dx*(lo-.51);
        vec3 b=corner+dx*(hi+1.51);
        // |noise| <= .5. For q.y = y - .61*(.066+.176*y),
        // y cannot exceed the positive root q.y = b.y.
        float top=(max(0.,b.y)+.61*.066)/(1.-.61*.176);
        vec3 reach=vec3(.729,.61,.692)*(.066+.176*top);
        gl_FragColor=vec4(pixel.x==0?a-reach:b+reach,1.);
    #endif
}
