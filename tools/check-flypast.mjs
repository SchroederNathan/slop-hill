import {strict as assert} from 'node:assert'
import {build} from '../world/index.js'
import {caller} from '../world/exchange.js'
import {propAxis} from '../world/flight.js'
import {path,overhead,flightModel,heardAt} from '../world/flypast.js'
import {engineTone,radial} from '../app/radial.js'
import {followPlane} from '../app/flypast.js'
import {Controls} from '../app/controls.js'

const world=build(true)
const {airframe,blades}=flightModel()
assert.equal(airframe.blocks.length,0)
assert.equal(airframe.lights.length,0)
assert.equal(airframe.lookouts.length,0)
assert.equal(blades.groups.size,1)
let minimum=Infinity,triangles=0
for(const g of airframe.groups.values()){
  triangles+=g.idx.length/3
  assert(g.p.every(Number.isFinite)&&g.uv.every(Number.isFinite))
  for(let i=0;i<g.p.length;i+=3){
    assert(g.n[i]||g.n[i+1]||g.n[i+2])
    if(Math.abs(g.p[i])>8.25)assert(g.p[i+1]>3.76)
  }
}
assert(triangles>20000&&triangles<67000)
const rotor=blades.groups.values().next().value.p
for(let i=0;i<rotor.length;i+=3){
  assert(Math.hypot(rotor[i],rotor[i+1])<=1.71)
  assert(Math.abs(rotor[i+2])<.157)
}
assert(Math.abs(propAxis[2]-5)<.04)
for(let i=-350;i<=350;i++){
  const {p:[x,y,z]}=path(i/60+overhead)
  for(const [a,b,c,d,h,e,t] of world.blocks){
    const dx=a-x,dz=c-z
    if(Math.abs(dx*Math.cos(t)-dz*Math.sin(t))>d/2+7||Math.abs(dx*Math.sin(t)+dz*Math.cos(t))>e/2+11)continue
    minimum=Math.min(minimum,y-b-h/2)
  }
}
assert(minimum>4)
const audio=radial()
assert(audio.every(v=>Number.isFinite(v)&&Math.abs(v)<.94))
const rms=Math.sqrt(audio.reduce((sum,v)=>sum+v*v,0)/audio.length)
assert(rms>.117&&rms<.52)
assert(Math.abs(audio[0]-audio.at(-1))<.004)
const listener=[caller[0],caller[1]+1.64,caller[2],-1.94,-.071]
for(let i=0;i<180;i++){
  const t=i*.1
  const {distance,rate}=heardAt(t,listener)
  const {p}=path(t-distance/343)
  assert(Math.abs(Math.hypot(...p.map((v,j)=>v-listener[j]))-distance)<.21)
  assert(rate>=.883&&rate<=1.151)
  const tone=engineTone(t,listener)
  assert(tone.volume>=0&&tone.volume<.41&&Math.abs(tone.balance)<=1)
}
assert(engineTone(overhead-2,listener).pitch>1.1)
assert(engineTone(overhead+2,listener).pitch<.943)
for(const {q,yaw} of [{q:caller,yaw:-1.94},{q:[10,0,89.2],yaw:-1.321},{q:[11.16,0,88.73],yaw:-2.178}]){
  let x=yaw,y=-.08
  const follow=followPlane([q[0],1.64,q[2],x,y],0)
  for(let i=1;i<=938;i++){
    const [turn,tilt]=follow()
    assert(Math.abs(turn)<.034&&Math.abs(tilt)<.017)
    x+=turn
    y+=tilt
    assert(Math.abs(y)<1.4)
    if(i>=505&&i<739){
      const {p:[a,b,c]}=path(i/60)
      const delta=Math.atan2(q[0]-a,q[2]-c)-x
      const angle=Math.atan2(Math.sin(delta),Math.cos(delta))
      assert(Math.abs(angle)<.24)
      assert(Math.abs(y-Math.atan2(b+1.7-1.64,Math.hypot(q[0]-a,q[2]-c)))<.016)
    }
  }
}
const input=Object.create(Controls.prototype)
Object.assign(input,{keys:new Set(),switches:{id:0},fingers:new Map(),
  forward:0,right:0,buttons:0,turn:0,tilt:0,dial:0,follow:followPlane(listener,0)})
const mock={drive(){}}
for(let n=0;n<498;n++)input.drive(mock)
assert(input.follow)
input.keys.add('KeyW')
input.drive(mock)
assert(!input.follow)
console.log({triangles,minimum,rms,tracking:'interruptible'})
