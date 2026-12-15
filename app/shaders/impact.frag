varying vec4 tone;
varying vec3 cut;
varying vec2 uvLocal;
void main(){
    vec2 st=uvLocal;
    float ellipse=length(st);
    float shard=max(abs(st.x+.22*st.y),abs(st.y)-st.x*(cut.y-.5));
    float d=mix(ellipse,shard,cut.x);
    if(d>1.)discard;
    float edge=1.-smoothstep(.624,1.,d);
    float bounce=max(0.,st.y+.19)*(1.-cut.x)*cut.z;
    gl_FragColor=vec4(tone.rgb*(.785+.343*st.x+1.71*bounce),tone.a*edge);
}
