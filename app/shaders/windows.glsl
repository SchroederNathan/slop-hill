// Intersect the view ray with the room in metres, then reproject its first
// hit about a point inside. A single pane can show the opposite wall, the
// window reveal, and even the ceiling when viewed from below.
vec3 roomLight(vec2 at,float hit,float depth,float index,float seed){
    vec3 dir=vec3(at-vec2((seed-.5)*.512,.267),hit-.328*depth);
    dir.x*=mod(index,2.)==1.?1.:-1.;
    float u=atan(dir.x,dir.z)/(PI*2.)+.5;
    float t=atan(dir.y,max(.00001,length(dir.xz)))/PI+.5;
    // Limit footprint near the poles so a ceiling never samples another room.
    float lod=clamp(log2(max(.001,length(fwidth(st))*float(textureSize(diffuseMaps,0).x)*.089)),0.,4.);
    float guard=exp2(lod)*3./float(textureSize(diffuseMaps,0).x);
    vec2 uv=vec2(u+.126*(seed-.5),.5*(mod(index,2.)+clamp(t,guard,1.-guard)));
    vec3 rad=textureLod(diffuseMaps,vec3(uv,roomIndex+floor(index*.5)),lod).rgb;
    return rad*rad;
}

vec3 lodging(vec3 p,vec3 v,vec3 ng,vec3 n,vec3 c,vec3 wear,float dry){
    vec3 key=floor(paint.rgb+.5);
    float seed=hash(key.rr+key.bg*.718);
    float style=hash(key.gb*vec2(.397,3.119)+key.rr*2.729);
    vec2 size=.02*key.gb;
    vec3 right=normalize(cross(vec3(0.,1.,0.),ng));
    vec2 d=vec2(-dot(v,right),v.y)/max(.023,dot(v,ng));
    vec2 delta=st-.5;
    vec2 pt=delta*size;
    vec2 boundary=vec2(size.x*.5+.582+style*.916,1.71)+vec2(.0,.18)*sign(d);
    vec2 sideHit=abs(sign(d)*boundary-pt)/max(abs(d),vec2(.00001));
    float depth=3.47+style*1.792;
    float hit=min(depth,min(sideHit.x,sideHit.y));
    vec2 at=pt+d*hit;
    float shop=step(.001,dot(localProbe.xyz,localProbe.xyz));
    vec3 bounce=roomLight(at,hit,depth,mod(key.r,12.),seed);
    float falloff=exp(-hit*.49);
    float warmth=hash(key.rr*7.149+.169);
    vec3 colour=mix(vec3(.843,.962,1.),vec3(1.,.849,.725),warmth);
    vec3 room=bounce*colour*(.038+.047*seed+.042*shop)*(.591+.61*falloff);
    room+=vec3(.0016,.0019,.0021)*(.51+2.48*falloff);
    // The surface of a curtain is behind the glass. A skewed bottom rail
    // and an occasional missing slat break up runs of identical windows.
    vec2 sheet=st+d*.098/size;
    float cloth=0.;
    vec3 fabric=vec3(0.);
    if(style<.279&&shop<.5){
        float louvre=sheet.y*size.y*17.71+.917*sheet.x*(seed-.5);
        float row=floor(louvre);
        float phase=fract(louvre);
        float stripe=smoothstep(.084,.962,phase);
        float even=1.-smoothstep(.07,1.081,fwidth(louvre));
        float tilt=(seed-.47)*.228*sheet.x;
        float length=.212+.831*warmth;
        float torn=step(.951,hash(vec2(row,seed*117.314)));
        cloth=(1.-smoothstep(length-.019,length+.007,sheet.y+tilt))*(.832-.418*torn);
        fabric=mix(vec3(.008,.011,.011),vec3(.031,.024,.017),seed)*mix(.691,.392+.743*stripe,even);
    }else if(style>.718){
        float crease=.503+.497*sin((sheet.x+.011*sin(sheet.y*7.))*size.x*29.53);
        float edge=abs(sheet.x-.5)+.016*crease;
        float gap=.031+warmth*.38+.051*cos(sheet.y*3.);
        cloth=smoothstep(gap-.011,gap+.014,edge)*(.69+.181*dry);
        fabric=mix(vec3(.017,.006,.003),vec3(.028,.021,.015),seed)*(.47+.72*crease);
    }
    vec3 roomBehind=mix(room,fabric*(.451+wear.y),cloth)*skyGain;
    vec2 aa=max(vec2(.001),fwidth(st)*.65);
    float recess=max(abs(delta.x),abs(delta.y));
    float shadow=1.-smoothstep(.371,.483,recess)*.674;
    float side=dot(v,ng);
    vec3 ray=reflect(-v,normalize(mix(ng,n,.037)));
    vec3 ref;
    if(shop>.5){
        ref=streetLight(ray,.153+dry*.238);
    }else{
        float skyline=smoothstep(.139,.406,ray.y+.265*texture(grainMap,vec2(ray.x+ray.z,ray.y)).r);
        ref=mix(vec3(.014,.021,.022)*skyGain,min(skyLight(ray),vec3(.692)),skyline);
    }
    float streak=texture(grainMap,vec2(p.x+p.z,p.y*.108)*.983).g;
    float grime=smoothstep(.31,.79,wear.z*.44+.237*dry+.323*streak);
    float fresnel=.032+.398*pow5(1.-saturate(side));
    vec3 pane=roomBehind+ref*fresnel*(1.03-.61*grime);
    pane+=vec3(.005,.005,.003)*skyGain*grime*(.295+wear.y)+c*(.022+.087*grime);
    // Jagged remnants vary per quarter of a broken sash.
    vec2 cell=floor(st*2.);
    float crack=step(.867,hash(cell*5.961+seed*65.));
    float choice=floor(hash(key.rg+cell*4.133+style*61.)*16.);
    vec2 tile=vec2(mod(choice,4.),floor(choice*.25));
    vec2 chip=fract(st*2.);
    float level=clamp(log2(max(.001,length(fwidth(st))*float(textureSize(diffuseMaps,0).x)*.31)),0.,3.);
    vec3 fragment=textureLod(diffuseMaps,vec3((tile+chip)*.25,roomIndex+6.),level).rgb;
    pane=mix(pane,roomBehind*.851,crack*(1.-fragment.r));
    pane+=crack*fragment.g*(.009*skyGain+ref*.211);
    vec2 lattice=abs(delta);
    float rails=1.-smoothstep(.013,.015+aa.y,abs(delta.y+.037));
    float column=1.-smoothstep(.014,.017+aa.x,lattice.x);
    float frame=max(column,rails);
    frame=max(frame,smoothstep(.441,.456+aa.x,recess));
    float weather=.354+.826*wear.z-.182*dry;
    float edge=1.-smoothstep(.0,.013+aa.x,abs(delta.x-.025));
    vec3 sash=(.004*skyGain+.317*c)*weather+vec3(.009,.011,.01)*edge*skyGain;
    return mix(pane*shadow,sash,frame);
}
