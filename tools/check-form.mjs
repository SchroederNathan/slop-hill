import assert from 'node:assert/strict'
import {loft,trim,rim,cap,turn} from '../world/form.js'
import {District,Z,M,unit,cross,dot,sub,len} from '../world/build.js'

const w=new District()
const origin=[0,0,0]
const rings=turn(w,origin,Z,[[.053,0],[.053,.19],[.053,.38]],M.plate,24)
cap(w,[0,0,.38],rings.at(-1),M.plate,Z)
const rows=[0,1,2].map(z=>[[2,0,z],[2,1,z],[1,1,z],[1,0,z]])
loft(w,rows,[M.iron,M.brick,M.iron,M.brick],{closed:true,fold:[0,1,2,3]})
trim(w,[[.5,0,0],[.5,0,.4],[.52,.6,.61],[.23,.97,.68]],.012,M.rust)
const seal=rim(1.7,.385,.14,4).map(([x,y])=>[x,y,3])
trim(w,seal,.013,M.grime,6,true,Z)
const inspect=w.finish()
let tests=0
for(const g of inspect.groups.values()){
  const point=(a,i)=>Array.from(a.subarray(i*3,i*3+3))
  for(let i=0;i<g.idx.length;i+=3){
    const tri=g.idx.slice(i,i+3)
    const [a,b,c]=Array.from(tri,j=>point(g.p,j))
    const normal=cross(sub(b,a),sub(c,a))
    assert(len(normal)>1e-7)
    for(const j of tri){
      const n=point(g.n,j)
      assert(Math.abs(len(n)-127)<.9)
      assert(dot(unit(n),unit(normal))>.34)
      tests++
    }
  }
  assert(g.uv.every(Number.isFinite))
}
console.log('Checked',tests,'smooth and creased normals')
