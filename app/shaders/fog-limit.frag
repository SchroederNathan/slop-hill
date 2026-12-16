// The final resolve filters neighbouring rays. Include all blocks that
// overlap the two-cell width of that filter, even on fractional grids.
uniform vec2 fogGrid;
uniform sampler2D fogDepth;
uniform sampler2D fogBlocks;
void main(){
    vec2 cell=floor(gl_FragCoord.xy);
    vec2 scale=vec2(textureSize(fogDepth,0))/(fogGrid*4.);
    ivec2 start=max(ivec2(0),ivec2(floor((cell-.5)*scale-.0005)));
    ivec2 end=min(textureSize(fogBlocks,0),ivec2(ceil((cell+1.5)*scale+.0005)));
    float farthest=0.;
    for(int y=start.y;y<end.y;y++){
        float row=0.;
        for(int x=start.x;x<end.x;x++)row=max(row,texelFetch(fogBlocks,ivec2(x,y),0).r);
        farthest=max(farthest,row);
    }
    gl_FragColor=vec4(farthest);
}
