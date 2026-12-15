// Compare the resolved image with the 12 independent subpixel samples.
// The colour buffer's alpha says which samples hit a skinned surface.
// A wire or strand can be thinner than one pixel for the whole sequence.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
const errors=[],shots=process.env.SHOTS
if(shots)mkdirSync('.work/shots',{recursive:true})
try{
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))})
  await page.goto('http://127.0.0.1:5174/')
  await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready,null,{timeout:60000})
  for(const kind of ['Clerk','Creel','Toller']){
    const result=await page.evaluate(kind=>{
      const {view:v}=lab,{r,cast,camera,temporal}=v
      lab.freeze(true)
      Object.assign(v.options,{rain:0,film:0,temporal:true})
      lab.shot(-1.82,0,29,0,.031,7.2)
      const frame=lab.frame
      frame[11]=1
      cast.clear()
      const x=-1.82,y=0,z=26.35
      const state={kind,id:1,time:3.42,x,y,z,yaw:-.88,attention:1,cry:.843}
      cast.step([state],1/60)
      const actor=cast.members.get(1)
      camera.position.set(x,1.62,29)
      camera.lookAt(x,kind==='Creel'?.728:1.46,z)
      temporal.stable=temporal.index=0
      const w=694,h=720,n=w*h,start=(v.width-w)/2
      const read=t=>{
        const data=new Uint8Array(n*4)
        r.readRenderTargetPixels(t,start,0,w,h,data)
        return data
      }
      const hits=new Uint8Array(n)
      const input=new Float32Array(n),square=new Float32Array(n),filtered=new Float32Array(n),power=new Float32Array(n)
      const luma=(a,i)=>.2126*a[i]+.7152*a[i+1]+.0722*a[i+2]
      let last
      for(let sample=-12;sample<12;sample++){
        v.render(frame,7.2)
        if(sample<0)continue
        const raw=read(temporal.input),out=read(temporal.prev)
        for(let i=0;i<n;i++){
          if(out[4*i+3]===0)hits[i]++
          const a=luma(raw,i*4),b=luma(out,i*4)
          input[i]+=a
          filtered[i]+=b
          square[i]+=a*a
          power[i]+=b*b
        }
        last=out
      }
      const pic=r.domElement.toDataURL().split(',')[1]
      function region(where){
        let count=0,raw=0,variation=0,bias=0
        for(let i=0;i<n;i++){
          if(!where(hits[i]))continue
          const a=input[i]/12,b=filtered[i]/12
          const delta=square[i]/12-a*a
          if(delta<49)continue
          count++
          raw+=delta
          variation+=power[i]/12-b*b
          bias+=(a-b)**2
        }
        const rms=x=>+Math.sqrt(x/count).toFixed(2)
        return {count,raw:rms(raw),filtered:rms(variation),error:rms(bias)}
      }
      // Slide the rig, keeping its joints and the final camera pose
      // identical. Compare the last frame with our independent average.
      const drift=[]
      for(const speed of [.63,2.41,6.18]){
        temporal.index=temporal.stable=0
        for(let k=11;k>=0;k--){
          actor.root.position.x=x-k*speed*2.65*2/(h*camera.projectionMatrix.elements[5])
          v.render(frame,7.2)
        }
        const moved=read(temporal.prev)
        let count=0,rms=0,raw=0
        for(let i=0;i<n;i++){
          if(hits[i]===0||hits[i]===12)continue
          const variance=square[i]/12-(input[i]/12)**2
          if(variance<49)continue
          count++
          raw+=variance
          rms+=(luma(moved,i*4)-input[i]/12)**2
        }
        drift.push({speed,rms:+Math.sqrt(rms/count).toFixed(2),ratio:+Math.sqrt(rms/raw).toFixed(2)})
        last=moved
      }
      // Reveal the street in one tick. Any lingering skin here indicates
      // the history weight was high enough to leave a visible ghost.
      actor.active=false
      v.render(frame,7.2)
      const gone=read(temporal.input),now=read(temporal.prev)
      let released=0,residual=0,hot=0
      for(let i=0;i<n;i++){
        if(last[4*i+3]||now[i*4+3]!==255)continue
        const delta=Math.abs(luma(gone,4*i)-luma(now,4*i))
        residual+=delta*delta
        released++
        if(delta>10)hot++
      }
      return {pic,drift,fringe:region(c=>c>0&&c<12),fine:region(c=>c>0&&c<4),
        release:{pixels:released,rms:+Math.sqrt(residual/released).toFixed(3),hot},
        gl:r.getContext().getError()}
    },kind)
    const {pic,...stats}=result
    if(shots)writeFileSync('.work/shots/'+shots+kind+'.png',Buffer.from(pic,'base64'))
    console.log(kind,JSON.stringify(stats))
    assert.equal(stats.gl,0)
    assert(stats.fringe.count>1000&&stats.fine.count>120)
    for(const region of [stats.fringe,stats.fine]){
      assert(region.filtered<region.raw*.26)
      assert(region.error<region.raw*.37)
    }
    assert(stats.drift.every(d=>d.ratio<.62))
    assert(stats.release.pixels>15000&&stats.release.rms<.75&&stats.release.hot<5)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
