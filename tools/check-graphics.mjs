import assert from 'node:assert/strict'
import {budgets,dimensions,graphics,preset,FramePace} from '../app/graphics.js'
for(const mobile of [false,true]){
  for(const name of Object.keys(budgets)){
    const p=preset(name,mobile)
    assert.deepEqual(graphics(p,mobile),{...p,counter:false})
    for(const [width,height,dpr] of [[1920,1080,1],[3840,2160,2],[390,844,3],[320,568,1],[1024,768,1.25]]){
      for(const renderScale of [50,75,100]){
        const s={...p,renderScale}
        const a=dimensions(width,height,dpr,s,mobile,1,4096)
        const b=dimensions(width,height,dpr,s,mobile,.2,4096)
        assert(a.width<=4096&&a.height<=4096&&a.width<=Math.ceil(width*dpr*renderScale/100))
        assert(b.width<=a.width&&b.height<=a.height)
        assert(Math.abs(a.height*width/height-a.width)<2)
        assert(a.width*a.height<256000||b.width*b.height>254000)
      }
    }
  }
}
const defaults=graphics({},false)
assert.equal(defaults.quality,'balanced')
assert.equal(defaults.textures,'full')
assert.equal(graphics({quality:'eco'},false).textures,'reduced')
assert.equal(graphics({quality:'native'},true).textures,'reduced')
assert.equal(graphics({textures:'full'},true).textures,'full')
assert.equal(graphics({textures:'32'},true).textures,'reduced')
assert.equal(graphics({quality:'high',textures:'reduced'},false).textures,'reduced')
assert.equal(graphics({},true).quality,'eco')
assert.equal(graphics({quality:'high',reflection:false},false).reflection,'off')
assert.equal(graphics({quality:'eco',reflection:true},true).reflection,'reduced')
assert.deepEqual(graphics({quality:'__proto__',renderScale:NaN,targetFps:'99',shadows:1,counter:1,detail:'',gi:'yes'},false),defaults)
assert.equal(graphics({renderScale:17},true).renderScale,50)
assert.equal(graphics({renderScale:94},true).renderScale,95)

const pace=new FramePace()
function play(seconds,hz,target='60',floor=.66){
  let changes=0
  for(let k=0;k<hz*seconds;k++)changes+=pace.frame(1000/hz,target,floor)
  return changes
}
assert.equal(play(30,35,'off'),0)
assert.equal(play(10,60),0)
assert.equal(play(1,14),0)
assert.equal(play(5,60),0)
assert.equal(play(14,26),3)
assert.equal(pace.scale,.66)
assert.equal(play(8,60),1)
const probe=pace.scale
assert(probe>.66&&probe<.8)
assert.equal(play(5,36),1)
assert.equal(play(10,60),0)
assert.equal(pace.scale,.66)
assert(play(85,60)>=4)
assert.equal(pace.scale,1)
pace.reset()
assert.equal(play(18,30,'30'),0)
assert.equal(play(15,24,'60',1),0)
assert.equal(pace.frame(600,'60',.66),false)
assert.equal(pace.scale,1)
pace.reset()
assert.equal(play(5,60),0)
assert.equal(pace.frame(810,'60',.66),false)
assert.equal(play(5,60),0)
assert.equal(pace.scale,1)
assert(play(7,3)>0)
assert(pace.scale<1)
pace.reset()
assert.equal(pace.frame(2300,'60',.66),false)
assert.equal(play(5,60),0)
assert.equal(pace.scale,1)
console.log('Preset migration, resolution bounds, sustained load, recovery and backoff passed')
