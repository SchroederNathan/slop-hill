import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {build} from '../world/index.js'
import {sub,len} from '../world/build.js'
import pools from '../world/pools.js'

const {lights}=build(true)
const meta=JSON.parse(readFileSync('public/light/bake.json'))
assert.equal(meta.pointShadows,lights.length)
assert.equal(pools.length,Math.ceil(lights.length/48))
const buffers=pools.map(name=>execFileSync('.work/py/bin/python',['-c',[
  'from PIL import Image',
  'import sys',
  'im=Image.open(sys.argv[1])',
  'assert im.size==(1024,1024) and im.mode=="RGB"',
  'sys.stdout.buffer.write(im.tobytes())',
].join('\n'),'public/light/'+name],{maxBuffer:4<<20}))

function depth(id,x,y){
  const x0=256*(id%4), y0=256*((id>>2)%4)
  const d=buffers[Math.floor(id/48)][3*(x+x0+1024*(y+y0))+Math.floor(id/16)%3]
  return lights[id].radius*(d/255)**2
}
for(const [id,{radius}] of lights.entries()){
  let near=radius,far=0
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
    const d=depth(id,x,y)
    near=Math.min(near,d);far=Math.max(far,d)
  }
  assert(near>=.097&&near<radius*.999&&far>radius*.19,'Invalid lamp '+id)
}
// West Shore. Rays through the body of the scales must touch the instrument
// before the worktop. An unobstructed ray reaches the counter surface itself.
function nearest(p){
  const id=lights.findIndex(l=>len(sub(p,l.p))<.01)
  assert(id>=0,'Missing fixture')
  return [id,lights[id].p]
}
function range(id,[x,y,z]){
  const q=Math.abs(x)+Math.abs(y)+Math.abs(z)
  const axis=v=>Math.min(255,Math.floor(128+128*(v-Math.sign(v)*Math.max(y,0))/q))
  return depth(id,axis(x),axis(z))
}
const [id,p]=nearest([-132.127,2.681,21.6])
const via=sub([-132.83,1.554,21.69],p)
assert(range(id,via)<len(via))
const clear=sub([-131.808,1.154,22.008],p)
assert(Math.abs(range(id,clear)-len(clear))<.04)
console.log('Checked',lights.length,'omnidirectional range maps and the occlusion behind the baggage scale')
