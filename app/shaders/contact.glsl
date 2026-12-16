// Reconstruct only the shadow term. Colour, normal maps, fine surface
// detail and the camera history are never filtered with this kernel.
uniform sampler2D contactField;
vec4 contactAt(ivec2 at){
    vec4 tap=texelFetch(contactField,clamp(at,ivec2(0),textureSize(contactField,0)-1),0);
    tap.x=1.-tap.x*tap.x;
    return tap;
}
vec4 links(vec4 tap){
    return vec4((ivec4(tap.y*255.+.5)>>ivec4(0,2,4,6))&3)/3.;
}
float aligned(vec4 c,vec4 neighbour){
    vec2 d=c.zw-neighbour.zw;
    return 1.-smoothstep(.00006,.013824,dot(d,d));
}
float obscurance(){
    ivec2 q=ivec2(gl_FragCoord.xy);
    vec4 c=contactAt(q);
    vec4 left=contactAt(q+ivec2(-1,0)),right=contactAt(q+ivec2(1,0));
    vec4 bottom=contactAt(q+ivec2(0,-1)),top=contactAt(q+ivec2(0,1));
    vec4 l=links(left),r=links(right),b=links(bottom),t=links(top);
    // Require agreement in both directions. A foreground wire must not
    // donate its shadow to an unrelated wall on the far side of a gap.
    vec4 weight=links(c)*vec4(l.y,r.x,b.w,t.z)
        *vec4(aligned(c,left),aligned(c,right),aligned(c,bottom),aligned(c,top));
    float adjacent=dot(weight,vec4(1.));
    float centre=1.+1.37*(1.-smoothstep(1.,3.94,adjacent));
    float sum=c.x*centre+dot(weight,vec4(left.x,right.x,bottom.x,top.x));
    vec4 lb=contactAt(q+ivec2(-1,-1)),lt=contactAt(q+ivec2(-1,1));
    vec4 rb=contactAt(q+ivec2(1,-1)),rt=contactAt(q+ivec2(1,1));
    vec4 dl=links(lb),ul=links(lt),dr=links(rb),ur=links(rt);
    // A diagonal can contribute only along a connected two-edge path.
    vec4 viaX=weight.xxyy*vec4(l.z,l.w,r.z,r.w)*vec4(dl.w,ul.z,dr.w,ur.z);
    vec4 viaY=weight.zwzw*vec4(b.x,t.x,b.y,t.y)*vec4(dl.y,ul.y,dr.x,ur.x);
    vec4 side=.328*(viaX+viaY)*vec4(aligned(c,lb),aligned(c,lt),aligned(c,rb),aligned(c,rt));
    sum+=dot(side,vec4(lb.x,lt.x,rb.x,rt.x));
    return sum/(centre+adjacent+dot(side,vec4(1.)));
}
