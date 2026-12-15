// Horizontal slices of the fire packed into one WebGL render target.
// Linear filtering covers XZ. Interpolate the two adjacent heights by hand
// so no tap can leak from another tile.
const int tileSide=CELLS;
const ivec3 grid=ivec3(CELLS,LEVELS,CELLS);
const ivec2 layoutSize=ivec2(CELLS*COLS,CELLS*(LEVELS/COLS));
const vec3 extent=vec3(1.344,2.24,1.344);
const vec3 corner=vec3(-.57,-.155,-.672);
const float dx=1.344/float(CELLS);
ivec2 tileOf(int y){return tileSide*ivec2(y%COLS,y/COLS);}
ivec2 at(ivec3 c){
    c=clamp(c,ivec3(0),grid-1);
    return tileOf(c.y)+c.xz;
}
ivec3 cellOf(ivec2 frag){
    ivec2 p=frag/tileSide;
    return ivec3(frag.x%tileSide,p.x+p.y*COLS,frag.y%tileSide);
}
vec4 trilinear(sampler2D field,vec3 xyz){
    vec3 p=clamp(xyz,vec3(.5),vec3(grid)-.501);
    int y=int(p.y-.5);
    vec2 a=(p.xz+vec2(tileOf(y)))/vec2(layoutSize);
    vec2 b=(p.xz+vec2(tileOf(y+1)))/vec2(layoutSize);
    return mix(textureLod(field,a,0.),textureLod(field,b,0.),fract(p.y-.5));
}
