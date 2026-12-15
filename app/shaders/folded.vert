attribute vec4 keel;
attribute vec4 card;
uniform vec3 eye;
uniform vec3 wick;
uniform sampler2D slopes;
uniform vec3 sheet;
varying float flicker;
varying vec2 local;
#ifndef GLOW
#ifndef SPILL
attribute float kind;
varying float paper;
varying vec3 nWorld;
varying vec3 pWorld;
varying vec3 printed;
varying vec3 model;
#endif
#endif
void main(){
    // Sample the actual displacement at the keel. A slope filtered to the
    // width of the boat drives roll and pitch instead of deforming the paper.
    vec2 q=keel.xy;
    float size=keel.z;
    vec2 slope;
    float energy;
    vec3 p=displacement(q,eye.xz,energy,slope);
    #ifdef SPECTRUM
    slope+=energy*textureLod(slopes,q/PATCH,.74).xy;
    #endif
    float t=card.w+time;
    vec3 up=normalize(vec3(-slope.x+.027*cos(3.17*t),1.,-slope.y+.043*sin(2.164*t)));
    vec3 forward=vec3(sin(keel.w),0.,cos(keel.w));
    vec3 right=normalize(cross(up,forward));
    mat3 orient=mat3(right,up,cross(right,up));
    float offset=1.-card.x;
    p.y-=offset*.294;
    flicker=card.x*(.851+.087*sin(14.68*t)+.067*cos(24.67*t)+.084*cos(8.56*t)+.076*sin(34.378*t));
    vec3 light=p+orient*wick*size;
    #ifdef SPILL
        vec2 offsetXZ=position.xy*size*1.172;
        gl_Position=vec4((light.xz+offsetXZ-sheet.xy)*sheet.z,0.,1.);
        local=position.xy;
    #else
      #ifdef GLOW
        float d=distance(cameraPosition,light);
        float radius=size*(.226+.00537*min(84.,d));
        local=position.xy;
        vec4 c=viewMatrix*vec4(light,1.);
        c.xy+=local*radius;
        gl_Position=projectionMatrix*c;
      #else
        model=position;
        if(kind>5.5){
            float tip=max(0.,model.y-.097);
            model.y+=tip*(flicker*.74-.591);
            float bend=smoothstep(.097,.173,model.y);
            model.x+=tip*tip*(2.71+1.68*sin(11.*t+model.y*76.));
            model.z-=tip*tip*1.947+.0037*bend*sin(12.7*t+model.y*105.);
        }
        pWorld=p+orient*model*size;
        nWorld=orient*normal;
        paper=kind;
        local=uv;
        printed=vec3(mod(card.y,20.),floor(card.y/20.),card.z);
        gl_Position=projectionMatrix*viewMatrix*vec4(pWorld,1.);
      #endif
    #endif
}
