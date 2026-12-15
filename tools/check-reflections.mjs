import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {address} from '../world/addresses.js'
import {maps,positions} from '../world/reflections.js'
import {build} from '../world/index.js'

const {vehicles,lookouts,groups}=build()
const seen=new Set()
for(const g of groups.values()){
  for(let j=1;j<g.lm.length;j+=2){
    if(g.lm[j-1]!==0||!g.lm[j])continue
    const index=g.lm[j]-1
    assert(index<lookouts.length)
    seen.add(index)
  }
}
for(const [i,site] of lookouts.entries())if(site.radius)assert(seen.has(i),'Unused interior at '+site.p)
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

for(const {p,style,radius} of points){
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
  if(radius){
    // Outside windows can be far away. Check the median horizontal
    // and upward/downward distances to reject a capture in a prop.
    const spans=[]
    for(let y=5;y<252;y+=11)for(let x=5;x<252;x+=11)spans.push(range(x,y))
    spans.sort((a,b)=>a-b)
    const median=spans[Math.floor(spans.length*.5)]
    assert(median>.87&&median<12.8,'Out of range at '+p+' d='+median)
  }
  let min=255,max=0
  for(let x=4;x<252;x+=3)for(let y=4;y<252;y+=3){
    const l=at(x,y,1)
    min=Math.min(min,l)
    max=Math.max(max,l)
  }
  assert(max>min+37,'Flat colour in '+slot)
}
console.log(slots.size,'different local panoramas with calibrated ground depths')
