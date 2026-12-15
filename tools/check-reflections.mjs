import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {address} from '../world/addresses.js'
import {maps,positions} from '../world/reflections.js'
import {build} from '../world/index.js'

const {vehicles,lookouts}=build(true)
const points=[...vehicles,...lookouts]
assert.equal(maps.length,Math.ceil(points.length/16))
assert.equal(Object.keys(positions).length,points.length)
const slots=new Set()
const pages=maps.map(name=>execFileSync('.work/py/bin/python',['-c',[
  'from PIL import Image',
  'import sys',
  'im=Image.open(sys.argv[1])',
  'assert im.size==(1024,1024) and im.mode=="RGBA"',
  'sys.stdout.buffer.write(im.tobytes())',
].join('\n'),'public/surface/'+name+'.webp'],{maxBuffer:5<<20}))

for(const {p,style} of points){
  const slot=positions[address(p)]
  assert.equal(slot,positions[address(p.map(x=>x+1e-12))])
  assert.equal(slot,positions[address(p.map(x=>x-1e-12))])
  assert(Number.isInteger(slot)&&slot<points.length&&slot>=0&&!slots.has(slot))
  slots.add(slot)
  const data=pages[slot>>4]
  const at=(x,y,c)=>data[4*(256*(slot%4)+x+1024*(256*((slot>>2)%4)+y))+c]
  // With no vehicle in the panorama, all four folded corners look down at
  // the asphalt. The two-pixel footprint around the pole must agree.
  const range=(x,y)=>((.59/Math.max(.001,at(x,y,3)/255-.41))-1)/.146
  if(style!==undefined)for(const x of [5,250])for(const y of [5,250]){
    const d=range(x,y)
    assert(d>.88&&d<1.34,'Downward range '+d+' in '+slot)
  }
  if(style!==undefined)assert(range(128,128)>1.87,'Ceiling too low at '+slot)
  let min=255,max=0
  for(let x=4;x<252;x+=3)for(let y=4;y<252;y+=3){
    const l=at(x,y,1)
    min=Math.min(min,l)
    max=Math.max(max,l)
  }
  assert(max>min+37,'Flat colour in '+slot)
}
console.log(slots.size,'different local panoramas with calibrated ground depths')
