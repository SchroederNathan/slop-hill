import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {MeshoptDecoder} from 'meshoptimizer/decoder'
import {build} from '../world/index.js'
import catalogue from '../world/catalogue.js'
import bundles from '../world/bundles.js'
import {decode,placement} from '../app/scans.js'
import {sprays} from '../app/shedding.js'
import {support,release,sample,flightBuffer} from '../app/leaf-flight.js'

await MeshoptDecoder.ready
const world=build(),level=support(world.blocks)
const raw=Buffer.concat(bundles.map(({file})=>readFileSync('public/salvage/'+file)))
const groups=[]
for(const id of ['jacaranda_tree','tree_small_02','island_tree_01','island_tree_02','fir_tree_01']){
  const geometry=decode(raw,catalogue[id].lods[0])
  const items=world.plants.filter(v=>v.id===id).map(v=>({scale:v.s,matrix:placement(v)}))
  groups.push({id,items,meshes:[{geometry}]})
}
const sources=sprays(groups)
assert(sources.length>1250)
assert.deepEqual(sources,sprays(groups.slice(0,-1)))
const p=new Float64Array(6),q=new Float64Array(6)
const path=flightBuffer()
function inspect(setting){
  let flights=0,count=0,street=0,peak=0,drop=0,drift=0
  const now=performance.now()
  for(const {point,seed,offset} of sources){
    const f=release(seed,point,-offset,setting,level,path)
    if(!f)continue
    assert(f.end>0&&f.end<20)
    sample(f,0,q)
    assert(Math.hypot(q[0]-point.x,q[1]-point.y,q[2]-point.z)<.00002)
    for(let t=0;t<=f.end;t+=1/48){
      sample(f,t,p)
      peak=Math.max(peak,48*Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]))
      count++
      q.set(p)
    }
    sample(f,f.end+7,p)
    assert(Math.abs(p[1]-level(p[0],p[1],p[2])-.009)<.002,'Rest height off the surface')
    drop+=(point.y-p[1])/f.end
    drift+=(p[0]-point.x)/f.end
    if(Math.abs(p[0])<11&&p[2]>0&&p[2]<55)street++
    flights++
  }
  const ms=Math.round(performance.now()-now)
  const report={flights,street,count,drop:drop/flights,drift:drift/flights,peak,ms}
  console.log(setting,report)
  assert(flights>sources.length*.374&&street>8&&peak<9)
  return report
}
const dry=inspect('still'),wet=inspect('nightRain')
assert(wet.drift>dry.drift*1.74&&wet.drop>dry.drop)
const first=sources.find(s=>release(s.seed,s.point,0,'still',level))
const a=release(first.seed,first.point,0,'still',level,path)
path.fill(NaN)
assert.deepEqual(a,release(first.seed,first.point,0,'still',level))
