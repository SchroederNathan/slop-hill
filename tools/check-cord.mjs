import {Cord} from '../app/cords.js'
import {Group} from 'three'
import {strict as assert} from 'node:assert'
import {jack,topY} from '../world/benches.js'

let count=0,worst=0,settled=0
for(const rate of [24,60,120])for(let k=0;k<3;k++){
  const plug=new Group()
  new Group().add(plug)
  const cord=new Cord({},plug,k)
  for(const n of [0,1,8,2,3,7,5,6,4,0]){
    let length
    for(let j=0;j<rate*2;j++){
      cord.advance(n,1/rate)
      length=0
      for(let i=1;i<cord.p.length;i++){
        const d=cord.p[i].distanceTo(cord.p[i-1])
        length+=d
        assert(Number.isFinite(d))
        worst=Math.max(worst,d-cord.ds)
      }
      assert(cord.ns.array.every(Number.isFinite))
      count++
    }
    settled=Math.max(settled,Math.abs(length-1.236))
    if(n)assert(plug.position.x===jack(n-1)&&plug.position.y===topY)
  }
}
console.log({count,worst,settled})
assert(settled<.0124&&worst<.014)
