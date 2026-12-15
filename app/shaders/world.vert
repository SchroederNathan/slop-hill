attribute vec2 chart;
attribute vec4 ink;
#if !defined(SALVAGE) && !defined(WINDOW)
attribute vec2 extents;
varying vec4 toEdge;
#endif
varying vec3 worldPos;
varying vec3 geom;
varying vec2 st;
varying vec2 lightUV;
varying vec4 paint;
#ifdef USE_INSTANCING_COLOR
attribute float cell;
#endif
varying vec4 localProbe;
uniform vec4 lookouts[MAX_LOOKOUTS];
uniform float time;
uniform float pull;
uniform vec4 stopCord;
uniform float drive;
void main(){
    #if !defined(SALVAGE) && !defined(WINDOW)
        vec2 size=exp2((abs(extents)-74.)/6.)*step(.5,abs(extents));
        toEdge=vec4(size*step(.5,extents),size*step(.5,-extents));
    #endif
    vec3 pos=position;
    vec3 n=normal;
    #ifdef USE_INSTANCING
        pos=(instanceMatrix*vec4(pos,1.)).xyz;
        mat3 linear=mat3(instanceMatrix);
        n=linear*(n/vec3(dot(linear[0],linear[0]),dot(linear[1],linear[1]),dot(linear[2],linear[2])));
    #endif
    worldPos=(modelMatrix*vec4(pos,1.)).xyz;
    geom=normalize(mat3(modelMatrix)*n);
    st=uv;
    lightUV=chart;
    paint=ink;
    localProbe=vec4(0.,0.,0.,-1.);
    if(chart.x==0.&&chart.y>0.){
      vec4 anchor=lookouts[clamp(int(65535.*chart.y+.5)-1,0,MAX_LOOKOUTS-1)];
      localProbe=vec4(worldPos-anchor.xyz,anchor.w);
    }
    #ifdef USE_INSTANCING_COLOR
      if(ink.a==F_COAT)paint.rgb*=instanceColor;
      localProbe=vec4(pos-instanceMatrix[3].xyz-vec3(0.,1.158,0.),cell);
    #endif
    #ifndef SALVAGE
      if(ink.a==F_PRISM)st=position.xy;
      if(ink.a==F_DRIVE){
        worldPos.y-=drive*smoothstep(1.33,1.47,worldPos.y)*.344;
      }
      if(ink.a==F_PULL){
        float d=length(worldPos.xz-stopCord.xz);
        worldPos.y-=.273*(1.-smoothstep(.154,1.213,d))*stopCord.w;
      }
      if(ink.a==68.){
        float travel=smoothstep(19.067,19.223,worldPos.y)*pull;
        worldPos+=vec3(-.117,-.163,-.148)*travel;
      }
      if(ink.a==51.){
        float anchoring=sin(uv.x*3.14159265)*sin(uv.y*3.14159265);
        float t=dot(worldPos,vec3(1.41,.62,1.18))-time*1.77;
        worldPos+=geom*anchoring*(.034*sin(t)+.012*sin(2.13*t+uv.y*13.));
      }
    #endif
    #ifdef SALVAGE
      if((ink.a>=33.&&ink.a<40.)||ink.a==93.||ink.a==96.||ink.a==105.||(ink.a>=109.&&ink.a<=111.)){
        vec3 p=worldPos;
        float turf=step(36.5,ink.a);
        float gust=.049*sin(p.x*.79+p.z*.474+time*1.18)+.014*sin(p.y*2.67+p.z*1.98+time*2.917);
        worldPos.x+=gust*mix(.84,1.32,turf)*(1.-uv.y);
        worldPos.z+=gust*.46*(1.-uv.y);
      }
    #endif
    gl_Position=projectionMatrix*viewMatrix*vec4(worldPos,1.);
}
