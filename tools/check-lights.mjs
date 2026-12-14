import assert from 'node:assert/strict'
import {build} from '../world/index.js'
import {random} from '../world/build.js'
import {lightGrid,lighting,base} from '../app/lights.js'
import {FireRays} from '../app/fire-rays.js'

const {lights}=build(true), rng=random(721)
const {dims,origin,step}=lightGrid
const data=new FireRays([],lighting(lights)).finish().image.data
function at(p){
  const [x,y,z]=p.map((q,i)=>Math.floor((q-origin[i])/step))
  const cell=x+dims[0]*(y+dims[1]*z)
  const value=data[cell],count=value&63,start=(value>>6)*4
  const ids=Array.from(data.subarray(start,start+count))
  return ids.filter(i=>{
    const k=base*4+i*8
    const [x,y,z,r]=data.subarray(k,k+4)
    return Math.hypot(p[0]-x,p[1]-y,p[2]-z)<r
  })
}
let n=0,most=0
for(const l of lights)for(let j=0;j<100;j++){
  const p=l.p.map(a=>a+rng(-l.radius,l.radius))
  const query=at(p),valid=[]
  for(const [id,{p:[x,y,z],radius}] of lights.entries()){
    if(Math.hypot(p[0]-x,p[1]-y,p[2]-z)<radius)valid.push(id)
  }
  assert.deepEqual(query,valid)
  most=Math.max(most,valid.length)
  n++
}
console.log({lamps:lights.length,queries:n,maxSimultaneous:most,bytes:data.byteLength})
