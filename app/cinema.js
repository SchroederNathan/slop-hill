import * as T from 'three'
import {District} from '../world/build.js'
import {Frame} from '../world/frame.js'
import {spit} from '../world/lighthouse.js'
import common from './shaders/common.glsl?raw'
import negative from './shaders/negative.frag?raw'
import panorama from './shaders/ferry.frag?raw'

function titles(title,second,stamp){
  const card=document.createElement('canvas')
  card.width=1200;card.height=534
  const c=card.getContext('2d')
  c.fillStyle='#141311'
  c.fillRect(0,0,1200,534)
  c.textAlign='center'
  c.fillStyle=c.strokeStyle='#eedec2'
  for(const x of [18,27]){
    c.lineWidth=x===18?4:1
    c.strokeRect(x,x,1200-2*x,534-2*x)
  }
  for(const y of [68,466]){
    c.beginPath()
    c.moveTo(383,y);c.lineTo(567,y);c.lineTo(600,y-9);c.lineTo(633,y);c.lineTo(817,y)
    c.lineTo(633,y);c.lineTo(600,y+9);c.lineTo(567,y);c.closePath();c.fill();c.stroke()
  }
  c.font=stamp?'italic 43px Georgia, serif':'italic 68px Georgia, serif'
  c.fillText(title,600,stamp?189:243,1064)
  c.font=stamp?'bold 92px Georgia, serif':'italic 68px Georgia, serif'
  c.fillText(second,600,stamp?304:331,1077)
  if(stamp){
    c.font='26px Georgia, serif'
    c.fillText(stamp,600,398)
  }
  const t=new T.CanvasTexture(card)
  t.generateMipmaps=false
  t.minFilter=T.LinearFilter
  return t
}
const landscapeV=`
  varying vec3 ray;
  void main(){
    ray=position;
    gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;
  }
`
const miniatureV=`
  attribute vec4 ink;
  varying vec3 dye;
  varying vec3 n;
  varying vec3 pt;
  void main(){
    dye=ink.rgb/255.;
    if(ink.w==61.)dye=vec3(4.);
    pt=(modelMatrix*vec4(position,1.)).xyz;
    n=mat3(modelMatrix)*normal;
    gl_Position=projectionMatrix*viewMatrix*vec4(pt,1.);
  }
`
const miniatureF=`
  varying vec3 dye;
  varying vec3 n;
  varying vec3 pt;
  void main(){
    if(pt.y<0.)discard;
    vec3 v=normalize(cameraPosition-pt);
    vec3 norm=normalize(n)*sign(dot(n,v));
    float d=length(cameraPosition-pt);
    float diffuse=.59*max(dot(normalize(vec3(.643,.516,.718)),norm),0.)+.29+.08*norm.y;
    float value=dot(dye,vec3(.43,.47,.1))*diffuse;
    value*=.92+.13*hash(floor(pt.xz*24.+pt.y*38.));
    value=mix(value,.658,1.-exp(-.00223*d));
    gl_FragColor=vec4(vec3(value),1.);
  }
`
const negativeV=`
  varying vec2 filmUV;
  void main(){
    filmUV=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`

// A second, small 3D scene runs at the cadence of a hand-cranked projector.
// It is never drawn unless the reel is on and the player is near the theatre.
function miniature(view,hull,geometry){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(23.5,2.257,.15,780)
  const target=new T.WebGLRenderTarget(view.mobile?672:1008,view.mobile?298:448)
  const land=new District()
  spit(new Frame(land,[12,0,-55]))
  const local={...view.u,reelFrame:{value:0},boatAt:{value:new T.Vector3()}}
  const painted=new T.ShaderMaterial({vertexShader:miniatureV,fragmentShader:common+miniatureF,
    uniforms:local,side:T.DoubleSide})
  for(const g of land.finish().groups.values())scene.add(new T.Mesh(geometry(g),painted))
  const sea=new T.Mesh(new T.BoxGeometry(1,1,1),new T.ShaderMaterial({
    vertexShader:landscapeV,fragmentShader:common+panorama,side:T.BackSide,uniforms:local,
  }))
  sea.frustumCulled=false
  sea.renderOrder=10
  const boat=new T.Mesh(hull,painted)
  scene.add(boat,sea)
  const intro=titles('A Cortland Picture','THE LAST FERRY','M O R R O W   Q U A Y     •     1 9 3 6')
  const mid=titles('Two blasts on every crossing.','One for the keeper, one for home.')
  const end=titles('To the keepers of Glassy Point','THE END','P H O T O G R A P H E D   I N   J U L Y')
  let last=-1
  return (time)=>{
    const no=Math.floor(time*16)
    if(no===last)return local.plate
    last=no
    const t=no/16
    if(t<4.5||t>=12&&t<16.5||t>=33){
      local.plate=t<4.5?intro:t<16.5?mid:end
      return local.plate
    }
    local.reelFrame.value=t
    let x,z=6,heading=1.45
    if(t<12){
      const u=t-4.5
      x=-34+4.53*u
      camera.position.set(1.43*u,6.14,69)
      camera.lookAt(2,9.56,-22.4)
      camera.fov=23.4
    }else if(t<25.5){
      const u=t-16.5
      x=-15+3.357*u
      camera.position.set(x+13.4-3.27*u,2.474+u*.146,23.62)
      camera.lookAt(x,2.947,z)
      camera.fov=25.49
    }else{
      const u=t-25.5
      x=12+2.87*u
      z=3+u*2.37
      heading=.857
      camera.position.set(41.849,5.344,40.14)
      camera.lookAt(21.9+u*.84,7.669-u*.489,5.92)
      camera.fov=27.09
    }
    camera.updateProjectionMatrix()
    boat.rotation.set(.026*Math.sin(t*2.8),heading,.037*Math.sin(t*2.7+.39),'YXZ')
    boat.position.set(x,.123*Math.sin(t*2.954),z)
    local.boatAt.value.copy(boat.position)
    view.r.setRenderTarget(target)
    view.r.render(scene,camera)
    local.plate=target.texture
    return local.plate
  }
}
export function projector(view,room,hull,geometry){
  const {lens,screen,size}=room,u=view.u
  const image={value:view.dummy},glow={value:0},age={value:0}
  const vector=new T.Vector3(...lens)
  Object.assign(u,{
    reelImage:image,reelGlow:glow,reelLamp:{value:vector},reelCentre:{value:new T.Vector3(...screen)},
    reelSize:{value:new T.Vector2(...size)},reelAge:age,
  })
  const surface=new T.Mesh(new T.PlaneGeometry(...size),new T.ShaderMaterial({
    vertexShader:negativeV,fragmentShader:common+negative,uniforms:u,
  }))
  surface.position.fromArray(screen)
  surface.rotation.y=Math.PI*.5
  surface.visible=false
  view.scene.add(surface)
  let roll
  view.updateReel=(eye,f,t)=>{
    const powered=!!(f[12]&(1<<14))
    if(!powered)view.reelStart=null
    else if(view.reelStart==null)view.reelStart=t
    const local=powered&&eye.distanceToSquared(vector)<23**2
    surface.visible=local
    if(!local){glow.value=0;return}
    const phase=age.value=Math.max(0,t-view.reelStart)%36
    roll??=miniature(view,hull,geometry)
    image.value=roll(phase)
    const card=phase<4.5||phase>=12&&phase<16.5||phase>=33
    const ramp=Math.min(1,phase*2.1,(36-phase)*2.54)
    glow.value=(card?.431:1)*ramp*(view.options.flashes===false?1:.97+.03*Math.sin(45*phase))
  }
}
