import * as T from 'three'
import {Runoff,paneWidth,paneHz,maxBeads} from './runoff.js'

// Rasterize the moving contact patches once per simulation step. Red is
// height in units of 5 mm, with max blending where two menisci overlap.
const vertexShader=`
attribute vec4 bead;
varying vec2 q;
varying float radius;
void main(){
  radius=bead.z;
  q=position.xy*2.44;
  vec2 pt=bead.xy+q*abs(radius)*vec2(1.,bead.w);
  gl_Position=vec4(pt*(2./${paneWidth}.)-1.,0.,1.);
}`
const fragmentShader=`
varying vec2 q;
varying float radius;
void main(){
  vec2 s=q;
  s.x*=1.+.185*q.y;
  float d=dot(s,s);
  float cap=sqrt(max(0.,1.136-min(1.,d)))-.36878;
  float height=radius>0.?radius*cap:-.331*radius*cap;
  gl_FragColor=vec4(.2*height,0.,0.,1.);
}`
function makeField(view,material){
  const water=new Runoff()
  water.populate()
  const n=view.mobile?paneWidth:2*paneWidth
  const field=new T.WebGLRenderTarget(n,n,{
    depthBuffer:false,format:T.RedFormat,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,
  })
  const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
  const beads=new T.InstancedBufferAttribute(new Float32Array(maxBeads*4),4)
  beads.setUsage(T.DynamicDrawUsage)
  g.setAttribute('bead',beads)
  const caps=new T.Mesh(g,material)
  caps.frustumCulled=false
  let previous=-1
  return time=>{
    const now=Math.floor(time*paneHz)
    if(previous===now)return
    // Upload the initial field behind the loading screen without
    // consuming the first tick of the actual rainstorm.
    if(!view.preload){
      const ticks=previous<0?1:Math.min(6,Math.max(1,now-previous))
      previous=now
      for(let i=0;i<ticks;i++)water.tick()
    }
    g.instanceCount=water.pack(beads.array)
    beads.clearUpdateRanges()
    beads.addUpdateRange(0,g.instanceCount*4)
    beads.needsUpdate=true
    const r=view.r
    r.setRenderTarget(field)
    r.render(caps,view.ortho)
    view.u.beadField.value=field.texture
  }
}

// Cull the entire effect if every pane projects below the drop filter
// width. Use the real projection here, including the photographic zoom.
function nearGlass(view,material,vehicles){
  const boxes=view.buildings.filter(({mesh})=>mesh.material===material).map(item=>item.bounds)
  for(const {p} of vehicles){
    const a=new T.Vector3(...p)
    boxes.push(new T.Box3().setFromCenterAndSize(a.add(new T.Vector3(0,1.16,0)),new T.Vector3(4.82,1.11,4.82)))
  }
  const vp=new T.Matrix4(),frustum=new T.Frustum()
  return ()=>{
    const c=view.camera
    const m=c.projectionMatrix,fx=m.elements[0],fy=m.elements[5]
    const far=.004*view.image.height*fy*Math.hypot(1,1/fx,1/fy)
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(m,c.matrixWorldInverse))
    return boxes.some(box=>box.distanceToPoint(c.position)<far&&frustum.intersectsBox(box))
  }
}

export function glazing(view,material,vehicles){
  const visible=nearGlass(view,material,vehicles)
  const {u,dummy}=view
  const bead=new T.ShaderMaterial({
    vertexShader,fragmentShader,depthWrite:false,depthTest:false,transparent:true,
    blending:T.CustomBlending,blendEquation:T.MaxEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor,
  })
  view.pendingPrograms?.push(bead)
  let step,background
  u.beadField={value:dummy}
  u.transmission={value:dummy}
  u.gatherRain={value:0}
  let needsCopy=false
  // Capture the HDR scene only once, after the opaque pass and before
  // the first pane. Mirror and depth passes never sample this copy.
  material.onBeforeRender=(r,scene,camera)=>{
    if(!needsCopy||camera!==view.camera||r.getRenderTarget()!==view.image)return
    r.copyFramebufferToTexture(background)
    needsCopy=false
  }
  return (time,rain)=>{
    const {width,height}=view.image
    if(background&&(background.image.width!==width||background.image.height!==height)){
      background.dispose()
      background=undefined
      u.transmission.value=dummy
    }
    // A distant pane can be subpixel at the entrance. Prepare the same
    // targets now so approaching a windscreen cannot allocate them.
    const active=rain>.001&&!u.immersed.value&&(!!view.preload||visible())
    needsCopy=active
    u.gatherRain.value=active?rain:0
    if(!active)return
    if(!background){
      background=new T.FramebufferTexture(width,height)
      background.minFilter=background.magFilter=T.LinearFilter
      background.type=view.image.texture.type
      u.transmission.value=background
    }
    step??=makeField(view,bead)
    step(time)
  }
}
