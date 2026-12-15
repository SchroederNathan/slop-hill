#if !defined(SALVAGE) && !defined(WINDOW)
// The shells are shared across the fleet. Work in the coordinates of
// the pressings. A salt tide, drain channels, wheel arches and door seams
// still mark the same points when a vehicle is turned on the street.
varying vec3 chassis;
varying vec3 panelNormal;
vec3 panelCoat(vec3 tint,vec3 p,inout float rough,inout float metallic,inout vec2 slope){
    vec2 lot=(p-localProbe.xyz).xz;
    vec2 seed=fract(lot*vec2(.56713,.34597));
    vec3 shell=chassis;
    vec3 w=abs(panelNormal);
    w=w*w*w;
    w/=max(1e-7,w.x+w.y+w.z);
    vec2 side=vec2(shell.z,-shell.y);
    vec2 up=vec2(shell.x,-shell.z);
    vec2 front=vec2(shell.x,-shell.y);
    vec3 film=texture(diffuseMaps,vec3(side*.458+seed,5.)).rgb*w.x
             +texture(diffuseMaps,vec3(up*.498-seed,5.)).rgb*w.y
             +texture(diffuseMaps,vec3(front*.432+seed.yx,5.)).rgb*w.z;
    vec3 mottling=texture(grainMap,side*.427-seed).rgb*w.x
                 +texture(grainMap,up*.479+seed.yx).rgb*w.y
                 +texture(grainMap,front*.496+seed).rgb*w.z;
    vec2 q=w.x>w.y&&w.x>w.z?side:w.y>w.z?up:front;
    vec3 crust=texture(diffuseMaps,vec3(q*1.13+seed,20.)).rgb;
    vec3 scuff=texture(diffuseMaps,vec3(side*1.68-seed,5.)).rgb*w.x
              +texture(diffuseMaps,vec3(up*1.616-seed.yx,5.)).rgb*w.y
              +texture(diffuseMaps,vec3(front*1.711+seed,5.)).rgb*w.z;
    float flow=texture(grainMap,side*vec2(2.618,.183)+seed).r*w.x
              +texture(grainMap,up*vec2(2.473,.224)+seed).r*w.y
              +texture(grainMap,front*vec2(2.617,.161)+seed).r*w.z;
    float fleck=texture(grainMap,vec2(p.x+p.y*.731,p.z-.676*p.y)*5.155+seed).g;
    float z=shell.z;
    float arch=length(vec2(abs(z+.0185)-1.3975,max(0.,shell.y-.316)));
    float wheel=(1.-smoothstep(.365,.512,arch))*smoothstep(.714,.878,abs(shell.x));
    float lip=1.-smoothstep(.175,.543,shell.y);
    float door=min(min(abs(z+.919),abs(z-.088)),abs(z-.932));
    float band=(1.-smoothstep(.003,.032,door))*w.x;
    float pool=1.-smoothstep(0.,.081,abs(shell.y-.851+.052*mottling.g));
    float salt=.138*lip+.048*pool+.114*wheel+.04*band;
    float damage=1.-film.b;
    float breakUp=1.-scuff.b;
    float severity=.06*seed.y-.017;
    float pit=damage*.217+.19*breakUp+.279*mottling.b+.093*flow+.086*fleck+
              .091*crust.g+salt+severity;
    float spot=smoothstep(.562,.635,pit);
    float peel=smoothstep(.633,.661,pit);
    float edge=smoothstep(.608,.632,pit)-smoothstep(.638,.658,pit);
    float mud=smoothstep(.573,.889,.234*mottling.g+lip*.382+.199*flow+fleck*.131+.26*wheel);
    float bloom=.316+.207*mottling.g+.176*flow+.17*film.g+.183*fleck;
    vec3 body=pow(tint,vec3(2.2))*bloom;
    body=mix(body,vec3(.082,.047,.021)*(.573+.731*crust.r),spot*.718);
    vec3 iron=pow(crust,vec3(2.1))*vec3(.754,.581,.488);
    vec3 metal=mix(iron,vec3(.043,.021,.012),.31+.27*scuff.r);
    body=mix(body,metal,peel);
    body*=1.-.193*edge;
    body=mix(body,vec3(.035,.029,.018)*(.392+.922*fleck),mud*.886);
    float decay=max(spot*.59+.41*peel,mud);
    rough=mix(.246+.132*mottling.g,.824,decay)-rain*(.064+.127*decay);
    metallic=mix(.157,.25,peel);
    vec2 pock=texture(normalMaps,vec3(q*1.068+seed,5.)).rg*2.-1.;
    slope=slope*.096+pock*(.11+peel*.671+edge*.72+mud*.397);
    return body;
}
#endif
