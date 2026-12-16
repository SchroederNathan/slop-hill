// Moving objects must not be frozen into either city cascade. Give each
// group a separate camera but share one depth sampler. Moving objects
// fill the four smaller tiles at left, passing wind fills the right half.
// Scissoring preserves the last frame of machinery that's come to a stop.
import * as T from 'three'
import {setupDepth} from './depth-target.js'
import {pressure,localShadows} from './cast/umbra.js'

const vec=()=>new T.Vector3()
export function movingShadows(view,world,shadow){
  const {u,r,scene}=view
  // Defer allocation until the saved preset is known. Four moving
  // shadow tiles and the canopy share the same texture and sampler.
  const map=view.motionAtlas=shadow(4,2)
  map.scissorTest=true
  pressure(view)
  const local=localShadows(view,world.lights)
  const matrices=Array.from({length:4},()=>new T.Matrix4())
  const bounds=matrices.map(()=>new T.Vector4(0,0,0,0))
  Object.assign(u,{
    motionMap:{value:map.depthTexture},
    motionVP:{value:matrices},motionZone:{value:bounds},
  })
  const camera=new T.OrthographicCamera()
  camera.layers.set(2)
  camera.layers.enable(4)
  const goods=vec().fromArray(world.freight)
  const bell=vec().fromArray(world.peal.p)
  const tiles=matrices.map(()=>({lastSun:vec(),stamp:-Infinity,centre:vec()}))
  view.resizeMotion=quality=>{
    const span=(view.mobile?[384,512,512,512]:[512,768,1024,1024])[quality]
    // Keep the projected canopy at its previous density. The other
    // tiles can now shrink without reducing detail on tree silhouettes.
    const leaves=[768,1280,1536,2048][quality]*(view.mobile?.5:1)
    u.canopyScale.value=leaves/(2*span)
    if(map.height===span*2)return
    setupDepth(r,map,4*span,2*span)
    for(const tile of tiles)tile.stamp=-Infinity
  }
  function draw(i,centre,radius,reach,range,eye,stamp){
    const bound=bounds[i],tile=tiles[i],sun=u.sunDir.value
    if(eye.distanceToSquared(centre)>range*range){
      bound.w=0
      return
    }
    bound.set(centre.x,centre.y,centre.z,reach*reach)
    if(tile.stamp===stamp&&tile.lastSun.equals(sun)&&tile.centre.equals(centre))return
    tile.stamp=stamp
    tile.lastSun.copy(sun)
    tile.centre.copy(centre)
    camera.left=camera.bottom=-radius
    camera.right=camera.top=radius
    camera.near=.2
    camera.far=reach*2
    camera.updateProjectionMatrix()
    camera.position.copy(centre).addScaledVector(sun,reach)
    camera.lookAt(centre)
    camera.updateMatrixWorld()
    matrices[i].multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    const span=map.height/2
    map.viewport.set((i%2)*span,(i>>1)*span,span,span)
    map.scissor.copy(map.viewport)
    scene.overrideMaterial=view.depthMaterial
    r.setRenderTarget(map)
    r.render(scene,camera)
    scene.overrideMaterial=null
  }
  view.updateShadows=(p,time)=>{
    // Reserve tile zero for mobile lamp and fire shadows.
    local(view.cast?.closest)
    if(p.distanceToSquared(view.deckCentre)<19*19){
      draw(1,view.deckCentre,1.02,2.51,19,p,view.deckStamp)
    }else draw(1,bell,5.1,11,78,p,time-view.bellAt<26||view.nearFlock?time:-1)
    if(view.observing&&p.distanceToSquared(view.blowCentre)<67*67){
      draw(2,view.blowCentre,14.5,29,67,p,time)
    }else draw(2,goods,12,22,63,p,view.bagStamp)
    // The square is well outside the range of the market machinery.
    // Reuse that tile for the length of the flight and the long shadow
    // down on Quay Street. Keep enough depth to reach the road.
    if(view.cast?.near){
      camera.layers.enable(7)
      draw(3,p,14.55,32,1,p,time+view.cast.revision*.000001)
      camera.layers.disable(7)
    }else if(view.inFlight&&p.distanceToSquared(view.tallyCentre)>47*47){
      draw(3,view.aircraftCentre,11.732,124,169,p,time)
    }else if(view.nearFlock&&p.distanceToSquared(view.tallyCentre)>47*47){
      // No moving machinery here. Give the spare tile to the birds and
      // follow the player so the silhouettes can cross the deck and street.
      draw(3,p,23.47,74,1,p,time)
    }else draw(3,view.tallyCentre,5.14,15,47,p,time)
  }
}
