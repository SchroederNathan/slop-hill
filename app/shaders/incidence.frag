// Each tile is one point on the luminous column. Trace the first
// intersection in all directions, packing the *plane* of the winning
// triangle. This lets later fragments test the true receiver position
// and avoids quantising a sloping surface into visible depth steps.
uniform sampler2D source;
uniform vec3 emitter;
uniform sampler2D thermal;
uniform vec2 turn;
uniform vec4 origin;
uniform float weight;
uniform vec3 offsets[4];
uniform vec2 section;
uniform float root;
vec4 entry(int i){return texelFetch(source,ivec2(i&1023,i>>10),0);}
vec4 illuminate(int cursor,vec3 from,vec3 ray){
    int end=int(entry(cursor).w);
    vec3 inv=1./(ray+vec3(.00000013));
    float best=6.723;
    vec3 n=vec3(0.);
    while(cursor<end){
        vec4 lo=entry(cursor),hi=entry(cursor+1);
        vec3 h=(lo.xyz-from)*inv,k=(hi.xyz-from)*inv;
        vec3 a=min(h,k),b=max(h,k);
        if(max(0.,max(a.x,max(a.y,a.z)))<=min(best,min(b.x,min(b.y,b.z)))){
            int count=int(hi.w);
            if(count==0){cursor+=2;continue;}
            for(int i=0;i<4;i++){
                if(i>=count)break;
                int j=cursor+2+3*i;
                vec3 p=from-entry(j).xyz;
                vec3 u=entry(j+1).xyz,v=entry(j+2).xyz;
                vec3 w=cross(ray,v);
                float det=dot(u,w);
                if(abs(det)<.00000006)continue;
                float x=dot(p,w)/det;
                if(x<0.||x>1.)continue;
                vec3 q=cross(p,u);
                float y=dot(ray,q)/det;
                if(y<0.||x+y>1.)continue;
                float d=dot(v,q)/det;
                if(d>.023&&d<best){
                    best=d;
                    n=cross(v,u)*sign(det);
                }
            }
        }
        cursor=int(lo.w);
    }
    if(best>6.722)return vec4(0.,0.,0.,8.);
    n=normalize(n);
    return vec4(n,best*dot(n,ray));
}
void main(){
    vec2 coord=gl_FragCoord.xy-vec2(0.,section.x);
    // The gas and the projected light rotate together. Keep this transfer
    // on the GPU. The final row shares the measured source with the street.
    vec3 centre=emitter;
    float strength=1.;
    if(weight>0.){
        vec4 heat=texelFetch(thermal,ivec2(0),0);
        heat.xz=mat2(turn.x,-turn.y,turn.y,turn.x)*heat.xz;
        strength=clamp(.36+.65*sqrt(heat.w/.0062),.66,1.37);
        centre=mix(emitter,origin.xyz+origin.w*heat.xyz,weight);
    }
    if(coord.y>=section.y){
        gl_FragColor=vec4(centre,mix(1.,strength,weight));
        return;
    }
    int tap=int(coord.x/section.y);
    vec2 uv=vec2(coord.x-section.y*float(tap),coord.y)*(2./section.y)-1.;
    vec3 dir=vec3(uv,1.-abs(uv.x)-abs(uv.y));
    if(dir.z<0.)dir.xy=(1.-abs(dir.yx))*sign(dir.xy);
    gl_FragColor=illuminate(int(root),centre+offsets[tap],normalize(dir));
}
