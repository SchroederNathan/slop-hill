import {strict as assert} from 'node:assert'
import {Runoff,paneWidth,paneHz,maxBeads} from '../app/runoff.js'

const seam=new Runoff()
seam.impact(paneWidth-.5,.1,1.5)
seam.impact(.5,paneWidth-.1,1.5)
seam.tick(0)
assert.equal(seam.joined,1)
const stream=new Float32Array(4*maxBeads)
assert.equal(seam.pack(stream),4)
assert(Math.abs(seam.beads[0].mass-2*1.5**3)<.003)
assert.equal(seam.beads[0].dy,0)

const drain=new Runoff()
drain.impact(124,579,3.941)
drain.impact(124,566,1.31)
for(let i=0;i<8;i++)drain.tick(0)
assert.equal(drain.joined,1)
const runner=drain.beads[0]
assert(runner.dy>0&&runner.y<565)
assert(drain.pack(stream)>8)
for(let i=0;i<240;i++)drain.tick(0)
assert.equal(runner.dy,0)
assert.equal(drain.pack(stream),1)
assert(runner.mass<2.214**3)

const rain=new Runoff()
rain.populate()
let low=1,high=0,running=0
for(let n=0;n<60*paneHz;n++){
  rain.tick()
  if(n%paneHz===0){
    const k=rain.pack(stream)
    let wet=0
    for(const bead of rain.beads){
      assert(Number.isFinite(bead.mass)&&Number.isFinite(bead.r))
      assert(bead.x>=0&&bead.x<paneWidth&&bead.y>=0&&bead.y<paneWidth)
      wet+=Math.PI*bead.r**2
      if(bead.dy>0)running++
    }
    assert(k>rain.beads.length&&k<=maxBeads)
    const area=wet/paneWidth**2
    high=Math.max(high,area)
    low=Math.min(low,area)
  }
}
assert(low>.028&&high<.145)
assert(running>500&&rain.joined>10000)
console.log('One minute of runoff',{low,high,running:running/60,merged:rain.joined})
