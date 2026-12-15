import {chromium} from 'playwright'
import assert from 'node:assert/strict'

// Decode the actual half floats. A stationary body should have only
// projection jitter. Move the whole rig, then just its jaw, then hide
// it for a frame and require the previous pose to drop out.
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
 for(const phone of [false,true]){
  const page=await browser.newPage({isMobile:phone,hasTouch:phone,
    viewport:phone?{width:480,height:842}:{width:1240,height:730}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,800))})
  await page.goto('http://127.0.0.1:5174/')
  await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready)
  const result=await page.evaluate(()=>{
    const {view:v,world:w}=lab,{r,cast,camera,image,temporal:t}=v
    const h=w.haunts[5]
    lab.freeze(true)
    v.options.temporal=true
    v.options.rain=.83
    const [x,y,z]=h.here
    lab.shot(x+2.21*Math.sin(h.yaw),y,z+2.21*Math.cos(h.yaw),h.yaw,.06,6.2,h.requires)
    const frame=lab.frame
    frame[11]=1
    cast.clear()
    cast.step([{id:7,kind:'Clerk',time:2.7,x,y,z,yaw:h.yaw,cry:.66}],1/60)
    const a=cast.members.get(7),{width,height}=image
    const buf=new Uint16Array(width*height*4)
    const viewMatrix=()=>t.last.clone().multiply(camera.matrixWorld).elements
    const render=()=>{
      const before=viewMatrix()
      v.render(frame,6.2)
      const after=viewMatrix()
      const jitterX=(after[8]-before[8])*width*.5,jitterY=(after[9]-before[9])*height*.5
      r.readRenderTargetPixels(image,0,0,width,height,buf)
      let count=0,invalid=0,right=0,jitter=0,other=0,max=0
      for(let i=3;i<buf.length;i+=4){
        if(!buf[i]){invalid++;continue}
        const n=buf[i]-0x8400
        if(n<0||n>=119*119)continue
        const x=(n%119-59)/59,y=(Math.floor(n/119)-59)/59
        const dx=x*Math.abs(x)*32-jitterX,dy=y*Math.abs(y)*32-jitterY
        const e=Math.hypot(dx,dy)
        if(e<.185)jitter++
        if(dx< -1&&Math.abs(dy)<.25)right++
        if(e>1)other++
        max=Math.max(max,e)
        count++
      }
      return {count,invalid,jitter,right,other,max:Math.round(max*10)/10}
    }
    const cold=render(),still=render()
    a.root.position.add(camera.position.clone().set(.024,0,0).applyQuaternion(camera.quaternion))
    const glide=render()
    a.pose.q('Jaw').x+=.11
    a.pose.q('Jaw').normalize()
    const grimace=render()
    a.active=false
    v.render(frame,6.2)
    a.active=true
    const fresh=render()
    return {cold,still,glide,grimace,fresh,gl:r.getContext().getError()}
  })
  console.log(phone?'phone':'wide',result)
  assert.deepEqual(errors,[])
  assert.equal(result.gl,0)
  const {cold,still,glide,grimace,fresh}=result
  assert(cold.count===0&&cold.invalid>11000&&fresh.count===0&&fresh.invalid>11000)
  assert(still.count>11000&&still.jitter>still.count*.98)
  assert(glide.right>glide.count*.97&&glide.count>11000)
  assert(grimace.jitter>grimace.count*.70&&grimace.other>125)
  await page.close()
 }
}finally{await browser.close()}
