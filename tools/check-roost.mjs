import {strict as assert} from 'node:assert'
import {build} from '../world/index.js'
import {colony,flight,flock,pose} from '../world/roost.js'
import {Triangle,Vector3} from 'three'
const w=build(true)
const bird=colony()
const t=w.triangles
const boxes=new Map()
const cell=a=>Math.floor(a/4)
const id=(x,y,z)=>x+256*z+65536*y
for(let i=0;i<t.length;i+=12){
  const lo=k=>cell(Math.min(t[i+k],t[i+3+k],t[i+6+k])-.6)
  const hi=k=>cell(Math.max(t[i+k],t[i+3+k],t[i+6+k])+.6)
  if(hi(1)<0)continue
  for(let x=lo(0),a=hi(0);x<=a;x++)for(let y=lo(1),b=hi(1);y<=b;y++)for(let z=lo(2),c=hi(2);z<=c;z++){
    const k=id(x,y,z)
    if(!boxes.has(k))boxes.set(k,[])
    boxes.get(k).push(i)
  }
}
const point=new Vector3(),near=new Vector3(),tri=new Triangle()
for(const b of bird){
  let d=1,where=[]
  for(let i=0;i<Math.ceil(b.duration*36);i++){
    const f=flight(b,i/36)
    if(!b.carried&&f.edge<.206)continue
    const [x,y,z]=f.pos
    point.set(x,y+.204,z)
    const v=boxes.get(id(cell(point.x),cell(point.y),cell(point.z)))
    if(v===undefined)continue
    for(const k of v){
      tri.a.fromArray(t,k)
      tri.b.fromArray(t,k+3)
      tri.c.fromArray(t,k+6)
      tri.closestPointToPoint(point,near)
      if(near.distanceToSquared(point)<d*d){
        d=near.distanceTo(point)
        where=[...point.toArray(),...near.toArray(),i/36,f.edge]
      }
    }
  }
  assert(d>.439,b.name+' '+b.id+' passes masonry at '+where)
}
const eye=[-38.529,19.33,-46.53]
const scratch={pos:[0,0,0]}
let speed=0,roll=0
for(const b of bird){
  b.at=0
  const duration=b.duration
  for(let i=-1;i<120*duration;i+=3){
    const p=pose(b,i/120,eye)
    if(i%30===2)assert.deepEqual(pose(b,i/120,eye,scratch),p)
    assert(Object.values(p).flat().every(Number.isFinite))
    speed=Math.max(speed,p.speed)
    roll=Math.max(roll,Math.abs(p.roll))
    assert(p.spread>=0&&p.spread<=1)
  }
  for(const time of [0,duration]){
    assert.deepEqual(pose(b,time,eye,scratch),pose(b,time,eye))
    const {pos}=pose(b,time,eye),other=pose(b,time+.0001,eye)
    if(!b.carried)assert.deepEqual(pos,b.p)
    assert(Math.hypot(...pos.map((x,i)=>x-other.pos[i]))<.002)
  }
}
assert(speed<17)
assert(roll<1.2)
const test=flock()
test.flee(90,'bell')
assert.equal(test.birds.filter(b=>b.at>=90).length,12)
test.flee(90,'horn')
assert(test.birds.filter(b=>b.at>=90).length>65)
const jumping=test.birds.find(b=>b.name==='hold')
const first=jumping.at
test.flee(93,'horn')
assert.equal(first,jumping.at)
test.reset()
assert(test.birds.every(b=>b.at===-Infinity))
const landing=test.birds.find(b=>b.name==='landing')
const [x,y,z]=landing.p
test.update(6,[x,y,z-landing.alert*.9],1,0)
assert.equal(landing.at,-Infinity)
test.update(6.2,[x,y,z-landing.alert*.9],0,2)
assert(landing.at>6.2&&landing.at<6.471)
assert(test.update(6.67,[x,y,z],0,2).includes(landing))
assert(!test.update(6.69,[x,y,z],0,2).includes(landing))
console.log(bird.length,'gulls,',t.length/12,'static triangles,',speed.toFixed(2),'m/s,',Math.round(roll*180/Math.PI),'degrees max bank')
