import assert from 'node:assert/strict'
import {carModel,car} from '../world/motor.js'
import {District} from '../world/build.js'

for(let style=0;style<4;style++){
  const levels=[]
  for(let i=0;i<3;i++){
    const groups=carModel(style,i)
    let count=0
    for(const g of groups.values()){
      assert(g.p.every(Number.isFinite)&&g.uv.every(Number.isFinite))
      for(let j=0;j<g.n.length;j+=3)
        assert(Math.abs(Math.hypot(g.n[j],g.n[j+1],g.n[j+2])-127)<1)
      // The car's culling sphere must contain the complete chassis in
      // every direction a rain or sunlight camera can see it from.
      for(let j=0;j<g.p.length;j+=3)
        assert(Math.hypot(g.p[j],g.p[j+1]-.727,g.p[j+2])<=2.689)
      assert(g.idx.every(x=>x>=0&&x<g.p.length/3))
      assert(['solid','glass'].includes(g.pass))
      count+=g.idx.length/3
    }
    assert(count>0&&(!i||count<levels[i-1]))
    levels.push(count)
  }
  const w=new District(true)
  car(w,[-16.1,0,6.37],2.834,style+1,style)
  assert(w.triangles.length>1200&&w.triangles.every(Number.isFinite))
  assert.equal(w.vehicles.length,1)
  assert.equal(w.blocks.length,2)
  assert.equal(w.words[0].id,w.words[1].id)
  assert.equal(w.props.filter(item=>item.id==='old_tyre').length,4)
  console.log('Chassis',style,'LOD triangles',levels)
}
