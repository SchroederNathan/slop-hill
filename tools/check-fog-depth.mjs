// Compare the complete ungraded fog buffer with all 64 layers lit on
// every ray. Use the same injection shader, depth, jitter and camera.
import assert from 'node:assert/strict'
import {driver,launchRenderer} from './render-driver.mjs'
const browser=await launchRenderer()
try{
  const page=await browser.newPage({viewport:{width:1000,height:620}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1024))})
  await page.goto('http://127.0.0.1:5174/')
  await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready,null,{timeout:60000})
  const result=await page.evaluate(async large=>{
    lab.freeze(true)
    const {view:v}=lab,{r,fog,camera,u}=v
    const T=await import('/node_modules/three/build/three.module.js')
    const read=target=>{
      const data=new (v.fp?Uint16Array:Uint8Array)(target.width*target.height*4)
      r.readRenderTargetPixels(target,0,0,target.width,target.height,data)
      return data
    }
    const views=[
      [1381,771,'native',-1.82,0,31.8,-.059,.016],
      [991,619,'high',11.93,.152,21.84,-.87,-.038],
      [573,939,'balanced',-109,4.51,90.4,.03,.07],
      [1373,607,'native',-134.25,2.59,-158,3,-.017],
      [1701,971,'native',-4.225,0,26.227,0,-.069],
      [810,528,'eco',-37,17,-49,-1.7,-.52],
      [1011,605,'native',4.18,0,85.9,-.07,.13],
      [1683,952,'native',2,0,-73.82,1.5,-.28],
    ]
    if(large)views.push([2560,1440,'native',-1.82,0,31.8,-.059,-.117],[3840,2160,'native',11.93,.152,21.84,-.87,-.038])
    let pixels=0,total=0,saved=0
    const changed=[]
    for(const [i,[w,h,tier,...pose]] of views.entries()){
      v.resize(w,h,tier,1)
      v.options.rain=i%2?.92:0
      camera.zoom=i===4?3.8:1
      if(i===6)camera.setViewOffset(3021,1801,2005,610,w,h)
      else camera.clearViewOffset()
      lab.shot(...pose,7.26+i*.235)
      const scene=read(v.haze)
      const {x,y}=u.fogGrid.value
      const data=new Uint8Array(x*y)
      const mask=u.fogLimit.value
      const full=new T.DataTexture(data.fill(255),x,y,T.RedFormat)
      full.needsUpdate=true
      u.fogLimit.value=full
      fog.integrate()
      u.fogLimit.value=mask
      full.dispose()
      const reference=read(v.haze)
      let changes=0
      for(let k=0;k<scene.length;k+=4){
        if(scene[k]!==reference[k]||scene[k+1]!==reference[k+1]||
           scene[k+2]!==reference[k+2]||scene[k+3]!==reference[k+3])changes++
      }
      if(changes)changed.push([i,changes])
      pixels+=scene.length/4
      const gl=r.getContext(),limits=new Uint8Array(x*y*4)
      r.setRenderTarget(mask.renderTarget)
      gl.readPixels(0,0,x,y,gl.RGBA,gl.UNSIGNED_BYTE,limits)
      r.setRenderTarget(null)
      for(let k=0;k<limits.length;k+=4)saved+=Math.max(0,63-limits[k])
      total+=x*y*64
    }
    return {views:views.length,pixels,total,saved,changed,error:r.getContext().getError()}
  },process.env.LARGE==='1')
  console.log(driver,JSON.stringify(result))
  assert.deepEqual(errors,[])
  assert.equal(result.error,0)
  assert.deepEqual(result.changed,[])
  assert(result.saved>result.total*.2&&result.saved<result.total*.95)
}finally{await browser.close()}
