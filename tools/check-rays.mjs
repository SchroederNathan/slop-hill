import * as T from 'three'
import assert from 'node:assert/strict'
import {FireRays} from '../app/fire-rays.js'
import {random} from '../world/build.js'

const fires=[{p:[0,1,0]},{p:[16,1,-5]},{p:[33,1,3]}]
const trees=new FireRays(fires)
const rng=random(3928)
const triangles=[]
for(let n=0;n<41;n++){
  const [x,,z]=fires[n%2].p
  const geo=new T.BoxGeometry(rng(.16,1.66),rng(.31,1.76),rng(.2,.87))
  const m=new T.Matrix4().makeRotationY(rng(-2,2)).setPosition(x+rng(-4,4),rng(.6,1.87),z+rng(-3,3))
  trees.add(geo,m)
  const idx=geo.index.array
  const pos=k=>new T.Vector3().fromBufferAttribute(geo.attributes.position,idx[k]).applyMatrix4(m)
  for(let i=0;i<idx.length;i+=3)triangles.push([pos(i),pos(i+1),pos(i+2)])
}
const texture=trees.finish()
const data=texture.image.data
assert.equal(fires[2].root,-1)
assert(fires[1].root>fires[0].root)
const load=offset=>new T.Vector3().fromArray(data,offset*4)
const spot=new T.Vector3()
let blocked=0,clear=0,maxTests=0
for(let i=0;i<2048;i++){
  const fire=fires[i%2]
  const p=new T.Vector3(...fire.p).add(new T.Vector3(rng(-5,5),rng(-.8,2.3),rng(-4,4)))
  const target=new T.Vector3(...fire.p)
  const ray=new T.Ray(p,target.clone().sub(p).normalize())
  const distance=target.distanceTo(p)
  function hit(a,b,c){
    if(!ray.intersectTriangle(a,b,c,false,spot))return false
    const t=spot.distanceTo(p)/distance
    return t>.003&&t<.991
  }
  let at=fire.root,found=false,tests=0
  const end=data[4*at+3]
  while(at<end){
    assert(++tests<=116)
    const box=new T.Box3(load(at),load(at+1))
    if(ray.intersectsBox(box)){
      const n=data[4*at+7]
      if(!n){at+=2;continue}
      for(let j=0;j<n;j++){
        const offset=at+2+3*j,v=load(offset)
        if(hit(v,load(offset+1).add(v),load(offset+2).add(v))){found=true;break}
      }
    }
    if(found)break
    at=data[at*4+3]
  }
  maxTests=Math.max(tests,maxTests)
  assert.equal(found,triangles.some(t=>hit(...t)),'visibility '+i)
  if(found)blocked++
  else clear++
}
assert(blocked&&clear)
console.log({blocked,clear,maxTests})
