import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'
import {mkdirSync} from 'node:fs'
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
const errors=[]
mkdirSync('.work/shots',{recursive:true})
try{
 for(const phone of [false,true]){
  const page=await browser.newPage({hasTouch:phone,isMobile:phone,
    viewport:phone?{width:420,height:856}:{width:1360,height:764}})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,700))})
  await page.goto('http://127.0.0.1:5174/')
  await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready)
  for(const [id,kind,tilt] of [[6,'Clerk',.05],[5,'Creel',-.26],[17,'Toller',.074],[6,'Kit',-.08]]){
    const report=await page.evaluate(({id,kind,tilt})=>{
      const {world,view:v,journey:j}=lab,{r,camera,cast,haze,fog}=v
      const h=world.haunts[id-1],b=fog.breath
      const [x,y,z]=h.here
      const d=2.68
      lab.freeze(true)
      b.reset()
      v.options.temporal=false
      v.options.rain=0
      lab.shot(x+d*Math.sin(h.yaw),y,z+d*Math.cos(h.yaw),h.yaw,tilt,7.8,h.requires)
      cast.clear()
      const f=lab.frame
      f[11]=1
      const self=kind==='Kit'
      if(self){
        j.survival.animate(.016)
      }else cast.step([{kind,id,time:3.42,x,y,z,yaw:h.yaw-.86,attention:1,cry:.843}],.016)
      const a=cast.members.get(self?-1:id)
      v.render(f,7.8)
      if(self)j.survival.noise.player({effort:.91,health:86,danger:0},{},7.8)
      else{
        const visitor={id,awake:true,x,y,z,kind,scale:1,serial:3,notice:'notice',seen:true}
        j.survival.noise.creature(visitor,{serial:2},7.8)
      }
      if(!b.pending.length)throw Error('No emission on '+kind+' cue')
      for(let i=0;i<=26;i++)b.update(7.8+i/60)
      const anchor=b.live[0].first.clone()
      const body=a.root.position.clone()
      const age=self?.39:.504
      v.render(f,7.8+age)
      const {width,height}=haze
      const read=()=>{
        const data=new Uint16Array(width*height*4)
        r.readRenderTargetPixels(haze,0,0,width,height,data)
        return data
      }
      const air=read()
      const clouds=b.live,emitted=clouds.length
      const extent=clouds.map(e=>{
        const q=e.here.clone().project(camera)
        return [(q.x+1)*.5*width,(q.y+1)*.5*height,1.2*height*e.width/(Math.max(.01,e.distance-e.width))+30]
      })
      b.live=[]
      fog.integrate()
      const clear=read()
      let pixels=0,peak=0,leak=0
      for(let k=3;k<air.length;k+=4){
        const delta=clear[k]-air[k]
        if(delta>4){
          const n=k>>2,x=n%width,y=Math.floor(n/width)
          if(!extent.some(([u,v,r])=>(x-u)**2+(y-v)**2<r*r))leak++
          pixels++
          peak=Math.max(peak,delta)
        }
      }
      b.live=clouds
      a.root.position.x+=3.4
      b.update(7.8+age)
      const drift=anchor.distanceTo(b.live[0].first)
      a.root.position.copy(body)
      fog.integrate()
      const repeat=read()
      const paused=air.every((v,i)=>repeat[i]===v)
      b.update(10.3)
      b.gather(camera.position)
      const count=b.band.z
      return {emitted,leak,paused,count,pixels,peak,drift,gl:r.getContext().getError()}
    },{id,kind,tilt})
    console.log(phone?'small':'wide',kind,report)
    if(process.env.SHOTS)await page.screenshot({path:'.work/shots/air'+(phone?'Phone':'Wide')+kind+'.png'})
    assert.equal(report.gl,0)
    assert(report.emitted===3&&report.paused&&report.leak===0&&report.count===0&&report.drift===0)
    assert(report.pixels>370&&report.peak>10)
  }
  assert.deepEqual(errors,[])
  await page.close()
 }
}finally{await browser.close()}
