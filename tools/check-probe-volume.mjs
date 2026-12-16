// Read back the loaded 3D light field. Compare every byte with its source
// PNG, including alpha, the last row of each band and the height order.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import sharp from 'sharp'
import {driver,launchRenderer} from './render-driver.mjs'
import {grid} from '../world/lighting.js'

const [w,h,d]=grid.dims
const {data,info}=await sharp('public/light/probes.png').raw().toBuffer({resolveWithObject:true})
assert.deepEqual([info.width,info.height,info.channels],[w*6,h*d,4])
const sha=createHash('sha256')
for(let k=0;k<6;k++)for(let row=0;row<info.height;row++){
  const start=4*w*(row*6+k)
  sha.update(data.subarray(start,start+4*w))
}
const browser=await launchRenderer()
try{
  const page=await browser.newPage({viewport:{width:940,height:540}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto('http://127.0.0.1:5174/')
  await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready,null,{timeout:90000})
  const result=await page.evaluate(async()=>{
    lab.freeze(true)
    const {u,r}=lab.view,map=u.probes.value
    const {width,height,depth}=map.image
    const gl=r.getContext(),fb=gl.createFramebuffer()
    const texture=r.properties.get(map).__webglTexture
    const pixels=new Uint8Array(width*height*depth*4)
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fb)
    for(let layer=0;layer<depth;layer++){
      gl.framebufferTextureLayer(gl.READ_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,texture,0,layer)
      if(gl.checkFramebufferStatus(gl.READ_FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Unreadable layer '+layer)
      gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pixels,layer*width*height*4)
    }
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null)
    gl.deleteFramebuffer(fb)
    const digest=await crypto.subtle.digest('SHA-256',pixels)
    return {width,height,depth,hash:[...new Uint8Array(digest)],gl:gl.getError()}
  })
  assert.deepEqual(errors,[])
  assert.deepEqual(result,{width:w,height:d,depth:h*6,hash:[...sha.digest()],gl:0})
  console.log(driver,result.depth,'layers match all',data.length,'source bytes')
}finally{await browser.close()}
