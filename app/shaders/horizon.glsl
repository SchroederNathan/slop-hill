// Integrate the visible part of a cosine hemisphere in radial slices.
// Work in eye space to keep millimetre contacts sufficiently precise at
// both ends of town. Unproject the actual nearest depth texel centre.
uniform vec4 angularRay;
uniform vec2 clipDepth;
uniform int aoSlices;
vec3 cameraSurface(ivec2 at){
    at=clamp(at,ivec2(0),textureSize(sceneDepth,0)-ivec2(1));
    float z=texelFetch(sceneDepth,at,0).r;
    vec2 uv=(vec2(at)+.5)*pixel;
    vec2 slope=uv*angularRay.xy+angularRay.zw;
    return vec3(slope,-1.)/((1.-z)*clipDepth.x+clipDepth.y);
}
vec3 tangentAt(ivec2 at,ivec2 axis,vec3 p){
    vec3 a=cameraSurface(at+axis)-p;
    vec3 b=p-cameraSurface(at-axis);
    if(dot(a,a)<1.e-18)return b;
    if(dot(b,b)<1.e-18)return a;
    return abs(a.z)<abs(b.z)?a:b;
}
// The projected normal makes angle gamma with the eye direction.
// Integrate cos(theta-gamma)*sin(theta) between the two horizons.
// Subtracting the unobstructed integral avoids noise on tilted flats.
float missingLight(vec2 c,float x,float y){
    vec2 sine=vec2(y,-y);
    vec2 span=acos(-sine)-acos(clamp(c,-1.,1.));
    vec2 k=c*sqrt(max(vec2(0.),1.-c*c));
    vec2 hidden=.5*(x*c*c+sine*(span+k));
    return max(0.,hidden.x)+max(0.,hidden.y);
}
float horizon(vec3 centre,ivec2 sampleAt,vec3 view,vec3 n,float base){
    vec3 d=cameraSurface(sampleAt)-centre;
    float r2=dot(d,d);
    // Integer texel rounding changes the slice azimuth. Reject other
    // points on the local plane before they can raise a false horizon.
    float above=smoothstep(.00008,.00071+centre.z*centre.z*.000014,dot(d,n));
    float c=dot(d,view)*inversesqrt(max(.0000001,r2));
    float influence=(1.-smoothstep(.004,.49,r2))/(1.+r2*5.47);
    return base+max(0.,c-base-.013)*influence*above;
}
float obscurance(){
    ivec2 at=ivec2(gl_FragCoord.xy);
    vec3 centre=cameraSurface(at);
    vec3 view=normalize(-centre);
    vec3 dx=tangentAt(at,ivec2(1,0),centre);
    vec3 dy=tangentAt(at,ivec2(0,1),centre);
    vec3 n=cross(dx,dy);
    n*=inversesqrt(max(dot(n,n),1.e-26));
    float facing=clamp(dot(n,view),.0001,1.);
    float noise=fract(hash(gl_FragCoord.xy)+sampleOffset);
    float turn=PI/float(aoSlices);
    float theta=turn*noise;
    vec2 axis=vec2(cos(theta),sin(theta));
    mat2 next=mat2(cos(turn),sin(turn),-sin(turn),cos(turn));
    float radius=min(136.,.584/(-centre.z*angularRay.y*pixel.y));
    float jitter=fract(hash(gl_FragCoord.yx+31.883)+sampleOffset*7.);
    int steps=aoSlices+2;
    float blocked=0.;
    for(int i=0;i<4;i++){
        if(i>=aoSlices)break;
        vec3 slope=vec3(axis,0.);
        vec3 along=normalize(slope-view*dot(slope,view));
        float y=dot(n,along);
        float weight=length(vec2(facing,y));
        float sn=clamp(y/weight,-1.,1.);
        vec2 base=vec2(-sn,sn),hit=base;
        for(int j=0;j<6;j++){
            if(j>=steps)break;
            float k=(float(j)+jitter)/float(steps);
            float width=1.186+radius*k*k;
            ivec2 offset=ivec2(round(axis*width));
            hit=max(hit,vec2(horizon(centre,at+offset,view,n,base.x),
                             horizon(centre,at-offset,view,n,base.y)));
        }
        blocked+=weight*missingLight(hit,facing/weight,sn);
        jitter=fract(jitter+.61803);
        axis=next*axis;
    }
    return max(.173,1.-blocked*(1.311*ao/float(aoSlices)));
}
