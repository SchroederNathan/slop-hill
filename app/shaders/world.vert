#if defined(SALVAGE) && defined(USE_INSTANCING)
invariant gl_Position;
#endif
#if defined(SALVAGE) && !defined(USE_INSTANCING)
    attribute vec3 bladeRoot;
    const vec2 chart=vec2(0.);
#elif !defined(SALVAGE)
    attribute vec2 chart;
#endif
attribute vec4 ink;
#if !defined(SALVAGE) && !defined(WINDOW)
attribute vec2 extents;
varying vec4 toEdge;
varying vec3 chassis;
varying vec3 panelNormal;
#endif
varying vec3 worldPos;
varying vec3 geom;
varying vec2 st;
varying vec2 lightUV;
varying vec4 paint;
#ifdef SALVAGE
varying vec3 restPosition;
#endif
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
        chassis=position;
        panelNormal=normal;
        vec2 size=exp2((abs(extents)-74.)/6.)*step(.5,abs(extents));
        toEdge=vec4(size*step(.5,extents),size*step(.5,-extents));
    #endif
    #if defined(SALVAGE) && defined(USE_INSTANCING)
        // Instanced scans reuse the constant white tint for scale,
        // sky visibility and stem height. Restore the signed chart range.
        vec2 chart=vec2(-ink.y,ink.z)*(128./32767.);
    #endif
    vec3 pos=position;
    vec3 n=normal;
    #ifdef USE_INSTANCING
        #ifdef SALVAGE
          if(ink.x!=0.)pos*=ink.x*(1./8192.);
        #endif
        pos=(instanceMatrix*vec4(pos,1.)).xyz;
        mat3 linear=mat3(instanceMatrix);
        n=linear*(n/vec3(dot(linear[0],linear[0]),dot(linear[1],linear[1]),dot(linear[2],linear[2])));
    #endif
    worldPos=(modelMatrix*vec4(pos,1.)).xyz;
    geom=normalize(mat3(modelMatrix)*n);
    st=uv;
    lightUV=chart;
    paint=ink;
    #if defined(SALVAGE) && defined(USE_INSTANCING)
      st*=1./4096.;
      paint.rgb=vec3(255.);
    #endif
    localProbe=vec4(0.,0.,0.,-1.);
    if(chart.x==0.&&chart.y>0.){
      vec4 anchor=lookouts[clamp(int(65535.*chart.y+.5)-1,0,MAX_LOOKOUTS-1)];
      localProbe=vec4(worldPos-anchor.xyz,anchor.w);
    }
    #ifdef USE_INSTANCING_COLOR
      if(ink.a==F_COAT)paint.rgb*=instanceColor;
      localProbe=vec4(pos-instanceMatrix[3].xyz-vec3(0.,1.158,0.),cell);
    #endif
    #if !defined(SALVAGE) && !defined(MAPPED)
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
        #ifdef USE_INSTANCING
            vec3 root=instanceMatrix[3].xyz;
        #else
            vec3 root=worldPos+bladeRoot*(1./91.);
        #endif
        restPosition=worldPos;
        growth=bend(worldPos,root,ink.a,chart,st,time,rainDrift,rain);
    #endif
    gl_Position=projectionMatrix*viewMatrix*vec4(worldPos,1.);
}
