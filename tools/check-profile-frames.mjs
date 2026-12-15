// Compare the lossless canvas captures from identical profile-night runs.
// Count each pixel once, using its worst RGB channel. Do not resize, grade
// or filter the captures before measuring the error.
import {readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'

const [before,after]=process.argv.slice(2)
assert(before&&after&&before!==after,'Pass the two different CANVAS prefixes')
const dir='.work/shots/'
const files=readdirSync(dir)
const captures=prefix=>files.filter(f=>f.startsWith(prefix)&&f.endsWith('.png'))
  .map(f=>f.slice(prefix.length,-4)).sort()
const scenes=captures(before)
assert(scenes.length,'No reference images')
assert.deepEqual(captures(after),scenes,'Capture the same scenes in both runs')
const read=(prefix,scene)=>sharp(dir+prefix+scene+'.png').removeAlpha().raw().toBuffer({resolveWithObject:true})
let pixels=0,changed=0,large=0
const failures=[]
for(const scene of scenes){
  const {data:a,info}=await read(before,scene)
  const {data:b,info:other}=await read(after,scene)
  assert.equal(info.channels,3)
  assert.deepEqual([other.width,other.height,other.channels],[info.width,info.height,3],scene)
  let over2=0,over10=0,peak=0
  const count=info.width*info.height
  for(let i=0;i<a.length;i+=3){
    const delta=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))
    if(delta>2)over2++
    if(delta>10)over10++
    peak=Math.max(peak,delta)
  }
  console.log(scene,{pixels:count,over2,over10,peak})
  if(over2>count*.001)failures.push(scene)
  pixels+=count
  changed+=over2
  large+=over10
}
console.log({scenes:scenes.length,pixels,over2:changed,over10:large})
assert.deepEqual(failures,[],'More than 0.1% of pixels changed by over 2/255 in a channel')
