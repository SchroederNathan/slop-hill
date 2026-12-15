varying vec2 local;
varying vec4 wet;
void main(){
    float d=length(local);
    float t=wet.x;
    // The positive and negative slopes travel together. A smaller
    // secondary crest remains behind the advancing wave front.
    float delta=(d-wet.y)/(.015+.026*t);
    float edge=delta*exp(-delta*delta);
    float trail=delta+2.83;
    edge+=.43*trail*exp(-trail*trail);
    vec2 slope=local*(wet.z*edge/max(.0003,d));
    // Split the two signed components. UNORM additive blending works
    // on mobile even without renderable floating point textures.
    gl_FragColor=max(vec4(slope,-slope),vec4(0.));
}
