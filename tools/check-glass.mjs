// Compare the same opaque scene, light and rain at fixed time. Switch the
// caps on and off and step only the water to isolate the moving menisci.
import {strict as assert} from 'node:assert'
import {driver,launchRenderer} from './render-driver.mjs'
const browser=await launchRenderer()
try{
  for(const touch of [false,true]){
    const page=await browser.newPage({hasTouch:touch,isMobile:touch&&driver!=='firefox',viewport:{width:826,height:472}})
    const errors=[]
    // Firefox reports driver advisories for the initial depth comparison
    // and WebKit reports unused menu preloads in this offscreen test.
    // Check the entire load for errors and every glass draw for warnings.
    let checking=driver==='chromium'
    page.on('console',m=>{
      if(m.type()==='error'||checking&&m.type()==='warning')errors.push(m.text().slice(0,800))
    })
    page.on('pageerror',e=>errors.push(e.message))
    await page.goto('http://127.0.0.1:5174/')
    await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready)
    checking=true
    const stats=await page.evaluate(()=>{
      lab.freeze(true)
      const {view:v}=lab,r=v.r,u=v.u
      const update=v.updateGlass
      const copy=r.copyFramebufferToTexture.bind(r)
      let captures=0,wet=true,offset=0
      r.copyFramebufferToTexture=(tex,...args)=>{
        if(tex===u.transmission.value){
          if(tex!==v.haze.texture||r.getRenderTarget()!==v.image)throw Error('Expected shared glass and fog storage')
          if(tex.type!==v.image.texture.type||tex.image.width!==v.width||tex.image.height!==v.height)
            throw Error('Stale glass target after resize')
          captures++
        }
        return copy(tex,...args)
      }
      v.updateGlass=(t,rain)=>{
        update(t+offset,rain)
        if(!wet)u.gatherRain.value=0
      }
      v.options.temporal=false
      v.options.weather='nightRain'
      v.options.rain=1
      const time=4.33
      function image(){
        captures=0
        lab.draw()
        const pixels=new Uint16Array(v.width*v.height*4)
        r.readRenderTargetPixels(v.image,0,0,v.width,v.height,pixels)
        return new Float16Array(pixels.buffer)
      }
      function difference(a,b){
        let count=0
        for(let i=0;i<a.length;i+=4){
          if(!Number.isFinite(a[i]+a[i+1]+a[i+2]))throw Error('Non-finite transmission')
          if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>.002)count++
        }
        return count
      }
      function inspect(pose){
        lab.shot(...pose,time)
        wet=false
        const flat=image()
        wet=true
        const film=image(),copies=captures
        if(u.gatherRain.value>0&&u.transmission.value.image.width!==v.width)throw Error('Wrong capture size')
        const repeat=image()
        offset+=.1
        const moving=image()
        return {visible:difference(film,flat),steady:difference(repeat,film),motion:difference(moving,film),copies}
      }
      const car=[3.925,-.116,24.728,-.61512,-.63955]
      const results={
        windscreen:inspect(car),
        bus:inspect([37.06,.54,84.09,-2.8353,-.18625]),
        studio:inspect([20.16,.22,91.88,-3.1113,-.0605]),
        cabinet:inspect([23.773,-.612,95.98,-2.6316,-.0621])
      }
      v.options.rain=null
      v.resize(408,614,'eco')
      // Resize reapplies the preset, including temporal jitter.
      v.options.temporal=false
      results.night=inspect(car)
      v.options.weather='still'
      results.clear=inspect(car)
      v.options.weather='nightRain'
      v.highWater=true
      results.flood=inspect(car)
      return {results,gl:r.getContext().getError()}
    })
    console.log(driver,touch?'Touch':'Desktop',stats)
    assert.deepEqual(errors,[])
    assert.equal(stats.gl,0)
    const {results:a}=stats
    for(const view of [a.bus,a.windscreen,a.studio,a.night]){
      assert(view.visible>200&&view.motion>6)
      assert.equal(view.steady,0)
      assert.equal(view.copies,1)
    }
    for(const view of [a.clear,a.flood,a.cabinet])assert.equal(view.visible,0)
    assert.equal(a.clear.copies+a.flood.copies,0)
    await page.close()
  }
}finally{await browser.close()}
