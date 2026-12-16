import {strict as assert} from 'node:assert'
import * as T from 'three'
import {fragment} from '../world/fragments.js'
import {build} from '../world/index.js'
import {random,TAU} from '../world/build.js'
import catalogue from '../world/catalogue.js'
import {culler} from '../app/visibility.js'
import {FireReceivers} from '../app/fire-receivers.js'
import {Occlusion} from '../app/occlusion.js'

const world=build()
const oc=new Occlusion(world.occluders)
const groups=new Map(),camera=new T.PerspectiveCamera(61,1.778,.06,512)
let count=0
for(const {id,p,s} of [...world.plants,...world.props,...world.pieces]){
  const pieces=typeof id==='number'
  if(!groups.has(id))groups.set(id,{items:[],meshes:[],span:pieces?1:Math.max(...catalogue[id].size)})
  const [x,y,z]=p,scale=Array.isArray(s)?Math.max(...s):s
  const point=new T.Vector3(x,y,z)
  const bounds=!pieces&&Math.max(...catalogue[id].size)>10?new T.Box3().setFromCenterAndSize(point,new T.Vector3(...catalogue[id].size).multiplyScalar(scale)):null
  const hull=pieces?null:new T.Box3().setFromCenterAndSize(point,new T.Vector3(...catalogue[id].size).multiplyScalar(scale))
  // A unique last entry identifies the placement in the actual GPU
  // upload. Give every other component nontrivial source precision.
  const index=count++,matrix=new T.Matrix4()
  for(let k=0;k<15;k++)matrix.elements[k]=Math.sin(index+k*.19)*scale
  matrix.elements[15]=index
  groups.get(id).items.push({x,y,z,scale,bounds,hull,matrix,index})
}
const actual=new Int8Array(count),expected=new Int8Array(count)
const original=new Float32Array(count*16)
for(const {items} of groups.values())for(const {index,matrix} of items)matrix.toArray(original,index*16)
// Light-space culling uses a unit sphere at the placement origin.
for(const id of groups.keys()){
  if(typeof id!=='number')continue
  const {p}=fragment(id)
  for(let j=0;j<p.length;j+=3)assert(Math.hypot(p[j],p[j+1],p[j+2])<=1)
}
const batches=Array.from(groups.values()),receivers=new FireReceivers()
const scene=new T.Scene(),geometry=new T.BufferGeometry(),material=new T.MeshBasicMaterial()
for(const [id,g] of groups)for(let t=0;t<(typeof id==='number'?1:3);t++){
  const mesh=new T.InstancedMesh(geometry,material,g.items.length)
  scene.add(mesh)
  g.meshes.push(mesh)
}
receivers.index(batches,world.fires.map((f,i)=>({...f,root:i})))
let split=0
for(const g of batches)for(const [t,mesh] of g.meshes.entries()){
  for(const m of [mesh,mesh.fireBatch]){
    if(!m)continue
    m.tier=t
    m.lit=m===mesh.fireBatch
  }
}
const planes=new T.Frustum(),vp=new T.Matrix4(),sphere=new T.Sphere()
function reference(mobile,pass,clip,mist,reach,bias){
  const p=camera.position,shadow=pass==='torch'||pass==='sun',mirror=pass==='mirror'
  const zoom=shadow?1:Math.max(1,Math.tan(61*Math.PI/360)/Math.tan(camera.fov*Math.PI/360))
  planes.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  for(const [id,{items,span}] of groups){
    const piece=typeof id==='number'
    for(const {x,y,z,scale,index,bounds,hull} of items){
      const s=scale*span
      const d2=(p.x-x)**2+(p.y-y)**2+(p.z-z)**2
      const limit=s>17?431:piece?Math.min(77,(8+s*105)*(mobile?.7:1)):shadow?200:Math.min(255,20+s*38)
      if(Math.sqrt(d2)/zoom>limit)continue
      if(bias>1){
        if(piece&&Math.sqrt(d2)*bias>limit*zoom)continue
        if(shadow&&s<.25&&Math.sqrt(d2)*bias>6*zoom)continue
      }
      sphere.center.set(x,y+s*.32,z)
      sphere.radius=s*.96
      if(pass!=='sun'&&!(hull?planes.intersectsBox(hull):planes.intersectsSphere(sphere)))continue
      if(hull&&clip&&(clip.below?hull.min.y>clip.y:hull.max.y<clip.y))continue
      if(!shadow&&d2>9&&(hull?oc.box(hull):oc.hides(x,y+s*.32,z,s,s,s)))continue
      if(mirror&&s<.14&&d2/zoom**2>10)continue
      const nearest=bounds?bounds.distanceToPoint(p):Math.sqrt(d2)
      if(nearest-s>reach)continue
      const d=bias*(mirror?1.953:pass==='torch'?1.81:1.)*(nearest+mist/32*Math.max(nearest-7,0)*nearest)/(mobile?.73:1)/zoom
      if(mirror&&d>32+s*39)continue
      expected[index]=piece||d<Math.min(22,6*s+.85)?0:d<Math.min(58,16*s+6)?1:2
    }
  }
}
const rand=random(7188)
let checks=0,views=0,visited=0,submitted=0
const gpu=new Map(),versions=new Map()
let transfers=0,words=0,skipped=0,repeats=0
for(const mobile of [false,true]){
  const arrange=culler(batches,oc,mobile,receivers)
  for(let i=0;i<64;i++){
    camera.fov=i<25||i>=48?61:i%4===0?75:i%2===1?10.6:22
    camera.updateProjectionMatrix()
    const x=i?rand(-153,153):-1.82,z=i?rand(-161,154):31.8,y=i?rand(1.4,15.2):1.65
    const yaw=i?rand(-TAU,TAU):-.059
    for(const pass of ['sun','torch','mirror','colour']){
      camera.position.set(x,pass==='mirror'?-y:y,z)
      camera.rotation.set(rand(-.65,.08),yaw,0,'YXZ')
      camera.updateMatrixWorld()
      oc.from(camera.position,pass==='mirror'?.027:-Infinity)
      actual.fill(-1)
      expected.fill(-1)
      const clip=pass==='mirror'?{below:i%4===0,y:i%2===0?1.26:0}:null
      const mist=pass==='sun'||pass==='torch'||i%3===1?0:i%3===0?1.05:.654
      const reach=86/mist
      // Shadow and mirror passes see every placement in one batch.
      // Colour passes split eligible instances between the two shaders.
      receivers.active=i%3===0?-1:i%3===1?0:(1<<i)
      const tier=i%4
      const bias=i<38||pass==='sun'?1:pass==='torch'?[2.38,1.54,1,.92][tier]:
        pass==='mirror'&&tier===1?2.18:[1.87,1.29,1,.91][tier]
      const tested=arrange(camera,pass,clip,mist,reach,bias)
      reference(mobile,pass,clip,mist,reach,bias)
      if(pass==='colour'||pass==='mirror'){
        visited+=tested
        views++
      }
      for(const m of scene.children){
        if(!m.visible)continue
        assert(m.count<=m.instanceMatrix.count)
        const data=m.instanceMatrix.array
        for(let j=0;j<m.count*16;j+=16){
          const id=data[j+15]
          assert.equal(actual[id],-1)
          actual[id]=m.tier
          if(m.lit)split++
          for(let k=0;k<16;k++)assert.equal(data[j+k],original[id*16+k])
        }
        if(m.fireContact)assert(pass==='colour'&&receivers.active)
        const a=m.instanceMatrix
        if(!gpu.has(a))gpu.set(a,new Float32Array(a.array.length).fill(NaN))
        const target=gpu.get(a)
        const pending=a.updateRanges.length
        if(pending){
          assert.equal(pending,1)
          assert.notEqual(versions.get(a),a.version)
          const [{start,count}]=a.updateRanges
          assert(start>=0&&count>0&&start+count<=a.array.length)
          assert.equal(start%16,0);assert.equal(count%16,0)
          if((submitted+checks)%7===3){
            // Simulate an extra cull during a light pass that never submits.
            skipped++
          }else{
            target.set(data.subarray(start,start+count),start)
            transfers++
            words+=count
            versions.set(a,a.version)
            a.clearUpdateRanges()
          }
        }else assert.equal(versions.get(a),a.version)
        if(!a.updateRanges.length){
          const n=16*m.count
          for(let k=0;k<n;k++)if(target[k]!==data[k])throw Error('Stale pose '+k)
        }
        submitted+=m.count
      }
      const diff=actual.findIndex((a,j)=>a!==expected[j])
      assert.equal(diff,-1,'LOD mismatch for '+diff+' in '+pass)
      // A second cull from the same eye must not dirty any slot.
      for(const m of scene.children)if(m.visible)m.saved=m.instanceMatrix.version
      arrange(camera,pass,clip,mist,reach,bias)
      for(const m of scene.children)if(m.visible){
        assert.equal(m.instanceMatrix.version,m.saved)
        repeats++
      }
      checks+=count
    }
  }
}
assert(split>0&&visited<views*count*.5)
console.log({count,checks,submitted,split,averageVisited:Math.round(visited/views)})

assert(skipped&&transfers&&repeats)
console.log({transfers,words,skipped,repeats})
