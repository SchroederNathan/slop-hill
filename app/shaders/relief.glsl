// A measured height field sits in the fourth channel of each normal map.
// Intersect the view ray in texture space, then send a ray back toward
// the sun or torch. Use the flat derivatives for filtering on both sides
// of a depth discontinuity.
#if !defined(SALVAGE) && !defined(WINDOW)
uniform float reliefQuality;
const vec2 heights[RELIEF_COUNT]=vec2[](RELIEF_SCALES);

float heightAt(vec2 uv,float layer,float level){
    return clamp((textureLod(normalMaps,vec3(uv,layer),level).a*255.-63.)/192.,0.,1.);
}
float heightShadow(vec2 hit,float height,mat3 basis,vec3 worldRay,float scale,float layer,float level){
    vec3 light=worldRay*basis;
    if(light.z<.046||height>.958)return 1.;
    vec2 extent=light.xy*scale/max(.139,light.z);
    float block=0.;
    // The samples are denser at the origin. Let the penumbra grow
    // as the ray travels further away from the shading point.
    for(int i=1;i<=7;i++){
        float section=float(i)/7.;
        float dz=(1.-height)*section*(.377+.623*section);
        float h=heightAt(hit+extent*dz,layer,level);
        block=max(block,(h-height-dz-.023)/(.039+.159*dz));
    }
    return 1.-.84*smoothstep(.023,.983,block);
}
vec3 traceHeight(inout vec2 uv,vec2 dx,vec2 dy,vec3 p,vec3 n,vec3 eye,float layer){
    vec3 a=dFdx(p),b=dFdy(p);
    if(layer>=float(RELIEF_COUNT)||mirrorPass>.5||reliefQuality==0.)return vec3(1.);
    vec2 field=heights[int(layer)];
    float area=dx.x*dy.y-dx.y*dy.x;
    float longest=max(dot(dx,dx),dot(dy,dy));
    if(abs(area)<1.e-13||longest<1.e-19)return vec3(1.);
    float major=sqrt(longest),minor=abs(area)/major;
    float span=field.x/sqrt(major*minor);
    float weight=smoothstep(.602,2.77,span)*smoothstep(.031,.213,dot(n,eye));
    if(weight<.012)return vec3(1.);
    vec3 u=normalize((a*dy.y-b*dx.y)*sign(area));
    vec3 v=normalize((b*dx.x-a*dy.x)*sign(area));
    mat3 basis=mat3(u,v,n);
    vec3 local=eye*basis;
    float scale=field.x*weight;
    vec2 extent=local.xy*scale/max(.18,local.z);
    float dim=float(textureSize(normalMaps,0).x);
    float level=max(0.,log2(max(major*.416,minor*.888)*dim));
    float travel=length(extent)*dim*exp2(-level);
    float height;
    if(travel<1.27||reliefQuality<.7){
        height=heightAt(uv,layer,level);
        uv+=extent*(height-field.y);
    }else{
        int steps=int(clamp(5.+travel*.84,6.,17.)*reliefQuality);
        float stepZ=1./float(steps);
        vec2 begin=uv+extent*(1.-field.y);
        float above=1.,old=1.-heightAt(begin,layer,level);
        float below=0.,gap=0.;
        for(int i=1;i<=27;i++){
            below=1.-float(i)*stepZ;
            gap=below-heightAt(begin-extent*(1.-below),layer,level);
            if(gap<=0.||i==steps)break;
            old=gap;above=below;
        }
        // Refine the last segment. The secant avoids visible slices
        // under raking light, especially when moving along a brick wall.
        height=mix(below,above,clamp(-gap/max(.00001,old-gap),0.,1.));
        float err=height-heightAt(uv+extent*(height-field.y),layer,level);
        if(err>0.){above=height;old=err;}else{below=height;gap=err;}
        height=mix(below,above,clamp(-gap/max(.00001,old-gap),0.,1.));
        uv+=extent*(height-field.y);
    }
    float solar=1.,beam=1.;
    if(reliefQuality>=.7){
        solar=heightShadow(uv,height,basis,sunDir,scale,layer,level);
        if(flashOn>.5){
            vec3 light=normalize(flashOrigin-p);
            if(dot(-light,flashDir)>flashCone.x)beam=heightShadow(uv,height,basis,light,scale,layer,level);
        }
    }
    return mix(vec3(1.),vec3(solar,beam,1.-.42*max(0.,field.y-height)),weight);
}
#endif
