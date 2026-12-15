import {strict as assert} from 'node:assert'
import {District,M,X,Y,Z,dot,len,cross,sub} from '../world/build.js'
import {path,branch,shape} from '../world/organic.js'

const nodes=[[0,0,-1,.27],[.413,.528,.538,.03],[.775,.593,.71,.16],[1,1,1,.112]]
const curve=path(nodes)
assert.deepEqual(curve(0),nodes[0])
assert.deepEqual(curve(1),nodes.at(-1))
assert.throws(()=>path([nodes[0],nodes[0]]))
for(let j=0;j<=100;j++)assert(curve(j/100).every(Number.isFinite))
const w=new District()
branch(w,nodes,M.grime,20,7)
shape(w,[.27,.62,.91],[X,Y,Z],[.042,.391,.155],M.wood,14,9)
let points=0,area=0
for(const g of w.finish().groups.values()){
  const p=j=>g.p.slice(j*3,j*3+3)
  for(let i=0;i<g.idx.length;i+=3){
    const [a,b,c]=g.idx.slice(i,i+3)
    const n=cross(sub(p(b),p(a)),sub(p(c),p(a)))
    assert(len(n)>1e-11)
    const normal=g.n.slice(a*3,a*3+3)
    if(g.ink[a*4+3]===M.wood.layer)assert(dot(n,normal)>0)
    points++
    area+=len(n)*.5
  }
}
console.log('Suspended organic sections',points,'triangles',area.toFixed(3),'square metres')
