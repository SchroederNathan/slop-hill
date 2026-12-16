// Render through both the depth-only framebuffer and Three's normal
// allocation path. Force a driver rejection to exercise cleanup as well
// as fallback when light maps change size during play.
import assert from 'node:assert/strict'
import {launchRenderer,driver} from './render-driver.mjs'

const browser=await launchRenderer()
let reference
try{
  for(const fallback of [false,true]){
    const page=await browser.newPage({viewport:{width:1480,height:844}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1024))})
    await page.addInitScript(fallback=>{
      localStorage.setItem('the-bell-below/settings',JSON.stringify({quality:'native',targetFps:'off'}))
      const api=WebGL2RenderingContext.prototype
      const check=api.checkFramebufferStatus,dispose=api.deleteFramebuffer
      const maps=new Set()
      window.allocated=0
      window.inUse=()=>maps.size
      api.checkFramebufferStatus=function(target){
        const status=check.call(this,target)
        const id=this.getParameter(this.FRAMEBUFFER_BINDING)
        if(!id||this.getParameter(this.DRAW_BUFFER0)!==this.NONE)return status
        if(!maps.has(id)){maps.add(id);window.allocated++}
        return fallback?this.FRAMEBUFFER_UNSUPPORTED:status
      }
      api.deleteFramebuffer=function(buffer){
        maps.delete(buffer)
        dispose.call(this,buffer)
      }
    },fallback)
    await page.goto('http://127.0.0.1:5174/')
    await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready||
      !document.querySelector('#retry').hidden,null,{timeout:90000})
    assert(await page.isHidden('#retry'),await page.textContent('#load'))
    // Optional scene textures finish uploading independently of the
    // title. Count the two framebuffer paths with the same assets live.
    await page.waitForFunction(()=>{
      const v=lab.view,ink=v.scene.getObjectByName('Paper boats').material.uniforms
      return v.u.steam.value!==v.dummy&&ink.hasInk.value&&ink.hasPage.value
    })
    const rows=await page.evaluate(async()=>{
      lab.freeze(true)
      const {view:v,journey:j,sim}=lab,{r}=v,gl=r.getContext()
      v.options.rain=.92
      v.camera.fov=61
      v.camera.updateProjectionMatrix()
      const shots=[[2.7,0,31.92,.1,-.03],[-109,4.51,90.4,.03,.07],
        [-37,17.69,-49,-2,.1],[-134.25,2.59,-158,3,-.017]]
      const results=[]
      for(const [k,tier] of ['native','eco','balanced','high','native','eco','native'].entries()){
        v.resize(innerWidth,innerHeight,tier,1)
        const count=allocated
        v.resize(innerWidth,innerHeight,tier,1)
        if(allocated!==count)throw Error('Reallocated maps at the same size')
        v.options.temporal=false
        j.t=6.25+k/20
        j.frame=sim.spawn(shots[k%shots.length],0)
        sim.drive(0,0,0,0,8,0)
        j.frame=sim.frame()
        j.draw()
        const rgba=new Uint8Array(v.width*v.height*4)
        gl.readPixels(0,0,v.width,v.height,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
        const digest=[...new Uint8Array(await crypto.subtle.digest('SHA-256',rgba))]
        let red=0
        for(const map of [v.nearSun,v.farSun,v.spot,v.motionAtlas]){
          r.setRenderTarget(map)
          if(gl.getParameter(gl.DEPTH_BITS)<24||
             gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)
            throw Error('Incomplete depth map')
          red+=gl.getParameter(gl.RED_BITS)
        }
        r.setRenderTarget(null)
        results.push({tier,digest,red,gl:gl.getError(),count,live:inUse(),textures:r.info.memory.textures})
      }
      return results
    })
    assert.deepEqual(errors,[])
    assert.equal(rows[0].count,6)
    assert(rows.at(-1).count>20)
    for(const [i,row] of rows.entries()){
      assert.equal(row.gl,0)
      assert.equal(row.red,fallback?32:0)
      assert.equal(row.live,fallback?0:6)
      if(reference){
        assert.deepEqual(row.digest,reference[i].digest,'Changed frame '+i+' '+row.tier)
        assert.equal(row.textures,reference[i].textures+6)
      }
    }
    reference=rows
    console.log(driver,fallback?'fallback':'depth only',rows.length,'frames',rows.at(-1).count,
      'maps allocated,',rows.at(-1).live,'external framebuffers retained')
    await page.close()
  }
}finally{await browser.close()}
