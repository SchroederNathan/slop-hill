// Compare the two shader programs on the exact same draw list, depth,
// simulation tick and flame sample. Include the uncached photographic path.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'

const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
const errors=[]
try{
  const page=await browser.newPage({viewport:{width:768,height:432}})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1000))})
  await page.goto(process.env.BASE||'http://127.0.0.1:5174/')
  await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready,null,{timeout:60000})
  const result=await page.evaluate(()=>{
    const {view:v}=lab,{r,fireReceivers:receivers,u,image,camera,cast}=v
    lab.freeze(true)
    v.resize(innerWidth,innerHeight,'native',1)
    Object.assign(v.options,{rain:0,temporal:false})
    const {width:w,height:h}=image
    const buffer=new Uint16Array(w*h*4)
    const render=()=>{
      r.setRenderTarget(image)
      r.render(v.scene,camera)
      r.readRenderTargetPixels(image,0,0,w,h,buffer)
      r.setRenderTarget(null)
      return new Float16Array(buffer.slice().buffer)
    }
    const counts={full:0,cached:0,active:0,different:0,pixels:0,largest:0}
    for(const cache of [true,false]){
      v.options.cache=cache
      for(const [index,f] of v.fires.entries()){
        const [x,y,z]=f.p
        cast.clear()
        lab.shot(x,y-.96,z+3.91,0,-.19,6.42)
        const frame=lab.frame
        frame[11]=1
        cast.step([{kind:'Clerk',id:7,x:x+1.23,y:y-1,z:z+.68,time:1.46,yaw:-.24}],1/60)
        v.render(frame,6.42)
        const cheaper=new Set()
        v.scene.traverseVisible(mesh=>{
          const m=mesh.material,pair=receivers.pairs.get(m)
          if(!pair)return
          if(m===pair.cached){counts.cached++;cheaper.add(m)}
          else counts.full++
        })
        const actual=render()
        for(const m of cheaper){delete m.defines.CACHED_FIRE_ONLY;m.needsUpdate=true}
        const reference=render()
        u.traceFire.value=0
        const unshadowed=render()
        u.traceFire.value=1
        for(const m of cheaper){m.defines.CACHED_FIRE_ONLY=1;m.needsUpdate=true}
        for(let i=0;i<buffer.length;i+=4){
          let difference=0,effect=0
          for(let k=i;k<i+3;k++){
            difference=Math.max(difference,Math.abs(actual[k]-reference[k]))
            effect=Math.max(effect,Math.abs(unshadowed[k]-reference[k]))
          }
          if(!Number.isFinite(difference+effect))throw Error('Invalid radiance at fire '+index)
          counts.pixels++
          counts.largest=Math.max(counts.largest,difference)
          if(difference>.001)counts.different++
          if(effect>.001)counts.active++
        }
      }
    }
    return {...counts,gl:r.getContext().getError()}
  })
  console.log(result)
  assert.deepEqual(errors,[])
  assert.equal(result.gl,0)
  assert(result.active>5000&&result.cached>100&&result.full>100)
  assert(result.different<result.pixels*.00001)
}finally{await browser.close()}
