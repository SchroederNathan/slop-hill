// Integrate the visible part of a cosine hemisphere in radial slices.
// Work in eye space to keep millimetre contacts sufficiently precise at
// both ends of town. Unproject the actual nearest depth texel centre.
uniform vec4 angularRay;
uniform vec2 clipDepth;
uniform int aoSlices;
#ifdef CONTACT_FIELD
uniform sampler2D sceneDepth;
uniform vec2 pixel;
uniform float sampleOffset;
uniform float ao;
vec2 encodedNormal=vec2(.5);
vec4 joins=vec4(0.);
#endif
vec3 cameraSurface(ivec2 at,bool offset){
    at=clamp(at,ivec2(0),textureSize(sceneDepth,0)-ivec2(1));
    float z=texelFetch(sceneDepth,at,0).r;
    vec2 uv=(vec2(at)+.5)*pixel;
    vec2 slope=uv*angularRay.xy+angularRay.zw;
    vec3 ray=vec3(slope,-1.);
    float inverseDepth=(1.-z)*clipDepth.x+clipDepth.y;
    // A shared reciprocal suffices along a horizon ray. Keep the direct
    // division for centre and tangent texels: they determine which side
    // of a one-pixel discontinuity owns the surface normal.
    return offset?ray*(1./inverseDepth):ray/inverseDepth;
}
vec3 cameraSurface(ivec2 at){
    return cameraSurface(at,false);
}
vec3 tangentAt(vec3 a,vec3 b){
    if(dot(a,a)<1.e-18)return b;
    if(dot(b,b)<1.e-18)return a;
    return abs(a.z)<abs(b.z)?a:b;
}
// The projected normal makes angle gamma with the eye direction.
// Integrate cos(theta-gamma)*sin(theta) between the two horizons.
// Subtracting the unobstructed integral avoids noise on tilted flats.
float missingLight(vec2 c,float x,float y){
    vec2 sine=vec2(y,-y);
    vec2 span=.5*PI+asin(y)*vec2(1.,-1.)-acos(clamp(c,-1.,1.));
    vec2 k=c*sqrt(max(vec2(0.),1.-c*c));
    vec2 hidden=.5*(x*c*c+sine*(span+k));
    return max(0.,hidden.x)+max(0.,hidden.y);
}
float horizon(vec3 centre,ivec2 sampleAt,vec3 view,vec3 n,float base){
    vec3 d=cameraSurface(sampleAt,true)-centre;
    float r2=dot(d,d);
    // Integer texel rounding changes the slice azimuth. Reject other
    // points on the local plane before they can raise a false horizon.
    float above=smoothstep(.00008,.00071+centre.z*centre.z*.000014,dot(d,n));
    float c=dot(d,view)*inversesqrt(max(.0000001,r2));
    float influence=(1.-smoothstep(.004,.49,r2))/(1.+r2*5.47);
    return max(0.,c-base-.013)*influence*above;
}
float obscurance(){
    ivec2 at=ivec2(gl_FragCoord.xy);
    vec3 centre=cameraSurface(at);
    #ifdef CONTACT_FIELD
    // The final grade fades the field out at 42 m. Keep a guard for
    // reconstruction error and the neighbours of the last visible pixel.
    if(dot(centre,centre)>43.*43.)return 1.;
    #endif
    vec3 view=normalize(-centre);
    vec3 left=centre-cameraSurface(at-ivec2(1,0));
    vec3 right=cameraSurface(at+ivec2(1,0))-centre;
    vec3 bottom=centre-cameraSurface(at-ivec2(0,1));
    vec3 top=cameraSurface(at+ivec2(0,1))-centre;
    vec3 dx=tangentAt(right,left),dy=tangentAt(top,bottom);
    // On a one-pixel wire both taps can hit the distant background.
    // Require a continuous wire along the other axis and a common
    // background behind it. A corner can have a genuine steep slope.
    vec2 stepSize=-centre.z*angularRay.xy*pixel;
    if(min(left.z,-right.z)>stepSize.x*16.&&abs(left.z+right.z)<stepSize.x*.25&&
       max(abs(bottom.z),abs(top.z))<stepSize.y)dx=vec3(stepSize.x,0.,0.);
    if(min(bottom.z,-top.z)>stepSize.y*16.&&abs(bottom.z+top.z)<stepSize.y*.25&&
       max(abs(left.z),abs(right.z))<stepSize.x)dy=vec3(0.,stepSize.y,0.);
    vec3 n=cross(dx,dy);
    n*=inversesqrt(max(dot(n,n),1.e-26));
    float facing=clamp(dot(n,view),.0001,1.);
    #ifdef CONTACT_FIELD
    // Measure departures from the tangent plane.
    // A sloping street can be continuous even with a large depth change.
    vec4 error=abs(vec4(dot(n,left),dot(n,right),dot(n,bottom),dot(n,top)));
    float tolerance=.00023-.00017*centre.z+centre.z*centre.z*.000007;
    joins=1.-smoothstep(vec4(.24*tolerance),vec4(tolerance),error);
    encodedNormal=.5+.5*n.xy*inversesqrt(2.+2.*max(0.,n.z));
    // Nearby pixels integrate complementary angles. Take an extra slice
    // where only one or two neighbours lie on the same surface.
    int slices=dot(joins,vec4(1.))<2.99?3:2;
    // Each 3x3 neighbourhood covers all nine angle/radius pairs.
    // Seven is coprime to twelve, so the radius also visits every
    // phase before the temporal jitter repeats.
    int phase=int(sampleOffset*12.+.5);
    float noise=float(((2*at.x+at.y+1)*4+phase)%12)/12.;
    float jitter=float((at.x*4+2+phase*7)%12)/12.;
    #else
    int slices=aoSlices;
    float noise=fract(hash(gl_FragCoord.xy)+sampleOffset);
    float jitter=fract(hash(gl_FragCoord.yx+31.883)+sampleOffset*7.);
    #endif
    float turn=PI/float(slices);
    float theta=turn*noise;
    vec2 axis=vec2(cos(theta),sin(theta));
    #ifdef CONTACT_FIELD
    // Only quarter and sixth turns occur in the shared field.
    mat2 next=slices==2?mat2(0.,1.,-1.,0.):mat2(.5,.8660254,-.8660254,.5);
    #else
    mat2 next=mat2(cos(turn),sin(turn),-sin(turn),cos(turn));
    #endif
    float radius=min(136.,.584/(-centre.z*angularRay.y*pixel.y));
    int steps=aoSlices+2;
    float blocked=0.;
    for(int i=0;i<4;i++){
        if(i>=slices)break;
        vec3 slope=vec3(axis,0.);
        vec3 along=normalize(slope-view*dot(slope,view));
        float y=dot(n,along);
        float weight=length(vec2(facing,y));
        float sn=clamp(y/weight,-1.,1.);
        // Only the largest rise above the tangent contributes. Add the
        // common tangent once per side after considering all the taps.
        vec2 base=vec2(-sn,sn),hit=vec2(0.);
        for(int j=0;j<6;j++){
            if(j>=steps)break;
            float k=(float(j)+jitter)/float(steps);
            float width=1.186+radius*k*k;
            ivec2 offset=ivec2(round(axis*width));
            hit=max(hit,vec2(horizon(centre,at+offset,view,n,base.x),
                             horizon(centre,at-offset,view,n,base.y)));
        }
        // At the two tangent angles the missing integral is exactly
        // zero. Skip its inverse trigonometry on unobstructed slices.
        if(hit.x+hit.y>0.)blocked+=weight*missingLight(hit+base,facing/weight,sn);
        jitter=fract(jitter+.61803);
        axis=next*axis;
    }
    return max(.173,1.-blocked*(1.311*ao/float(slices)));
}
#ifdef CONTACT_FIELD
void main(){
    float visibility=obscurance();
    // Four two-bit links and an equal-area normal. Give faint contact
    // shadows extra precision in the remaining byte.
    float links=dot(floor(joins*3.+.5),vec4(1.,4.,16.,64.))/255.;
    gl_FragColor=vec4(sqrt(1.-visibility),links,encodedNormal);
}
#endif
