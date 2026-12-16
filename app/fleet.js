import * as T from 'three'
import {carModel} from '../world/motor.js'
import {address} from '../world/addresses.js'
import {positions} from '../world/reflections.js'
import {placement} from './scans.js'

// Share the body, glazing and interior across the town. Plates and tyres
// are separate objects. A mirror and the eye can choose different LODs.
// Use the opaque middle shell for the fire occluders and static bake.
export function fleet(view,vehicles,glass,geometry){
  const classes=new Map()
  for(const [id,{p,yaw,style,tint}] of vehicles.entries()){
    if(!classes.has(style))classes.set(style,[])
    const matrix=placement({p,yaw,s:1})
    const center=new T.Vector3(p[0],p[1]+.727,p[2])
    const colour=new T.Color().fromArray(tint).multiplyScalar(1/255)
    const cell=positions[address(p)]??-1
    classes.get(style).push({matrix,colour,sphere:new T.Sphere(center,2.689),cell,id})
  }
  const groups=[]
  for(const [style,items] of classes){
    const tiers=[0,1,2].map(tier=>{
      const layers=[]
      for(const g of carModel(style,tier).values()){
        const solid=g.pass==='solid'
        const geom=geometry(g)
        geom.setAttribute('cell',new T.InstancedBufferAttribute(new Float32Array(items.length),1)
          .setUsage(T.DynamicDrawUsage))
        view.preload?.geometry.add(geom)
        const mesh=new T.InstancedMesh(geom,solid?view.solids:glass,items.length)
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
        mesh.setColorAt(0,items[0].colour)
        mesh.instanceColor.setUsage(T.DynamicDrawUsage)
        mesh.frustumCulled=false
        if(solid&&tier===1)for(const item of items)view.rays.add(geom,item.matrix)
        view.add(mesh,0,solid)
        layers.push(mesh)
      }
      return layers
    })
    groups.push({tiers,items})
  }
  const planes=new T.Frustum(),vp=new T.Matrix4()
  view.arrangeCars=(camera,pass,mist=0,reach=Infinity,bias=1,casters=null)=>{
    const sun=pass==='sun',torch=pass==='torch',mirror=pass==='mirror'
    const p=camera.position
    const scale=bias*(mirror?2.143:1.)*(view.mobile?1.31:1)*Math.tan(camera.fov*Math.PI/360)/.589
    const frustum=sun?casters:planes.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    for(const {tiers,items} of groups){
      for(const layers of tiers)for(const m of layers){m.count=0;m.fireContact=false}
      for(const {sphere,matrix,colour,cell,id} of items){
        if(view.skipVehicle===id&&!sun)continue
        if(frustum&&!frustum.intersectsSphere(sphere))continue
        const {x,y,z}=sphere.center
        if(!sun&&!torch&&view.occlusion.hides(x,y,z,2.61,1.03,2.61))continue
        const metres=sphere.center.distanceTo(p)
        if(metres>reach+sphere.radius)continue
        const d=sun?19:metres*scale*(torch?1.97:1+mist*Math.max(0,metres-9)/27)
        const tier=d<15?0:d<43?1:2
        const lit=pass==='colour'&&view.fireReceivers.sphere(sphere.center,3.3)
        for(const m of tiers[tier]){
          if(lit)m.fireContact=true
          m.geometry.attributes.cell.setX(m.count,cell)
          m.setColorAt(m.count,colour)
          m.setMatrixAt(m.count++,matrix)
        }
      }
      for(const layers of tiers)for(const m of layers){
        m.visible=m.count>0
        if(m.visible){
          m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true
          m.geometry.attributes.cell.needsUpdate=true
        }
      }
    }
  }
}
