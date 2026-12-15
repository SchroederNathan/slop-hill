import {strict as assert} from 'node:assert'
import {build} from '../world/index.js'
import {carModel} from '../world/motor.js'
import {District,M,glass} from '../world/build.js'

const test=new District()
test.box([.67,.83,-.489],[.0034,24,15.74],M.brick,true,.853)
test.box([.61,.4,.721],[.087,.106,.187],M.plate,false,-.45)
test.box([3.714,0,.343],[.043,.074,.061],glass)
test.tube([.47,.827,.581],[.47,1.767,.581],.082)
let faces=0,bytes=0,maxError=0
function check(groups){
  for(const {p,end,vertices,pass} of groups.values()){
    if(!end)continue
    assert.equal(pass,'solid')
    assert.equal(end.length,vertices*2)
    bytes+=end.byteLength
    const metres=a=>2**((a-74)/6)
    for(let i=0;i<vertices;i++){
      const k=2*i
      if(end[k]===0){assert.equal(end[k+1],0);continue}
      const x=-end[k],y=-end[k+1]
      assert(x>0&&y>0)
      assert(end[k+2]===x&&end[k+3]===-y&&end[k+4]===x&&end[k+5]===y&&end[k+6]===-x&&end[k+7]===y)
      const a=3*i
      const distance=d=>Math.hypot(p[a]-p[a+d],p[a+1]-p[a+d+1],p[a+2]-p[a+d+2])
      for(const [code,actual] of [[x,distance(3)],[y,distance(9)]]){
        const err=Math.abs(metres(code)/actual-1)
        maxError=Math.max(maxError,err)
        assert(err<.079,JSON.stringify([actual,code,err,...p.subarray(a,a+3)]))
      }
      i+=3
      faces++
    }
  }
}
check(test.finish().groups)
assert.equal(faces,12)
check(build().groups)
for(let style=0;style<4;style++)for(let tier=0;tier<3;tier++)check(carModel(style,tier))
assert(faces>200000)
console.log({faces,bytes,maxError})
