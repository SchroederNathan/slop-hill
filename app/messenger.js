import * as T from 'three'
import {steamer,eyelet,davit,hook,basket,sling,drop,hanger} from '../world/keepsake.js'
import {District,clamp} from '../world/build.js'
import {has} from './story.js'

const point=(...p)=>new T.Vector3(...p)
export const crossingTime=4.1
const spans=18

export function messenger(view,world,geometry){
  const make=model=>new T.Mesh(geometry(model.groups.values().next().value),view.solids)
  const toy=make(steamer()),tray=make(basket()),post=make(davit())
  const stern=new District()
  hanger(stern)
  const ring=make(stern.finish())
  view.ferry.add(ring)
  const rope=new T.InstancedMesh(geometry(sling().groups.values().next().value),view.instancedSolids,spans)
  rope.instanceMatrix.setUsage(T.DynamicDrawUsage)
  rope.frustumCulled=false
  view.add(post)
  post.position.fromArray(hook)
  view.add(toy,0,false)
  view.add(tray,0,false)
  view.add(rope,0,false)
  for(const mesh of [tray,rope,ring,toy])mesh.layers.enable(2)
  const table=point().fromArray(world.signals.find(s=>s[0]===17),1)
  table.y-=.115
  const anchor=point(...hook),end=point(),bridge=point(),old=point(),d=point()
  const m=new T.Object3D(),up=point(0,1,0)
  let onTable=false
  view.returnAt=-Infinity
  view.updateLine=(bits,time,eye)=>{
    const pickedUp=has(bits,17),returned=has(bits,18)
    const docked=view.boat.moored&&pickedUp
    if(onTable!==!pickedUp){
      onTable=!pickedUp
      if(onTable)toy.layers.enable(1)
      else toy.layers.disable(1)
      view.resetShadows()
    }
    toy.visible=onTable||docked&&returned
    if(onTable){
      toy.position.copy(table)
      toy.rotation.set(0,-1.351,0)
    }
    tray.visible=rope.visible=docked&&eye.distanceToSquared(anchor)<82*82
    if(!tray.visible){if(!onTable)toy.visible=false;return}
    view.ferry.localToWorld(end.fromArray(eyelet))
    // Hang from the same curve as the visible cable. The messenger dips as
    // weight moves to mid-span and settles when the trolley meets the stop.
    const age=time-view.returnAt,k=returned?clamp((age-.43)/crossingTime):0
    const t=k*k*(3-2*k),bump=age-.43-crossingTime
    const sag=.086+.063*4*t*(1-t)
    function at(out,f){
      out.lerpVectors(anchor,end,f)
      out.y-=sag*4*f*(1-f)
      return out
    }
    old.copy(anchor)
    for(let i=0;i<spans;i++){
      at(bridge,(i+1)/spans)
      m.position.lerpVectors(old,bridge,.5)
      d.subVectors(bridge,old)
      m.scale.y=d.length()
      m.quaternion.setFromUnitVectors(up,d.normalize())
      m.updateMatrix()
      rope.setMatrixAt(i,m.matrix)
      old.copy(bridge)
    }
    rope.instanceMatrix.needsUpdate=true
    const swing=Number.isFinite(bump)&&bump>0?.103*Math.sin(5.36*bump)*Math.exp(-1.54*bump):0
    tray.position.copy(at(bridge,t))
    tray.rotation.set(.017*Math.sin(time*2.837),.04*Math.sin(time*.89),
      .026*Math.sin(2.139*time)+.064*Math.sin(2*Math.PI*k)-swing)
    if(returned){
      toy.rotation.copy(tray.rotation)
      toy.position.set(0,-drop+.002,0).applyQuaternion(tray.quaternion).add(tray.position)
    }
  }
}
