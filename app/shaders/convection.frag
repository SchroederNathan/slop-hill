// The two transported fields are air velocity (m/s) and the local
// mixture (sensible heat, unburnt gas, soot, reaction rate). Buoyancy
// accelerates the gases. The following pressure solve enforces continuity.
precision highp sampler3D;
uniform sampler3D eddies;
uniform sampler2D velocity;
uniform sampler2D mixture;
uniform float t;
uniform float stepTime;
uniform float gust;
uniform int initial;
layout(location=1) out vec4 species;
float turbulence(vec3 p){return textureLod(eddies,p*(1./64.),0.).r-.5;}
float sat(float x){return clamp(x,0.,1.);}
void main(){
    ivec2 screen=ivec2(gl_FragCoord.xy);
    vec3 q=vec3(cellOf(screen))+.5;
    vec3 p=corner+q*dx;
    float y=max(0.,p.y);
    float dt=stepTime;
    vec3 vel=texelFetch(velocity,screen,0).xyz;
    // Midpoint backtrace. The last half cell is clean inflow from below.
    vec3 mid=trilinear(velocity,q-vel*(.5*dt/dx)).xyz;
    vec3 source=q-mid*(dt/dx);
    vec4 air=trilinear(velocity,source);
    vec4 gas=trilinear(mixture,source);
    vec2 wind=vec2(.278+.115*sin(t*2.327)+.42*gust,-.093+.051*sin(t*2.718)-.18*gust);
    vec3 s=p*vec3(4.81,3.813,4.81)+vec3(-.61*t,-4.173*t,.22*t);
    vec3 spin=vec3(turbulence(s),turbulence(s.yzx+6.137),turbulence(s.zxy-11.34));
    float fine=turbulence(s*2.46+vec3(.3,-.683,.07)*t);
    vec2 drift=wind*y*y*.512;
    float bed=1.-smoothstep(.139,.211,length(p.xz));
    float jet=turbulence(vec3(14.*p.xz,t*4.813))+.51*fine+.24*spin.y;
    float feed=bed*smoothstep(.017,.168,jet)*smoothstep(-.141,-.073,p.y)*(1.-smoothstep(.004,.084,y));
    if(initial!=0){
        // Warm start so the first presented frame already has rising gas.
        vec2 from=p.xz-drift+spin.xz*(.033+.19*y);
        float column=1.-smoothstep(.057,.211,length(from)+y*.074+fine*.089);
        float heat=column*sat(1.146-.918*y+.224*spin.y);
        gas=vec4(heat,.782*heat*heat,.16*column,.83*heat);
        air=vec4(wind.x*y,column*(1.76+spin.y),wind.y*y,0.);
    }
    float fuel=gas.g;
    float temp=gas.r;
    float soot=gas.b;
    // The interface with fresh air burns faster than the oxygen-poor core.
    float oxygen=1.-.73*smoothstep(.22,.84,fuel);
    float rate=oxygen*smoothstep(.061,.38,temp+.43*fuel)*min(3.91,8.26*fuel);
    float used=min(fuel,rate*dt);
    fuel=max(0.,fuel-used);
    // Compensate for the stronger numerical mixing on the coarser mesh.
    float coarse=clamp((dx-.028)*59.52,0.,1.);
    temp=max(0.,temp+used*(1.018+.177*coarse)-dt*(.91+1.511*temp));
    soot=sat(soot+used*(.233+.217*coarse+.274*(1.-oxygen))-dt*(.267*soot+.006));
    temp=mix(temp,.842+jet*.154,feed);
    fuel=mix(fuel,1.,feed);
    temp+=bed*.103*(1.-smoothstep(-.02,.173,p.y))*dt;
    // Curl the rising air around adjacent hot and cold parcels. A slow
    // crosswind takes over once the smoke gets clear of the stove.
    float lift=sat(temp+fuel*.819+soot);
    vec3 v=air.xyz;
    vec2 goal=wind*smoothstep(.04,1.29,y)-p.xz*lift*1.673;
    v.xz=mix(v.xz,goal,dt*3.11)+spin.xz*dt*(3.133+lift*11.36);
    v.y+=dt*(9.92*temp+1.753*soot+spin.y*7.117-2.02*v.y-.549*v.y*abs(v.y));
    v.y=mix(v.y,.734+.162*coarse+.94*jet,feed);
    v.xz+=dt*lift*vec2(-p.z,p.x)*sin(7.*t-4.*y)*9.12;
    v=clamp(v,vec3(-1.1,-.63,-1.1),vec3(1.57,3.27,1.1));
    float edge=min(min(min(q.x,q.z),min(float(CELLS)-q.x,float(CELLS)-q.z)),q.y);
    float inlet=smoothstep(.52,3.86,edge);
    gl_FragColor=vec4(v*inlet,0.);
    species=vec4(temp,fuel,soot,used/dt)*inlet;
}
