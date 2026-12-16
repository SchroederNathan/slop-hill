// Reduce a 4x4 block of scene depth to a conservative last fog layer.
// For a fixed depth the farthest point is at one of the four corners.
// Projecting the maximum depth there also covers every nearer pixel.
uniform sampler2D fogDepth;
uniform vec3 fogEye;
uniform mat4 fogVP;
uniform float fogReach;
float distanceSquared(vec2 uv,float z){
    vec4 q=fogVP*vec4(uv*2.-1.,z*2.-1.,1.);
    vec3 d=q.xyz/q.w-fogEye;
    return dot(d,d);
}
void main(){
    ivec2 size=textureSize(fogDepth,0);
    ivec2 start=ivec2(gl_FragCoord.xy)*4;
    float z=0.;
    for(int y=0;y<4;y++){
        float row=0.;
        for(int x=0;x<4;x++){
            ivec2 pixel=min(size-1,start+ivec2(x,y));
            row=max(row,texelFetch(fogDepth,pixel,0).r);
        }
        z=max(z,row);
    }
    vec2 a=vec2(start)/vec2(size);
    vec2 b=vec2(min(size,start+4))/vec2(size);
    float d1=max(distanceSquared(a,z),distanceSquared(b,z));
    float d2=max(distanceSquared(vec2(a.x,b.y),z),distanceSquared(vec2(b.x,a.y),z));
    float farthest=sqrt(max(d1,d2));
    float layer=ceil(64.*sqrt(min(1.,farthest/fogReach)));
    gl_FragColor=vec4(layer/255.);
}
