import {strict as assert} from 'node:assert'
import {birdModel} from '../world/gull.js'
function bounds(vertices,k){
  const values=vertices.filter((v,i)=>i%3===k)
  return Math.max(...values)-Math.min(...values)
}
let last=Infinity
for(let i=0;i<3;i++){
  const {pos,rest,skin,index,norm,fold,st}=birdModel(i)
  assert.equal(rest.length,pos.length)
  assert.equal(norm.length,pos.length)
  assert.equal(fold.length,pos.length)
  assert.equal(skin.length*3,pos.length*4)
  assert.equal(st.length*3,pos.length*2)
  for(const array of [pos,rest,index,skin,st])assert(array.every(Number.isFinite))
  for(const normals of [norm,fold])for(let j=0;j<normals.length;j+=3){
    assert(Math.abs(Math.hypot(normals[j],normals[j+1],normals[j+2])-1)<.001)
  }
  assert(index.every(t=>t>=0&&3*t<pos.length))
  assert(index.length<last)
  last=index.length
  const span=bounds(pos,0),length=bounds(rest,2),width=bounds(rest,0)
  assert(span>1.42&&span<1.51)
  assert(width>.14&&width<.24)
  assert(length>.555&&length<.641)
  console.log(i,index.length/3,'triangles,',span.toFixed(2),'m span,',length.toFixed(2),'m at rest')
}
