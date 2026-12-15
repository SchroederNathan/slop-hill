// Reduce along Z, X and finally Y, leaving two XYZ coordinates on
// the GPU. A cool cell can still emit blue light if it has fresh fuel.
// Include a cell on each side for interpolation, then the largest
// displacement caused by the subcell curl in combustion.frag.
uniform sampler2D field;
void main(){
    ivec2 pixel=ivec2(gl_FragCoord.xy);
    #ifdef ROWS
        ivec2 lo=ivec2(CELLS),hi=ivec2(-1);
        for(int i=0;i<CELLS;i++){
            ivec3 cell=ivec3(pixel,i);
            vec4 m=texelFetch(field,at(cell),0);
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
        }
        gl_FragColor=vec4(lo,hi);
    #else
        vec3 lo=vec3(grid),hi=vec3(-1.);
        for(int i=0;i<LEVELS;i++){
            vec4 slab=texelFetch(field,ivec2(0,i),0);
            if(slab.x>slab.z)continue;
            lo=min(lo,vec3(slab.x,i,slab.y));
            hi=max(hi,vec3(slab.z,i,slab.w));
        }
        vec3 a=corner+dx*(lo-.51);
        vec3 b=corner+dx*(hi+1.51);
        // |noise| <= .5. For q.y = y - .61*(.066+.176*y),
        // y cannot exceed the positive root q.y = b.y.
        float top=(max(0.,b.y)+.61*.066)/(1.-.61*.176);
        vec3 reach=vec3(.729,.61,.692)*(.066+.176*top);
        gl_FragColor=vec4(pixel.x==0?a-reach:b+reach,1.);
    #endif
}
