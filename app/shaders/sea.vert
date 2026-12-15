uniform vec2 tileOrigin;
varying vec3 positionWS;
varying vec3 waveNormal;
varying vec2 samplePoint;
varying float breaker;
void main(){
    vec2 seed=vec2(position.x,-position.y);
    vec2 q=tileOrigin+seed*(11.6+625.*pow(abs(seed),vec2(2.63)));
    float energy;
    vec2 slope;
    vec3 p=displacement(q,cameraPosition.xz,energy,slope);
    samplePoint=q;
    breaker=energy;
    positionWS=p;
    waveNormal=vec3(-slope.x,1.,-slope.y);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    gl_Position.z=min(gl_Position.z,.999993*gl_Position.w);
}
