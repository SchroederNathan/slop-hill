import {setupDepth} from './depth-target.js'
import * as T from 'three'
import {gondola,rotor,spindle,radius,carCount,bearing} from '../world/midway.js'

// Keep a single set of spokes and one instanced mesh per car paint. Their
// transforms also feed the flashlight and the wheel's own sun depth texture.
export function observationWheel(view,geometry,shadow){
  const centre=new T.Vector3(...spindle)
  const up=new T.Vector3(0,1,0),axis=new T.Quaternion().setFromAxisAngle(up,bearing)
  const layer=3
  const wheel=new T.Group()
  wheel.position.copy(centre)
  wheel.quaternion.copy(axis)
  view.scene.add(wheel)
  view.torchCamera.layers.enable(layer)
  const ring=new T.Group()
  wheel.add(ring)
  for(const g of rotor().groups.values()){
    const mesh=new T.Mesh(geometry(g),view.solids)
    mesh.layers.enable(layer)
    ring.add(mesh)
  }
  const cabins=Array.from({length:4},(_,i)=>{
    const shape=gondola(i).groups.values().next().value
    const mesh=new T.InstancedMesh(geometry(shape),view.instancedSolids,carCount/4)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.layers.enable(layer)
    wheel.add(mesh)
    return mesh
  })
  const bounds=new T.Sphere(new T.Vector3(),radius+3)
  for(let c of cabins)c.boundingSphere=bounds
  const vp=new T.Matrix4(),mat=new T.Matrix4()
  const depth=shadow(view.mobile?768:1536)
  setupDepth(view.r,depth)
  const c=new T.OrthographicCamera(-23,23,23,-23,.2,172)
  c.layers.set(layer)
  Object.assign(view.u,{
    wheelShade:{value:depth.depthTexture},wheelVP:{value:vp},wheelHub:{value:centre},
  })
  let previousAngle=Infinity
  const lastSun=new T.Vector3()
  view.updateWheel=angle=>{
    const {u,r,scene}=view
    if(angle===previousAngle&&lastSun.equals(u.sunDir.value))return
    previousAngle=angle
    lastSun.copy(u.sunDir.value)
    ring.rotation.z=angle
    for(let i=0;i<carCount;i++){
      const q=angle+2*Math.PI*i/carCount
      // Each bucket swings freely under the pivot. The small steady-state
      // deflection follows the lateral component of centripetal acceleration.
      const tilt=.046*Math.sin(q)*Math.min(1,angle*7,(Math.PI*2-angle)*7)
      mat.makeRotationZ(tilt).setPosition(radius*Math.sin(q),-radius*Math.cos(q),0)
      cabins[i%4].setMatrixAt(i>>2,mat)
    }
    for(let mesh of cabins)mesh.instanceMatrix.needsUpdate=true
    c.position.copy(centre).addScaledVector(lastSun,41)
    c.lookAt(centre)
    c.updateMatrixWorld()
    vp.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
    // This independent map is drawn before the global pose update.
    wheel.updateMatrixWorld()
    scene.overrideMaterial=view.depthMaterial
    r.setRenderTarget(depth)
    r.render(scene,c)
    scene.overrideMaterial=null
  }
}
