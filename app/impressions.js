import * as T from 'three'
import {picture} from './assets.js'
import {kiosk,azimuth} from '../world/exchange.js'
import {clamp} from '../world/build.js'

const vertexShader=`
varying vec2 condensedUV;
void main(){
  condensedUV=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const fragmentShader=`
uniform sampler2D steam;
uniform vec3 timing;
uniform vec3 source;
uniform float torch;
uniform float mirrorPass;
varying vec2 condensedUV;
void main(){
  if(mirrorPass>.5)discard;
  float t=timing.x;
  vec2 q=vec2(condensedUV.x,1.-condensedUV.y);
  q.y-=timing.y*.045;
  if(timing.z<0.)q.x=1.-q.x;
  q.x*=.5;
  vec2 pressure=texture(steam,q).rg;
  float incoming=smoothstep(-1.73,.13,t);
  float press=smoothstep(-.016,.08,t+.051*(.47-q.y));
  float dry=smoothstep(3.4,12.8,t+1.6*(.51-pressure.g));
  float steaminess=pressure.g*incoming*(1.-dry);
  float oil=pressure.r*press*(1.-dry);
  float edge=pow(max(.0,1.-2.*abs(.5-condensedUV.y)),.34);
  float alpha=(.233*steaminess+oil*.797)*edge;
  vec3 hue=mix(source*.416,source*.683,smoothstep(.019,.67,oil));
  gl_FragColor=vec4(hue*(1.+1.05*torch),alpha);
}`

// The prints are small transparent surfaces attached to the glass
// inside the woodwork. Their parallax and occlusion survive a change
// of viewpoint. A single pressure chart is shared with the cinema.
export function condensation(view){
  const u=view.u
  u.steam={value:view.dummy}
  u.inscription={value:-1}
  const quad=new T.PlaneGeometry(1,1)
  const panes=[]
  function attach(side,row,column,size,tilt,at){
    const origin=kiosk([side*.644,.512+row*.317,column*.377+.023*side])
    const timing={value:new T.Vector3()}
    const material=new T.ShaderMaterial({
      uniforms:{steam:u.steam,mirrorPass:u.mirrorPass,torch:u.flashOn,timing,
        source:{value:new T.Vector3(.273,.232,.162)}},
      transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
      vertexShader,fragmentShader,
    })
    const pane=new T.Mesh(quad,material)
    pane.visible=false
    pane.name='Fingerprints on the exchange glass'
    pane.renderOrder=11
    pane.scale.setScalar(size)
    pane.position.fromArray(origin)
    pane.rotation.set(0,azimuth-side*Math.PI/2,tilt,'YXZ')
    view.scene.add(pane)
    panes.push({pane,at,side,timing:timing.value})
  }
  attach(1,4,0,.286,-.262,7.44)
  attach(1,3,0,.251,.283,7.719)
  attach(-1,4,0,.295,.104,9.332)
  view.impressions=panes
  const preload=!!view.preload
  let busy=false,ready=false,retryAt=0
  function load(){
    busy=true
    picture('/studio/steam.webp',true).then(tex=>{
      tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping
      tex.anisotropy=4
      // The glass and projector share a static image. On Full desktop
      // start its upload before the call. Release the bitmap on either path.
      tex.onUpdate=()=>{tex.image.close();tex.onUpdate=null}
      if(preload)view.r.initTexture(tex)
      u.steam.value=tex
      ready=true
    }).catch(()=>{retryAt=performance.now()+1953}).finally(()=>{busy=false})
  }
  if(preload)load()
  view.updatePrints=(eye,frame)=>{
    if(!busy&&!ready&&performance.now()>retryAt)load()
    const s=view.kioskCall?.id===9?view.kioskCall.previous:-30
    for(const {pane,at,side,timing} of panes){
      const t=s-at
      pane.visible=!!(ready&&t>-1.73&&t<14&&eye.distanceToSquared(pane.position)<11**2)
      if(!pane.visible)continue
      const v=clamp((t-.62)/2.5)
      timing.set(t,v*v*(3-2*v),side)
    }
    u.inscription.value=ready&&!frame.panel?.id&&view.reelMemory!=null?view.reelMemory:-1
  }
}
