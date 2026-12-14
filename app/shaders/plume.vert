uniform float time;
uniform float phase;
attribute vec4 params;
varying vec2 st;
varying float age;
varying float heat;
void main(){
    float life=params.w;
    float t=time+phase;
    age=fract(t*life+params.x);
    float a=params.y*6.283;
    float r=params.z;
    float rot=a+age*(r-.5)*4.;
    vec3 drift=vec3(cos(a),0.,sin(a))*r;
    vec3 p=drift*.138;
    #ifdef EMBER
        float sec=age/life;
        p+=drift*.66*sec;
        p.y=.128+sec*(2.063+.531*params.y)-.254*sec*sec;
        p.x+=.517*sec*sec+.137*sec*sin(7.*sec+a);
        p.z+=.11*sec*cos(6.*sec+a);
        heat=smoothstep(.0,.137,age)*(1.-smoothstep(.55,1.,age));
        heat*=.57+.43*sin(t*17.+a*7.);
        float size=(.0036+.0084*r)*(.89+.212*sin(a+time*34.));
        vec2 d=position.xy*vec2(size,size*(2.+2.*params.y));
        d.x+=position.y*size*.71*sin(a+time*6.);
    #else
        p+=drift*(age*.56);
        p.y=.54+age*(4.124+2.61*r);
        p.x+=.045+age*(1.64+1.721*age)+r*age*.471*sin(a+age*8.);
        p.z+=age*age*1.128+.37*age*cos(a+age*6.);
        heat=.38+params.y*.62;
        float size=(.78+3.13*age)*(.78+r*.68);
        vec2 d=mat2(cos(rot),-sin(rot),sin(rot),cos(rot))*position.xy*size;
    #endif
    vec4 pos=modelViewMatrix*vec4(p,1.);
    pos.xy+=d*length(modelMatrix[0].xyz);
    gl_Position=projectionMatrix*pos;
    st=position.xy*2.;
}
