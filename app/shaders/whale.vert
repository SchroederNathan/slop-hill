attribute vec4 anatomy;
uniform mat4 spine[19];
uniform vec2 pectorals;
varying vec3 ws;
varying vec3 sn;
varying vec3 hide;
varying vec4 marks;
void main(){
    vec3 q=position;
    vec3 n=normal;
    float bone=clamp(3.-2.*q.x,0.,18.);
    if(abs(anatomy.y)>.0001){
        float side=sign(anatomy.y);
        float angle=anatomy.y*(side<0.?pectorals.x:pectorals.y);
        float c=cos(angle),s=sin(angle);
        mat2 joint=mat2(c,s,-s,c);
        vec2 fulcrum=vec2(-.382,side*1.197);
        q.yz=joint*(q.yz-fulcrum)+fulcrum;
        n.yz=joint*n.yz;
        bone=1.13;
    }
    int index=int(min(bone,17.));
    float weight=bone-float(index);
    mat4 skin=spine[index]*(1.-weight)+spine[index+1]*weight;
    ws=(skin*vec4(q,1.)).xyz;
    sn=normalize(mat3(skin)*n);
    hide=position;
    marks=anatomy;
    gl_Position=projectionMatrix*viewMatrix*vec4(ws,1.);
}
