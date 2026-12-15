// Read linear colour before exposure. Cover the stove with a depth-only
// plane as well as viewing through the flame from the pavement and overhead.
import {strict as assert} from 'node:assert'
import {chromium} from 'playwright'

const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  for(const mobile of [false,true]){
    const page=await browser.newPage({viewport:{width:784,height:442},hasTouch:mobile,isMobile:mobile})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errors.push(m.text().slice(0,1200))})
    await page.goto('http://127.0.0.1:5174/')
    await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready)
    const result=await page.evaluate(async ()=>{
      lab.freeze(true)
      const m=lab,v=m.view,r=v.r,flames=[]
      v.scene.traverse(o=>{if(o.name==='Flame')flames.push(o)})
      v.options.temporal=false
      v.options.weather='sunbreak'
      const {width:w,height:h}=v.image
      function get(on){
        stove.layers.set(on?0:5)
        m.draw()
        const a=new Uint16Array(w*h*4)
        r.readRenderTargetPixels(v.image,0,0,w,h,a)
        return new Float16Array(a.buffer)
      }
      function sample(){
        const b=get(false),a=get(true)
        let pixels=0,energy=0,top=0,base=h
        for(let i=0;i<a.length;i+=4){
          const heat=a[i]-b[i]
          if(!Number.isFinite(heat))throw Error('Invalid HDR colour')
          if(heat>.031){
            const y=Math.floor(i/4/w)
            top=Math.max(top,y)
            base=Math.min(base,y)
            pixels++
            energy+=heat
          }
        }
        return {pixels,energy,height:Math.max(0,top-base)}
      }
      const frame=[-4.225,0,26.227,0,-.069]
      m.shot(...frame,0)
      // Select the test stove from the street, independent of the title camera.
      const stove=flames.find(m=>m.position.distanceTo(v.camera.position)<4)
      if(!stove)throw Error('Missing stove at the fire test position')
      const first=sample()
      for(let k=1;k<104;k++)v.burner.step(k/60)
      m.shot(...frame,104/60)
      const after=sample()
      const mask=v.quad.clone()
      mask.frustumCulled=true
      mask.material=v.depthMaterial
      mask.position.set(-4.226,1.496,24.134)
      mask.scale.setScalar(1.362)
      v.scene.add(mask)
      const blocked=sample()
      v.scene.remove(mask)
      m.shot(-4.22,.91,23.669,0,-1.22,104/60)
      const top=sample()
      v.resize(672,388,'high')
      m.shot(...frame,1.83)
      return {count:flames.length,first,after,blocked,top,error:r.getContext().getError()}
    })
    console.log(mobile?'touch':'desktop',result)
    assert.deepEqual(errors,[])
    assert(result.count>=11)
    assert.equal(result.error,0)
    assert(result.first.pixels>560)
    assert(result.after.height>40&&result.after.energy>320)
    assert(result.top.pixels>result.after.pixels)
    assert.equal(result.blocked.pixels,0)
    await page.close()
  }
}finally{await browser.close()}
