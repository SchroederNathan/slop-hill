uniform float phase;
uniform float chimney;
attribute vec4 params;
varying vec2 st;
varying float age;
varying float heat;
varying vec3 airLight;
varying float depth;
varying float size;
void main(){
    float life=params.w;
    #ifndef EMBER
        life=.242;
    #endif
    float t=time+phase;
    float start=floor(t*life+params.x);
    age=fract(t*life+params.x);
    float a=params.y*6.283+start*2.183;
    float r=params.z;
    float rot=a+age*(r-.5)*4.;
    vec3 drift=vec3(cos(a),0.,sin(a))*r;
    vec3 p=drift*.138;
    float scale=length(modelMatrix[0].xyz);
    vec2 wind=vec2(.362,-.147)+(.613*rain+.117*sin(t*2.33-4.51*age))*vec2(1.,-.431);
    #ifdef EMBER
        float sec=age/life;
        // Falling sparks slow in the rising column. Stretch them along the
        // projection of their velocity during a short exposure.
        float launch=1.679+.973*params.y;
        vec3 velocity=drift*.483+vec3(0.,launch,0.);
        vec3 bend=vec3(wind.x,-.372,wind.y);
        vec2 turn=vec2(sin(7.*sec+a),cos(6.*sec+a));
        p+=sec*velocity+sec*sec*bend;
        p.y+=.131;
        p.xz+=.137*sec*turn;
        velocity+=2.*sec*bend;
        velocity.xz+=.137*turn+.137*sec*vec2(7.*cos(7.*sec+a),-6.*sin(6.*sec+a));
        heat=smoothstep(.01,.167,age)*(1.-smoothstep(.51,1.,age));
        heat*=.727+.273*sin(t*17.+a*7.);
        heat*=1.-smoothstep(chimney-.43,chimney,p.y*scale);
        size=(.0031+.0072*r)*(.89+.212*sin(a+time*34.));
        vec2 motion=(mat3(viewMatrix)*velocity).xy;
        vec2 side=normalize(vec2(motion.y,-motion.x)+.000001);
        vec2 d=position.x*size*side+position.y*(.014+.004*params.y)*motion;
    #else
        p+=drift*(age*.577);
        p.y=.398+age*(6.23+1.244*r)-.871*age*age;
        p.xz+=wind*age*(2.337+4.596*age);
        p.xz+=age*(.281+.364*age)*vec2(sin(a+age*8.064),cos(a+6.*age));
        p.x+=.042+age*.351;
        heat=(.36+params.y*.64)*(1.-smoothstep(chimney-.57,chimney,p.y*scale));
        // These are constant across a puff. Stay just inside the
        // transparent intervals to allow for interpolation rounding.
        if(heat<.00098||age<=.0059||age>=.9531){
            gl_Position=vec4(2.,2.,2.,1.);
            return;
        }
        size=(.621+3.688*age)*(.793+r*.655);
        vec2 d=mat2(cos(rot),-sin(rot),sin(rot),cos(rot))*position.xy*size;
        vec3 centre=(modelMatrix*vec4(p,1.)).xyz;
        vec3 view=normalize(centre-cameraPosition);
        float phaseSun=pow(max(0.,dot(sunDir,view)),5.);
        float sunlight=sunTap(centre);
        airLight=vec3(.083,.094,.104)*skyGain;
        airLight+=sunTint*sunlight*(.045+.277*phaseSun);
        airLight+=vec3(.297,.076,.018)*exp(-10.1*age);
        airLight+=lightning*.32;
        if(flashOn>.5){
            vec3 rel=centre-flashOrigin;
            float spot=smoothstep(flashCone.x,flashCone.y,dot(normalize(rel),flashDir));
            airLight+=flashColour*torchShadow(centre)*spot*.061/(1.+.437*dot(rel,rel));
        }
    #endif
    vec4 pos=modelViewMatrix*vec4(p,1.);
    pos.xy+=d*scale;
    depth=-pos.z;
    size*=scale;
    gl_Position=projectionMatrix*pos;
    st=position.xy*2.;
}
