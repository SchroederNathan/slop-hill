// A small log-luminance pyramid stays on the GPU. Weight the lower centre
// of the view, downweight the sky and limit a bright source's influence.
// The last mip contains a weighted sum and its normaliser in two channels.
import * as T from 'three'
import vertexShader from './shaders/screen.vert?raw'

const field=`
uniform sampler2D scene;
uniform sampler2D haze;
varying vec2 tc;
float logSample(vec2 p){
    vec3 c=textureLod(scene,p,0.).rgb;
    vec4 air=textureLod(haze,p,0.);
    float lum=dot(c*air.a+air.rgb*.082,vec3(.2126,.7152,.0722));
    return log2(clamp(lum,.0011,.393));
}
void main(){
    vec2 xy=(tc-vec2(.5,.451))*vec2(1.,1.054);
    float weight=max(.013,1.-2.769*dot(xy,xy));
    vec2 a=vec2(.0047,.0106);
    float level=logSample(tc+a)+logSample(tc-a)
               +logSample(tc+vec2(-a.y,a.x))+logSample(tc+vec2(a.y,-a.x));
    gl_FragColor=vec4(weight*(level*.025+.997),weight,0.,1.);
}`
const adjust=`
uniform sampler2D luma;
uniform sampler2D history;
uniform float delta;
uniform float prior;
uniform float flash;
void main(){
    vec2 average=textureLod(luma,vec2(.5),5.).rg;
    float logLight=10.*(average.r/max(.001,average.g)-.997)+log2(prior);
    float desired=log2(.0127)-logLight;
    float change=desired>0.?desired*.562:desired*.29;
    float goal=clamp(change,-.427,min(1.773,2.126-log2(prior)));
    float before=textureLod(history,vec2(.5),0.).r;
    float adapt=delta<0.?1.:1.-exp(-delta*(goal>before?1.963:3.26));
    if(flash>.013&&delta>=0.)adapt=0.;
    gl_FragColor=vec4(mix(before,goal,adapt),logLight,0.,1.);
}`

export function exposureMeter(view){
  const {u}=view
  u.meter={value:view.dummy}
  // A renderable half float permits both signed values and a very gradual
  // adaptation. The SDR fallback uses the existing spatial adaptation.
  if(!view.fp)return
  const target=(n,mips=false)=>new T.WebGLRenderTarget(n,n,{
    type:T.HalfFloatType,depthBuffer:false,generateMipmaps:mips,
    minFilter:mips?T.LinearMipmapLinearFilter:T.NearestFilter,magFilter:T.NearestFilter,
  })
  const sample=target(32,true)
  let a=target(1),b=target(1)
  const pass=(fragmentShader,uniforms)=>new T.ShaderMaterial({
    vertexShader,fragmentShader,uniforms,depthTest:false,depthWrite:false
  })
  const down=pass(field,{scene:u.sceneImage,haze:u.air})
  const up=pass(adjust,{luma:{value:sample.texture},history:{value:view.dummy},
    delta:{value:-1},prior:{value:1},flash:u.lightning})
  let initialized=false
  view.updateExposure=(delta,cut)=>{
    view.screen(down,sample)
    up.uniforms.history.value=initialized?a.texture:view.dummy
    up.uniforms.delta.value=cut||!initialized?-1:delta
    up.uniforms.prior.value=view.adaption
    view.screen(up,b)
    u.meter.value=b.texture
    const old=a
    a=b;b=old
    // The hidden wet street must not set the title's starting exposure,
    // even when temporal antialiasing is disabled.
    initialized=!view.preload
  }
}
