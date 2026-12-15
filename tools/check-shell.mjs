import {driver,launchRenderer} from './render-driver.mjs'
import assert from 'node:assert/strict'

// Redeploy the exact same camera, skeleton, shadows and weather. Only
// the early depth draw changes. Inspect colour before exposure or TAA.
const browser=await launchRenderer()
try{
  const page=await browser.newPage({viewport:{width:1240,height:730}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,750))})
  await page.goto('http://127.0.0.1:5174/')
  await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready)
  const cases=[{id:6},{id:17},{id:5}]
  for(const quality of ['eco','native']){
    for(const [pose,action,pitch] of [
      ['guard',{guard:1},0],['watch',{inspect:1},-.13],
      ['strike',{strike:.46,ready:1},-.25],['look down',{},-1.24],
    ])cases.push({quality,pose,action,pitch})
  }
  for(const test of cases){
    const info=await page.evaluate(async({id=-1,pose,action,pitch,quality='balanced'})=>{
      const {view:v,world:w}=lab,{r,cast,camera,image}=v
      lab.freeze(true)
      v.resize(innerWidth,innerHeight,quality,1)
      v.options.temporal=false
      const kind=id<0?'Kit':['Clerk','Toller','Creel'][[6,17,5].indexOf(id)]
      let state
      if(id<0){
        const {operator}=await import('/app/cast/company.js')
        lab.shot(-1.82,0,31.8,-.059,pitch,6.2)
        state=operator(lab.frame,6.2,action)
      }else{
        const h=w.haunts[id-1]
        const [x,y,z]=h.here
        const d=id===17?2.5:2.04
        lab.shot(x+d*Math.sin(h.yaw),y,z+d*Math.cos(h.yaw),h.yaw,id===5?-.35:.08,6.2,h.requires)
        state={id,kind,time:2.7,x,y,z,yaw:h.yaw}
      }
      const frame=lab.frame
      frame[11]=1
      cast.clear()
      cast.step([state],1/60)
      v.render(frame,6.2)
      const {mesh,shell,lod,levels}=cast.members.get(id)
      const level=id<0?quality==='eco'&&!action.inspect?1:0:lod
      if(!shell.visible||mesh.skeleton!==shell.skeleton||mesh.geometry!==shell.geometry||mesh.geometry!==levels[level]||id>0&&lod!==0)
        throw Error('Incorrect surface for '+kind+' '+quality+' '+pose)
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
      mesh.visible=true
      if(id<0){
        state.stowed=true
        cast.prepare(camera,'colour')
        if(shell.visible||mesh.visible)throw Error('Body visible through the viewfinder')
      }
      cast.prepare(v.reflected,'mirror')
      if(shell.visible||!mesh.visible)throw Error('Incorrect mirror surface')
      cast.prepare(v.torchCamera,'torch')
      if(shell.visible||!mesh.visible)throw Error('Incorrect flashlight surface')
      return {kind,pixels,drift,lost,gl:r.getContext().getError()}
    },test)
    console.log(driver,test.pose||info.kind,test.quality||'balanced',info)
    assert.equal(info.gl,0)
    assert(info.pixels>20000&&info.lost<info.pixels*.0001)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
