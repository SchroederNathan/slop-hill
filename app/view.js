import {setupDepth} from './depth-target.js'
import {preset,dimensions,tiers,reflections} from './graphics.js'
import {magnification} from './projection.js'
import {channelWatch} from './channel-watch.js'
import {wildlife} from './wildlife.js'
import {recorder} from './recorder.js'
import {receivers} from './receivers.js'
import {request} from './stop.js'
import {eaves} from './roofs.js'
import {glazing} from './panes.js'
import {downpour} from './rain.js'
import {lightWeather,mistAt} from './climate.js'
import {release} from '../world/stop.js'
import {goodsLine} from './luggage.js'
import {flypast} from './flypast.js'
import {fleet} from './fleet.js'
import {deliveries} from './deliveries.js'
import {dial} from './telephone.js'
import {condensation} from './impressions.js'
import {address} from '../world/addresses.js'
import {positions} from '../world/reflections.js'
import {tally} from './tally.js'
import {movingShadows} from './moving-shadows.js'
import {observationWheel} from './wheel.js'
import {messenger} from './messenger.js'
import {peal} from './bell.js'
import {rose} from '../world/parish.js'
import {grades,layers,maxLookouts} from '../world/build.js'
import {splitSurfaces,setSurfaceRange} from './surfaces.js'
import {makeGeometry} from './geometry.js'
import {districtRange} from './district-buffers.js'
import {earlyDepth} from './early-depth.js'
import {Occlusion} from './occlusion.js'
import {coastline} from './headlands.js'
import {ocean} from './sea.js'
import {below} from './submerged.js'
import {vigil} from './vigil.js'
import {lightPoint,tide,passage} from '../world/channel.js'
import {launch} from '../world/launch.js'
import {projector} from './cinema.js'
import * as T from 'three'
import {hardware} from './benches.js'
import {roomAt,seesStreet} from './space.js'
import {lighting} from './lights.js'
import {firelight} from './fire.js'
import {FireReceivers} from './fire-receivers.js'
import {FireRays} from './fire-rays.js'
import {Temporal} from './temporal.js'
import {exposureMeter} from './meter.js'
import printAtlas from '../world/print.js'
import {bills} from '../world/bills.js'
import {tray} from '../world/exposures.js'
import {grid} from '../world/lighting.js'
import common from './shaders/common.glsl?raw'
import worldF,{worldV} from './surface.js'
import screenV from './shaders/screen.vert?raw'
import {seaFog} from './mist.js'
import contact from './shaders/contact.glsl?raw'
import horizon from './shaders/horizon.glsl?raw'
import finalF from './shaders/finish.frag?raw'
import tone from './shaders/tone.glsl?raw'
import bloomF from './shaders/bloom.frag?raw'

const vec=(...a)=>new T.Vector3(...a), matrix=()=>new T.Matrix4()
const vectors=n=>Array.from({length:n},()=>vec())
function uniforms(fields){
  return Object.fromEntries(Object.entries(fields).map(([k,value])=>[k,{value}]))
}
function target(type,depth=false){
  const out=new T.WebGLRenderTarget(1,1,{type,depthBuffer:depth})
  if(depth)out.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType)
  return out
}
function shadow(size,height=size){
  const out=new T.WebGLRenderTarget(size,height,{format:T.RedFormat})
  const d=out.depthTexture=new T.DepthTexture(size,height,T.UnsignedIntType)
  d.compareFunction=T.LessEqualCompare
  d.minFilter=d.magFilter=T.LinearFilter
  return out
}
function matrixOf(camera,m){
  camera.updateMatrixWorld()
  return m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
}
// Keep Three's opaque draw order. Subtracting fractional depths boxes
// a number for thousands of comparisons across the cameras each frame.
function opaqueOrder(a,b){
  return a.groupOrder-b.groupOrder||a.renderOrder-b.renderOrder||
    a.material.id-b.material.id||a.materialVariant-b.materialVariant||
    (a.z<b.z?-1:a.z>b.z?1:a.id-b.id)
}
function material(view,params={}){
  const m=view.fireReceivers.material({
    vertexShader:worldV,fragmentShader:common+worldF,
    uniforms:view.u,side:T.DoubleSide,...params
  })
  m.defaultAttributeValues.extents=[0,0]
  return m
}
const skyV=`
varying vec3 dir;
void main(){
  dir=position;
  gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;
}`
const skyF=`
varying vec3 dir;
void main(){ gl_FragColor=vec4(skyLight(normalize(dir)),1.); }`

export class View {
  constructor(renderer,world,assets,initial,mobile,preload){
    const r=this.r=renderer
    this.mobile=mobile
    this.pendingPrograms=[]
    this.preload=preload?{geometry:new Set(),passes:[]}:null
    r.info.autoReset=false
    r.setOpaqueSort(opaqueOrder)
    const fp=r.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType
    this.fp=fp===T.HalfFloatType
    // Pose once before rendering. Every shadow tile, reflection and the
    // colour pass sees the same transforms. Both roots stay at identity.
    this.scene=new T.Scene()
    this.actors=new T.Scene()
    this.poseSerial=this.drawingPose=0
    this.scene.matrixAutoUpdate=this.scene.matrixWorldAutoUpdate=false
    this.actors.matrixAutoUpdate=this.actors.matrixWorldAutoUpdate=false
    this.scene.add(this.actors)
    this.camera=new T.PerspectiveCamera(61,1,.05,994)
    this.reflected=this.camera.clone()
    this.mirrorEye=vec()
    this.mirrorDir=vec()
    this.eyeDirection=vec()
    this.lightOffset=vec()
    this.torchCamera=new T.PerspectiveCamera(53,1,.078,33)
    this.shadowCamera=new T.OrthographicCamera(-1,1,1,-1,.2,775)
    this.shadowCamera.layers.set(1)
    this.torchCamera.layers.set(1)
    this.torchCamera.layers.enable(2)
    this.depthMaterial=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false})
    // Allocate each light's actual map once the saved preset is known.
    this.nearSun=shadow(1)
    this.farSun=shadow(1)
    this.spot=shadow(1)
    this.lastSun=vec(1e5,0,1e5)
    this.image=target(fp,true)
    this.mirror=target(fp)
    this.haze=target(fp)
    this.bloom1=target(fp)
    this.bloom2=target(fp)
    this.dummy=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1)
    this.dummy.needsUpdate=true
    this.rooms=world.rooms
    this.adaption=1
    this.fires=world.fires
    this.options={weather:'tide',rain:null,temporal:true,mist:mistAt(100),exposure:1.85,bounce:true,water:true,cache:true,rays:!mobile,ao:1,film:1,bloom:.111}
    this.fireReceivers=new FireReceivers()
    this.rays=new FireRays(this.fires,lighting(world.lights))
    // The lookout anchors never move. Supply their final uniform layout
    // so each material can upload it without flattening 96 vectors again.
    const lookouts=new Float32Array(4*maxLookouts)
    for(let i=0;i<maxLookouts;i++){
      const spot=world.lookouts[i],id=spot&&positions[address(spot.p)]
      if(id!=null)lookouts.set(spot.p,i*4)
      lookouts[i*4+3]=id==null?-1:id+(spot.radius?256:0)
    }
    this.u=uniforms({
      lookouts,
      timerMark:new T.Vector4(...bills.stoptime.slice(0,4)),printMark:new T.Vector4(...bills.proof42.slice(0,4)),printAge:-1,
      ...assets,shipMark:new T.Vector4(...printAtlas.ship), time:0, eye:vec(), invVP:matrix(),
      directGain:vec(1,1,1),skyGain:vec(1,1,1),sunTint:vec().fromArray(initial,24),sunDir:vec().fromArray(initial,20),
      rosePlane:new T.Vector4(...rose.p,.5/rose.radius),roseAxis:vec(...rose.n),roseIndex:layers.length,
      gridDims:vec(...grid.dims),gridStart:vec(...grid.start),gridStep:vec(...grid.spacing),
      radarOrigin:vec(...world.radar),boatPosition:vec(),lightPoint:vec(...lightPoint),beaconAxis:vec(),beaconOn:0,pull:0,
      gi:1,mirrorVP:matrix(),mirrorPass:0,waterOn:1,delivered:vec(),callPower:0,
      stopCord:new T.Vector4(...release,0),stopPower:0,
      firePos:vectors(3),fireColour:vectors(3),fireRange:initial[31],
      fireTree:null,fireRoot:vec(-1,-1,-1),traceFire:0,cachedFire:-1,incidence:new T.Vector2(),origins:vectors(4),
      sunNearVP:matrix(),sunFarVP:matrix(),nearSun:this.nearSun.depthTexture,farSun:this.farSun.depthTexture,
      sunPixel:new T.Vector2(),canopyScale:1,
      flashVP:matrix(),flashDir:vec(),flashOrigin:vec(),flashColour:vec(),flashMap:this.spot.depthTexture,
      flashCone:vec(initial[37],initial[38],initial[36]),flashOn:0,lightning:0,
      bPosition:vectors(9),bNormal:vectors(9),bPower:vectors(9),
      angularRay:new T.Vector4(),aoSlices:3,
      clipDepth:new T.Vector2(1/this.camera.near-1/this.camera.far,1/this.camera.far),
      waterImage:this.dummy,sceneImage:this.image.texture,sceneDepth:this.image.depthTexture,
      air:this.haze.texture,bloomTex:this.bloom2.texture,
      pixel:new T.Vector2(1,1),sampleOffset:0,mist:1,ao:1,film:1,reliefQuality:1,exposure:4,whiteBalance:vec(1,1,1),strength:.2,rain:0,
    })
    const u=this.u
    this.lightWeather=lightWeather(this,initial)
    this.eaves=eaves(this)
    coastline(this,assets.range)
    this.launchHull=makeGeometry(launch().groups.values().next().value)
    condensation(this)
    projector(this,world.cinema)
    u.received={value:0}
    this.temporal=new Temporal(this)
    // Three caches the active program and uniform list on the material.
    // Keep one material per vertex layout so switching between a building,
    // an instance and a tinted vehicle never rebuilds that list. All use u.
    const solids=this.solids=material(this)
    const mapped=material(this,{defines:{MAPPED:1}})
    this.instancedSolids=material(this)
    const paint=material(this)
    const enamel=material(this,{polygonOffset:true,polygonOffsetFactor:-.14,polygonOffsetUnits:-1.1})
    const glass={defines:{WINDOW:1},transparent:true,depthWrite:false,forceSinglePass:true}
    const window=material(this,glass),windscreen=material(this,glass)
    fleet(this,world.vehicles,paint,windscreen,makeGeometry)
    this.stopAt=-Infinity
    receivers(this,world,makeGeometry)
    recorder(this,world,makeGeometry,enamel)
    deliveries(this,enamel,makeGeometry)
    dial(this,makeGeometry)
    flypast(this,enamel,makeGeometry)
    this.occlusion=new Occlusion(world.occluders)
    this.buildingFrustum=new T.Frustum()
    this.buildingVP=new T.Matrix4()
    this.buildings=[]
    this.objects=[]
    this.leafMeshes=[]
    this.cutout=[]
    this.cutoutCovers=[]
    const depth=earlyDepth(!!this.preload)
    for(const g of world.groups.values()){
      const mesh=new T.Mesh(makeGeometry(g),g.pass==='glass'?window:g.pass==='letters'?enamel:solids)
      mesh.matrixAutoUpdate=false // The district vertices are in world space.
      if(g.pass==='solid')this.rays.add(mesh.geometry)
      if(g.pass==='glass')mesh.layers.enable(3)
      if(g.pass==='leaf')this.leafMeshes.push(mesh)
      const bounds=mesh.geometry.boundingBox
      // Include the full throw of moving cloth, pull cords and grass.
      const hull=bounds.clone().expandByScalar(g.pass==='leaf'?1.47:.356)
      mesh.fireBounds=hull
      const cover=g.pass==='solid'?depth(mesh,g):null
      this.add(mesh,0,g.pass!=='glass'&&g.pass!=='letters'&&g.pass!=='rose')
      const split=g.pass==='solid'?splitSurfaces(mesh,g,mapped):null
      this.buildings.push({mesh,bounds,hull,range:g.range,counts:g.counts,cover,split})
    }
    this.updateGlass=glazing(this,window,world.vehicles)
    // Transparent draws remain depth-sorted. Either kind of glass can
    // request the one transmission copy for this camera.
    for(const pane of [window,windscreen]){
      pane.onBeforeRender=this.fireReceivers.pairs.get(pane).full.onBeforeRender=window.onBeforeRender
    }
    world.groups.clear()
    const sky=new T.Mesh(new T.BoxGeometry(1,1,1),new T.ShaderMaterial({
      uniforms:u,side:T.BackSide,depthWrite:false,vertexShader:skyV,fragmentShader:common+skyF,
    }))
    sky.frustumCulled=false
    sky.renderOrder=100
    this.scene.add(sky)
    const post=(frag,vars=u)=>new T.ShaderMaterial({
      vertexShader:screenV,fragmentShader:frag,uniforms:vars,depthTest:false,depthWrite:false,
    })
    this.fog=seaFog(this,post)
    // Share nearby horizon samples at full drawing-buffer resolution.
    // Lens exposures already integrate across the aperture and use the
    // independent per-ray shader, as do the inexpensive low tiers.
    u.contactField={value:null}
    this.horizon=post('#define CONTACT_FIELD\n'+common+horizon)
    const grade=source=>post(common+tone+finalF.replace('// horizon integral',source))
    this.final=grade(horizon)
    this.contactGrade=grade(contact)
    this.pendingPrograms.push(this.horizon,this.contactGrade)
    exposureMeter(this)
    this.blur=post(bloomF,uniforms({src:null,air:this.haze.texture,axis:new T.Vector2(),threshold:.21}))
    this.quad=new T.Mesh(new T.PlaneGeometry(2,2),this.final)
    this.quad.frustumCulled=false
    this.ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
    observationWheel(this,makeGeometry,shadow)
    peal(this,world,makeGeometry)
    this.bellTarget=vec(...world.peal.p)
    goodsLine(this,makeGeometry)
    hardware(this,world,makeGeometry)
    tally(this,makeGeometry)
    wildlife(this)
    movingShadows(this,world,shadow)
    this.fireReceivers.bindLights(u)
    ocean(this,world.blocks)
    if(this.preload)this.paperBoats=vigil(this)
    channelWatch(this)
    this.underwater=below(this)
    messenger(this,world,makeGeometry)
    firelight(this)
    this.rain=downpour(this)
    this.resetShadows()
  }
  add(mesh,range=0,cast=true){
    if(cast)mesh.layers.enable(1)
    this.scene.add(mesh)
    if(range){
      mesh.updateMatrixWorld()
      const bounds=new T.Box3().setFromObject(mesh)
      this.objects.push({mesh,range,bounds})
    }
  }
  resetShadows(){
    this.cacheFar=false
    this.lastSun.set(1e5,0,1e5)
  }
  resize(w,h,settings='high',density=devicePixelRatio,adaptive=1){
    const s=typeof settings==='string'?preset(settings,this.mobile):settings
    const {width:x,height:y,floor}=dimensions(w,h,density,s,this.mobile,adaptive,this.r.capabilities.maxTextureSize)
    this.scaleFloor=floor
    // Assigning canvas.width resets the drawing buffer even when it
    // hasn't changed, including on the transition from title to play.
    if(this.width!==x||this.height!==y)this.r.setSize(x,y,false)
    this.width=x;this.height=y
    this.camera.aspect=w/h
    this.camera.updateProjectionMatrix()
    this.image.setSize(x,y)
    this.temporal.resize(x,y)

    // Scale each pass independently. A smaller drawing buffer alone leaves
    // most of the vertex and shadow work untouched.
    const detail=this.detail=tiers.indexOf(s.detail)
    const shade=this.shadows=tiers.indexOf(s.shadows)
    const wet=this.reflectionLevel=reflections.indexOf(s.reflection)
    this.eco=detail===0
    this.u.reliefQuality.value=[.52,.78,1,1.5][detail]
    this.u.aoSlices.value=Math.max(1,tiers.indexOf(s.occlusion)+1)
    this.options.ao=s.occlusion==='off'?0:1
    this.options.temporal=s.antiAlias
    this.options.water=wet>0
    this.options.rays=s.fireShadows
    this.options.bounce=s.gi
    this.resizeMotion(shade)
    const near=Math.min(this.mobile?2048:4096,[1536,2560,3584,4096][shade])
    const far=Math.min(this.mobile?1536:3072,[1024,1792,2560,3072][shade])
    const spot=Math.min(this.mobile?768:1280,[448,704,1024,1280][shade])
    if(this.nearSun.width!==near||this.farSun.width!==far){
      if(this.nearSun.width!==near)setupDepth(this.r,this.nearSun,near)
      if(this.farSun.width!==far)setupDepth(this.r,this.farSun,far)
      this.u.sunPixel.value.set(1/near,1/far)
      this.resetShadows()
    }
    if(this.spot.width!==spot){
      // Also bind a valid comparison texture before the first torch frame.
      setupDepth(this.r,this.spot,spot)
    }
    this.haze.setSize(x,y)
    this.fog.resize(x,y,tiers.indexOf(s.volumetrics),wet)
    const div=[Infinity,3,2,1.55][wet]
    this.mirror.setSize(Math.max(1,Math.ceil(x/div)),Math.max(1,Math.ceil(y/div)))
    this.mirrorTime=-Infinity
    this.u.waterImage.value=this.dummy
    this.bloom1.setSize(Math.ceil(x/4),Math.ceil(y/4))
    this.bloom2.setSize(Math.ceil(x/4),Math.ceil(y/4))
    this.u.pixel.value.set(1/x,1/y)
  }
  renderDepth(cam,out){
    const {r,scene}=this
    if(cam.isOrthographicCamera){
      // The player determines detail. The actual light camera determines
      // visibility. Rain, near sun and far sun have different footprints.
      const volume=this.buildingFrustum.setFromProjectionMatrix(matrixOf(cam,this.buildingVP))
      this.arrangeCars(this.camera,'sun',0,Infinity,1,volume)
      this.arrange?.(this.camera,'sun',null,0,Infinity,1,volume)
    }
    scene.overrideMaterial=this.depthMaterial
    for(const item of this.cutout){item.visibleMaterial=item.mesh.material;item.mesh.material=item.depth}
    r.setRenderTarget(out)
    r.render(scene,cam)
    for(const item of this.cutout)item.mesh.material=item.visibleMaterial
    scene.overrideMaterial=null
  }
  sunMap(target,matrix,centre,radius){
    const c=this.shadowCamera
    c.left=c.bottom=-radius
    c.right=c.top=radius
    c.updateProjectionMatrix()
    c.position.copy(centre).addScaledVector(this.u.sunDir.value,337)
    c.lookAt(centre)
    matrixOf(c,matrix)
    this.renderDepth(c,target)
  }
  screen(m,dest){
    this.quad.material=m
    this.r.setRenderTarget(dest)
    this.r.render(this.quad,this.ortho)
  }
  prepare(camera,pass){
    // Mirrors see surfaces that the main camera does not. Cull each against
    // its own eye, and keep the sunlight and torch occluders independent.
    const shadow=pass==='sun'||pass==='torch'
    const mirror=pass==='mirror'
    const oc=this.occlusion
    const wetMirror=mirror&&this.u.immersed.value
    if(wetMirror)oc.limit=0
    else if(!shadow)oc.from(camera.position,mirror?this.u.mirrorPlane.value+.027:-Infinity)
    const clip=mirror?{below:!!wetMirror,y:this.u.mirrorPlane.value}:null
    const frustum=this.buildingFrustum
    const sun=pass==='sun',torch=pass==='torch'
    if(!sun)frustum.setFromProjectionMatrix(this.buildingVP.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    if(pass==='colour')this.fireReceivers.prepare(frustum,this.u)
    const zoom=shadow?1:magnification(camera)
    // Keep physical range separate from projected error. A long lens
    // resolves the surface but won't remove the fog between us and it.
    const mist=shadow?0:this.u.mist.value
    const reach=(86+Math.max(0,this.camera.position.y-7)*1.75)/Math.max(.01,mist)
    const bias=sun?1:torch?[2.38,1.54,1,.92][this.shadows]:
      mirror&&this.reflectionLevel===1?2.18:[1.87,1.29,1,.91][this.detail]
    const scale=bias*(mirror?2.05/this.mirror.height:torch?.00204:sun?.00134:1.05/this.height)
    const trim=(mirror?.704:1)/Math.max(1,Math.sqrt(bias))
    // At full desktop resolutions even a switchboard key can cover
    // thousands of shaded pixels. Farther away the extra vertices lose.
    const fineDepth=pass==='colour'&&this.width*this.height>=900000
    if(!shadow)this.coastalRange(camera.position,mist,mirror)
    for(const {mesh,bounds,hull,range,counts,cover,split} of this.buildings){
      const metres=bounds.distanceToPoint(camera.position)
      const d=metres/zoom
      const close=metres<reach&&(!range||d<range*trim)
      mesh.visible=close&&(sun||frustum.intersectsBox(hull)&&(torch||!oc.box(bounds))&&
        (!clip||(clip.below?hull.min.y<=clip.y:hull.max.y>=clip.y)))
      if(!mesh.visible)continue
      const limit=d*scale*(1+mist*Math.max(0,metres-9)/27)
      let k=grades.length-1
      while(k>0&&limit>grades[k])k--
      if(split)setSurfaceRange(mesh,split,k,counts[k],shadow)
      else districtRange(mesh,0,counts[k])
      if(!shadow&&cover){
        const {mask,above,broad,levels}=cover
        const count=mirror?above:fineDepth&&levels&&d<8?levels[k]:broad
        mask.visible=count>0&&(!mirror||this.u.mirrorPass.value===1&&this.u.mirrorPlane.value<=0)
        if(mask.visible)districtRange(mask,0,count)
      }
    }
    this.cast?.prepare(camera,pass)
    if(!sun){
      this.arrangeCars(camera,pass,mist,reach,bias)
      this.arrange?.(camera,pass,clip,mist,reach,bias)
    }
    if(!shadow){
      // On small targets the extra vertices cost more than shading
      // the overdraw. All resolutions retain the same colour pass.
      const cover=!mirror&&this.width*this.height>=900000
      if(this.coveredProps){
        const {full,cached}=this.coveredProps
        full.depthFunc=cached.depthFunc=cover?T.EqualDepth:T.LessEqualDepth
      }
      for(const {mesh,mask} of this.cutoutCovers){
        mask.visible=cover&&mesh.visible
        if(mask.visible)mask.count=mesh.count
      }
      this.fireReceivers.select(this.scene,mirror)
    }
  }
  reflection(dir){
    const {r,u,reflected:c,camera}=this
    const t=u.time.value,plane=u.mirrorPlane.value
    // Reduced reflections reproject the *last* mirror image with the VP
    // that made it. Refresh immediately for cuts, lamp cues, zoom, sharp
    // turns, rising water and every individual ray of a photographic plate.
    if(this.reflectionLevel===1&&!this.plate&&t>this.mirrorTime&&t-this.mirrorTime<.049&&
      this.mirrorEye.distanceToSquared(camera.position)<.16**2&&this.mirrorDir.dot(dir)>.9994&&
      this.mirrorLamp===u.flashOn.value&&Math.abs(u.lightning.value-this.mirrorFlash)<.09&&
      Math.abs(this.mirrorHeight-plane)<.022&&this.mirrorInside===u.immersed.value&&
      c.fov===camera.fov&&(this.temporal.stable||!this.options.temporal))return
    this.mirrorTime=t
    this.mirrorEye.copy(camera.position)
    this.mirrorDir.copy(dir)
    this.mirrorFlash=u.lightning.value
    this.mirrorLamp=u.flashOn.value
    this.mirrorHeight=plane
    this.mirrorInside=u.immersed.value
    c.copy(camera)
    // Water ripples can sample outside the current print tile.
    if(c.view?.enabled)c.clearViewOffset()
    c.position.y=2*u.mirrorPlane.value-c.position.y
    c.up.set(0,-1,0).applyQuaternion(camera.quaternion)
    c.up.y*=-1
    c.up.negate()
    c.lookAt(c.position.x+dir.x,c.position.y-dir.y,c.position.z+dir.z)
    matrixOf(c,u.mirrorVP.value)
    u.mirrorPass.value=this.u.immersed.value?2:1
    u.waterImage.value=this.dummy
    const visible=this.waterSurface.visible
    this.waterSurface.visible=false
    this.prepare(c,'mirror')
    // The reflected view finishes before the main camera needs its
    // colour and depth. Use the lower-left part of that same target,
    // then keep only the fogged reflection for the street and sea.
    const {image,mirror}=this
    image.viewport.set(0,0,mirror.width,mirror.height)
    image.scissor.copy(image.viewport)
    image.scissorTest=true
    r.setRenderTarget(image)
    r.render(this.scene,c)
    image.scissorTest=false
    image.viewport.set(0,0,image.width,image.height)
    image.scissor.copy(image.viewport)
    this.waterSurface.visible=visible
    u.waterImage.value=this.fog.reflection(c)
    u.mirrorPass.value=0
  }
  render(frame,time){
    const {camera,r,u,options:o}=this
    r.info.reset()
    if(this.plate)this.plate.shift(camera)
    else this.temporal.begin(this)
    u.sampleOffset.value=this.plate?this.plate.phase:(this.temporal.index*5%12)/12
    camera.updateMatrixWorld()
    const p=camera.position,dir=camera.getWorldDirection(this.eyeDirection)
    u.time.value=time
    const rain=this.lightWeather(time)
    this.pressGrass?.(frame,time)
    this.scatter?.(time,p)
    // One pair of rotating Fresnel lenses. A flash passes every four seconds.
    const phase=time*Math.PI/4
    u.beaconOn.value=frame[12]&32768?1:0
    u.beaconAxis.value.set(Math.sin(phase),-.079,Math.cos(phase)).normalize()
    if(!(frame[12]&(1<<17)))this.crossingAt=null
    else if(this.crossingAt==null)this.crossingAt=time
    this.boat=passage(this.crossingAt==null?-1:time-this.crossingAt)
    u.boatPosition.value.set(this.boat.x,tide,this.boat.z)
    const age=2.434-frame[125]
    u.pull.value=frame[125]>0?Math.min(1,age*8)*Math.min(1,frame[125]*2.76):0
    this.swingBell(time)
    this.updateWheel(frame[127]||0)
    this.updateSea(p,dir,time)
    const nearFires=this.highWater?null:this.updateFire(time,p)
    this.updateLine(frame[12],time,p)
    this.updateLuggage(frame,p)
    this.updateTally(frame[12],time,p)
    const stop=request(time-this.stopAt)
    u.stopCord.value.w=stop.pull
    u.stopPower.value=stop.power
    this.updateReceivers(frame,time,p)
    this.updateBench(frame,time,p)
    this.updateRecorder(frame,time,p)
    this.updatePost(frame,time,p)
    this.dial({progress:frame[12],time,eye:p})
    this.updateFlight(time)
    this.updateFlock(frame,time,p)
    this.updateCetaceans(frame,time,p)
    this.cast?.refresh(p)
    this.fog.breath.update(time)
    this.updatePrints(p,frame)
    this.updateReel(p,frame,time)
    u.received.value=frame[12]&0xffff
    const developed=Math.floor(frame[12]/2**tray)%2
    u.printAge.value=developed?Math.min(8,time-(this.developAt??-Infinity)):-1
    u.eye.value.copy(p)
    u.invVP.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse)
    const m=camera.projectionMatrix.elements
    u.angularRay.value.set(2/m[0],2/m[5],(m[8]-1)/m[0],(m[9]-1)/m[5])
    u.gi.value=o.bounce?1:0
    u.waterOn.value=o.water?1:0
    u.traceFire.value=o.rays?1:0
    const bell=this.pealing||frame.panel?.id===26
    const inspect=frame.panel?.id===27||bell
    u.flashOn.value=inspect?1:this.inReturn||this.atScreen||frame[133]||frame.panel?.id?0:frame[11]
    // Jacket lamp. The hot centre crosses the gaze at about 3.2 m.
    this.torchCamera.quaternion.copy(camera.quaternion)
    this.torchCamera.rotateY(.01882).rotateX(.03538)
    u.flashOrigin.value.copy(this.plate?.centre||p).add(this.lightOffset.set(.059,-.111,-.065).applyQuaternion(camera.quaternion))
    u.flashColour.value.fromArray(frame,32).multiplyScalar(frame[35]/frame[23])
    if(bell){
      const aim=u.flashDir.value.copy(this.bellTarget)
      aim.y-=1.271
      this.torchCamera.position.copy(u.flashOrigin.value)
      this.torchCamera.lookAt(aim)
      u.flashColour.value.set(8.12,6.72,4.8)
    }else if(inspect){
      // A warm inspection light mounted on the underside of the gantry.
      u.flashOrigin.value.set(-125.983,3.478,27.578)
      this.torchCamera.position.copy(u.flashOrigin.value)
      this.torchCamera.lookAt(-125.689,3.104,26.164)
      u.flashColour.value.set(2.136,1.417,.813)
    }
    this.torchCamera.getWorldDirection(u.flashDir.value)
    for(let i=0;i<9;i++){
      u.bPosition.value[i].fromArray(frame,40+9*i)
      u.bNormal.value[i].fromArray(frame,43+9*i)
      u.bPower.value[i].fromArray(frame,46+9*i).multiplyScalar(1/frame[23])
    }
    for(let i=0;i<3;i++){
      const fire=nearFires?.[i]?.source
      if(!fire){u.firePos.value[i].setScalar(1e4);continue}
      const t=time+fire.phase
      u.fireRoot.value.setComponent(i,fire.root)
      const jiggle=.93+.075*Math.sin(t*9)+.065*Math.sin(t*16+.5)+.054*Math.sin(t*31)
      u.firePos.value[i].fromArray(fire.p).add(this.lightOffset.set(.037*Math.sin(t*12),.24+.18*jiggle,.045*Math.sin(t*6)))
      u.fireColour.value[i].fromArray(frame,28).multiplyScalar(jiggle*fire.s*fire.s*frame[27]/frame[23])
    }
    this.scene.updateMatrixWorld()
    this.drawingPose=++this.poseSerial
    this.updateShadows(p,time)
    this.traceIncident?.(camera,time,nearFires?.[0]?.source)
    const zoom=magnification(camera)
    for(const {mesh,bounds,range} of this.objects)mesh.visible=bounds.distanceToPoint(p)<range*zoom&&
      (!this.highWater||!mesh.userData.hearth)
    const gatherRain=rain>0&&this.eaves.needs(p)
    if(gatherRain||!this.cacheFar||p.distanceTo(this.lastSun)>10)this.prepare(camera,'sun')
    if(gatherRain)this.eaves.update(p)
    if(!this.cacheFar){
      this.shadowCamera.layers.enable(6)
      this.sunMap(this.farSun,u.sunFarVP.value,vec(0,5,-4),253)
      this.shadowCamera.layers.disable(6)
      this.cacheFar=true
    }
    if(p.distanceTo(this.lastSun)>10){
      this.lastSun.copy(p)
      this.sunMap(this.nearSun,u.sunNearVP.value,p,33)
    }
    this.shadowLeaves?.(time,this.motionAtlas,this.motionAtlas.height)
    if(u.flashOn.value){
      const c=this.torchCamera
      c.position.copy(u.flashOrigin.value)
      matrixOf(c,u.flashVP.value)
      this.prepare(c,'torch')
      this.renderDepth(c,this.spot)
    }
    this.updateGlass(time,rain)
    this.updateRings(rain,p,frame[16])
    this.rain.visible=false
    if(this.highWater)this.paperBoats??=vigil(this)
    this.paperBoats?.(p,time,!!this.highWater)
    this.underwater(p,time)
    this.captureBodies()
    this.room=roomAt(this.rooms,p)
    if(o.water&&(this.waterSurface.visible||this.plate||seesStreet(camera,this.room.interior))){
      this.reflection(dir)
    }else{
      this.mirrorTime=-Infinity
      u.waterImage.value=this.dummy
    }
    this.rain.visible=rain>.001&&!u.immersed.value
    this.prepare(camera,'colour')
    for(const k of ['ao','film'])u[k].value=o[k]
    const gain=this.room.name==='bridge'?.48:this.room.name==='trolley'?.812:1.436
    // The canopy encloses a valley with a bright clearing around the glasshouse.
    // Ease the pupil in over several metres as the streets disappear.
    const forest=Math.min(-p.x-57,p.z-61,17-p.y,Math.max(Math.abs(p.x+109)-9.8,Math.abs(p.z-108)-10.9))
    const shelter=T.MathUtils.smoothstep(forest,-1,9)
    const target=1+Math.max(this.room.amount*gain,1.19*shelter)
    const dt=Math.max(0,time-(this.previousTime??time))
    this.previousTime=time
    const adapt=(this.temporal.stable===0&&o.temporal)?1:1-Math.exp(-dt*(target>this.adaption?1.84:3.1))
    this.adaption+=(target-this.adaption)*adapt
    u.exposure.value=o.exposure*this.adaption
    u.strength.value=o.bloom
    r.setRenderTarget(this.image)
    r.render(this.scene,camera)
    this.drawingPose=0
    this.fog.integrate()
    if(!this.plate?.framed)this.updateExposure?.(dt,this.temporal.stable===0&&o.temporal)
    if(o.bloom>0){
      const b=this.blur.uniforms
      b.src.value=this.image.texture
      b.threshold.value=.23
      b.axis.value.set(1.35/this.bloom1.width,0)
      this.screen(this.blur,this.bloom1)
      b.src.value=this.bloom1.texture
      b.axis.value.set(0,1.35/this.bloom1.height)
      b.threshold.value=0
      this.screen(this.blur,this.bloom2)
      u.bloomTex.value=this.bloom2.texture
    }else u.bloomTex.value=this.dummy
    if(this.plate)return this.plate.integrate(this)
    const share=o.ao>.01&&u.aoSlices.value>=3
    if(share){
      // History lives in prev. The next resolve will overwrite out after
      // the grade has consumed this field, so it can serve as scratch.
      this.screen(this.horizon,this.temporal.out)
      u.contactField.value=this.temporal.out.texture
    }
    this.screen(share?this.contactGrade:this.final,this.temporal.input)
    this.temporal.finish(this)
  }
}
