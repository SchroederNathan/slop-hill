attribute vec4 mark;
uniform float time;
uniform vec3 ringArea;
varying vec2 local;
varying vec4 wet;
void main(){
    gl_Position=vec4(0.,0.,2.,1.);
    float t=time-mark.z;
    if(t<=0.||t>.994)return;
    float r=.054+.723*t-.109*t*t;
    local=position.xy*((.162+r)*2.);
    vec2 uv=(mark.xy+local-ringArea.xy)*ringArea.z;
    gl_Position=vec4(2.*uv,0.,1.);
    float fade=smoothstep(.0,.029,t)*(1.-smoothstep(.079,.994,t));
    wet=vec4(t+.37,r,mark.w*fade,0.);
}
