import {chromium} from 'playwright'
import assert from 'node:assert/strict'

// Redeploy the exact same camera, skeleton, shadows and weather. Only
// the early depth draw changes. Inspect colour before exposure or TAA.
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  const page=await browser.newPage({viewport:{width:1240,height:730}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,750))})
  await page.goto('http://127.0.0.1:5174/')
  await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready)
  for(const id of [6,17,5]){
    const info=await page.evaluate(id=>{
      const {view:v,world:w}=lab,{r,cast,camera,image}=v
      const h=w.haunts[id-1]
      lab.freeze(true)
      v.options.temporal=false
      const [x,y,z]=h.here
      const d=id===17?2.5:2.04
      lab.shot(x+d*Math.sin(h.yaw),y,z+d*Math.cos(h.yaw),h.yaw,id===5?-.35:.08,6.2,h.requires)
      const frame=lab.frame
      frame[11]=1
      cast.clear()
      const kind=['Clerk','Toller','Creel'][[6,17,5].indexOf(id)]
      cast.step([{id,kind,time:2.7,x,y,z,yaw:h.yaw}],1/60)
      v.render(frame,6.2)
      const {mesh,shell,lod}=cast.members.get(id)
      if(!shell.visible||mesh.skeleton!==shell.skeleton||mesh.geometry!==shell.geometry||lod!==0)
        throw Error('Incorrect high detail surface')
      if(shell.layers.test(v.torchCamera.layers)||shell.layers.test(v.shadowCamera.layers))
        throw Error('Extra shadow draw')
      const {width,height}=image
      function draw(on,visible){
        shell.visible=on
        mesh.visible=visible
        r.setRenderTarget(image)
        r.render(v.scene,camera)
        const data=new Uint16Array(width*height*4)
        r.readRenderTargetPixels(image,0,0,width,height,data)
        return data
      }
      const pre=draw(true,true),ref=draw(false,true),empty=draw(false,false)
      let pixels=0,lost=0,drift=0
      for(let i=0;i<ref.length;i+=4){
        const difference=a=>Math.max(...[0,1,2].map(k=>Math.abs(ref[i+k]-a[i+k])))
        if(difference(empty)>10)pixels++
        const e=difference(pre)
        if(e>10)lost++
        if(e)drift++
      }
      cast.prepare(v.reflected,'mirror')
      if(shell.visible)throw Error('Unexpected mirror shell')
      return {kind,pixels,drift,lost,gl:r.getContext().getError()}
    },id)
    console.log(info)
    assert.equal(info.gl,0)
    assert(info.pixels>20000&&info.lost<info.pixels*.0001)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
