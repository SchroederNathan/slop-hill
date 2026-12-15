varying vec4 sheet;
varying vec3 ws;
void main(){
    float t=sheet.w;
    if(t<0.||t>.793||ws.y< -1.793||mirrorPass>.5&&ws.y< -1.168)discard;
    vec2 u=vec2(sheet.x*1.831,(t-time*.307)*1.81);
    vec3 breakUp=texture(grainMap,u*vec2(.427,1.17)).rgb;
    vec2 narrow=vec2(u.x+breakUp.b*.117,u.y);
    vec3 strand=texture(grainMap,narrow*vec2(3.293,.668)).rgb;
    vec3 small=texture(grainMap,narrow*vec2(9.81,1.271)).rgb;
    float value=.515*strand.r+.297*breakUp.g+.188*small.g;
    float crop=2.34*abs(.5-sheet.x/6.07);
    float loss=t/sqrt(sheet.z);
    float broken=smoothstep(.329,.543,value-.337*loss+.049*crop);
    float power=sheet.y*(1.-smoothstep(.038,.694,loss))*broken;
    if(power<.015)discard;
    vec3 d=normalize(cameraPosition-ws);
    vec3 n=normalize(cross(dFdx(ws),dFdy(ws)));
    float spec=pow(saturate(abs(dot(normalize(d+sunDir),normalize(n+.33*(small-.5))))),61.);
    vec3 c=skyGain*vec3(.086,.147,.162)+sunTint*(.071+.113*strand.g+spec*.72)+lightning*.33;
    gl_FragColor=vec4(c,power*(.076+.314*strand.r));
}
