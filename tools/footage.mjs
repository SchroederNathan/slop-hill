// Capture the playable renderer and the Web Audio graph at the same
// simulation timestamps. Render time can vary independently of playback.
// Set poses once per cut. After a cut, the normal game loop owns every pose.
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {strict as assert} from 'node:assert'

const scenes={
  harbour:{length:5,pose:[-1.82,0,31.8,-.059,.087],weather:'sunbreak',
    keys:[['KeyW',.733,3.242]],moves:[[.3,2.5,-.071,-.123],[2.25,4.93,.115,.288]]},
  hearth:{length:4,pose:[-5.45,0,26.23,-.468,-.051],weather:'nightRain',clock:12,
    moves:[[.6,3.84,.475,-.046]],keys:[['KeyD',.79,1.517]]},
  coast:{length:5,pose:[-134.4,2.59,-163.657,-.1,-.36],clock:8.94,progress:2**44+31,weather:'sunbreak',
    moves:[[.58,3.9,.246,.077]]},
  wheel:{length:5,clock:11.31,progress:7,weather:'sunbreak',moves:[[0,4.88,-.142,-.011]]},
  rose:{length:5,weather:'sunbreak',pose:[123.592,.2,106.226,2.93347,.388],
    keys:[['KeyW',.21,4.48]],moves:[[.61,4.77,-.027,-.406]]},
  diner:{length:11,weather:'passing',pose:[14.86,.152,15.897,-1.461,-.113],
    moves:[[0,.56,-.113,-.051]],act:[[.623,'use']]},
  telephone:{night:true,length:13.8,weather:'tide',keys:[['KeyW',.35,2.965]],act:[[3.2,'use']]},
  orpheum:{night:true,length:6,weather:'tide',progress:2**35,act:[[.822,'use']]},
  time:{night:true,length:4.8,foe:6,distance:6.68,pitch:-.035,weather:'still',
    act:[[.16,'torch']],keys:[['KeyQ',.33,2.681]],moves:[[2.57,4.74,-.036,.047]]},
  clerk:{night:true,length:5.8,foe:6,distance:3.52,pitch:-.041,weather:'tide',
    keys:[['KeyW',1.1,1.4],['KeyK',2.26,2.6],['KeyW',2.7,3.003],['KeyJ',3.05,3.59]],
    act:[[1.07,'torch'],[3.05,'swing']],moves:[[3.81,5.29,-.024,-.732]]},
  creel:{night:true,length:4,foe:5,distance:3.72,pitch:-.329,weather:'nightRain',
    act:[[.63,'torch'],[1.924,'torch'],[2.42,'torch']],keys:[['KeyK',2.626,3.83]],moves:[[2.31,3.97,-.053,-.11]]},
  toller:{night:true,length:6,foe:17,distance:5.26,pitch:.037,weather:'still',
    act:[[2.64,'torch']],keys:[['KeyK',3.979,5.7]],moves:[[1.3,5.3,.028,.091]]},
}
const dir='.work/takes'
mkdirSync(dir,{recursive:true})
const width=Number(process.env.W||1920),height=width*9/16
const fps=30,rate=48000,quality=process.env.QUALITY||'ultra'
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
const names=process.argv.slice(2)
try{
  for(const name of names.length?names:Object.keys(scenes)){
    const shot=scenes[name]
    const errors=[]
    assert(shot)
    const frames=Math.round(fps*(process.env.LENGTH?+process.env.LENGTH:shot.length))
    const page=await browser.newPage({viewport:{width,height}})
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,802))})
    await page.addInitScript(({frames,rate,fps})=>{
      window.AudioContext=class extends OfflineAudioContext{
        constructor(){super(2,frames*rate/fps,rate)}
        resume(){return Promise.resolve()}
        suspend(){return Promise.resolve()}
        get state(){return 'running'}
      }
    },{frames,rate,fps})
    await page.goto(shot.night?'http://127.0.0.1:5174/':'http://127.0.0.1:5173/')
    await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready,null,{timeout:60000})
    await page.evaluate(({quality,shot})=>{
      const j=lab.journey
      j.update=()=>{}
      if(j.display)j.display.select(quality)
      else j.settings.quality=quality
      Object.assign(j.settings,{weather:shot.weather,flashes:false,volume:88})
      j.apply()
    },{quality,shot})
    await page.click('#enter')
    const result=await page.evaluate(async({name,shot,fps,frames,rate,width,height})=>{
      const {journey:j,world,sim,view:v}=lab
      await j.audio.ready
      const ctx=j.audio.ctx
      if(!j.audio.buffers.wind)throw Error('No sound bank')
      if(width!==v.width||height!==v.height)throw Error('Rendering at the wrong resolution')
      let pose=shot.pose,progress=shot.progress||0
      if(shot.foe){
        const a=world.haunts[shot.foe-1]
        const [x,y,z]=a.here
        pose=[x+Math.sin(a.yaw)*shot.distance,y,z+Math.cos(a.yaw)*shot.distance,a.yaw,shot.pitch]
        progress=a.requires
      }
      if(name==='wheel'){
        const {pierPoint,bearing}=await import('/world/midway.js')
        pose=[...pierPoint([0,.398,2.788]),bearing,-.134]
      }
      if(name==='orpheum'){
        const {approach}=await import('/world/bearings.js')
        const [x,y,z]=approach[14]
        const [,u,w,q]=world.signals.find(s=>s[0]===14)
        pose=[x,y,z,Math.atan2(x-u,z-q),Math.atan2(w-y-1.62,Math.hypot(x-u,z-q))]
      }
      j.input.clear()
      j.t=shot.clock??6.2
      j.frame=sim.spawn(pose,progress)
      j.accum=0
      if(name==='wheel'){
        sim.drive(0,0,0,0,4,0)
        for(let i=0;i<Math.round(j.t*60);i++)sim.drive(0,0,0,0,0,0)
        const f=sim.frame()
        if(!f[126])throw Error('Missed the boarding platform')
        sim.drive(0,0,1.081-f[3],-.233-f[4],0,0)
        j.frame=sim.frame()
      }
      if(name==='coast')v.passageAt=0
      j.survival?.reset(true)
      j.survival?.animate(0)
      j.call=null
      v.temporal.stable=0
      const canvas=v.r.domElement
      for(let i=0;i<12;i++)j.draw()
      if(name==='orpheum'){
        for(let n=0;n<180&&v.reelStatus==='loading';n++)await new Promise(requestAnimationFrame)
        if(v.reelStatus!=='ready')throw Error('Missing film')
      }
      if(name==='hearth')for(let i=0;i<113;i++)v.burner.step(j.t-(112-i)/60)
      const cfg={codec:'avc1.64002a',width,height,framerate:fps,latencyMode:'realtime',
        bitrate:Math.ceil(width*height*16),avc:{format:'annexb'}}
      const chunks=[],events=[],fail=[]
      const encoder=new VideoEncoder({
        output(packet){const view=new Uint8Array(packet.byteLength);packet.copyTo(view);chunks.push(view)},
        error(e){fail.push(e.message)}
      })
      encoder.configure(cfg)
      const ramp=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)}
      const offline=OfflineAudioContext.prototype
      let mix,last=null,speech=null
      for(let k=0;k<frames;k++){
        const t=k/fps,i=j.input
        i.keys.clear()
        for(const [key,start,end] of shot.keys||[])if(t>=start&&t<end)i.keys.add(key)
        for(const [at,action] of shot.act||[])if(Math.round(at*fps)===k)i.pulse(action)
        if(name==='diner'&&t>1.04&&j.frame[121])i.dial=Math.max(-2,Math.min(2,876-j.frame[122]))
        if(name==='orpheum'&&k>=58&&k<58+12*8&&(k-58)%8===0)i.switches.send(1)
        for(const [start,end,yaw,pitch] of shot.moves||[]){
          const step=ramp((t+1/fps-start)/(end-start))-ramp((t-start)/(end-start))
          i.turn+=yaw*step
          i.tilt+=pitch*step
        }
        j.t+=1/fps
        j.tick(1/fps)
        const f=j.frame,p=f.pulse
        if(speech===null&&j.audio.voice)speech=+t.toFixed(3)
        if(k%fps===0||p&&(p.contactSerial!==last?.contactSerial||p.impactSerial!==last?.impactSerial)){
          events.push([+t.toFixed(2),...Array.from(f.slice(0,5),v=>+v.toFixed(2)),f[13],j.call?.id,p?.contact,p?.health,p?.impactType])
        }
        last=p
        const picture=new VideoFrame(canvas,{timestamp:Math.round(1e6*t),duration:Math.round(1e6/fps)})
        encoder.encode(picture,{keyFrame:k%(fps*2)===0})
        picture.close()
        if(encoder.encodeQueueSize>8)await encoder.flush()
        if(fail.length)throw Error(fail[0])
        const next=k===frames-1?null:offline.suspend.call(ctx,(k+1)/fps)
        if(k===0)mix=ctx.startRendering()
        else await offline.resume.call(ctx)
        if(next)await next
      }
      await encoder.flush()
      encoder.close()
      const track=await mix
      const audio=new Float32Array(track.length*2)
      let peak=0
      for(let c=0;c<2;c++){
        const a=track.getChannelData(c)
        for(let i=0;i<a.length;i++){
          audio[i*2+c]=a[i]
          peak=Math.max(peak,Math.abs(a[i]))
        }
      }
      window.movie=new Blob(chunks)
      window.mix=new Blob([audio])
      return {frames:chunks.length,peak,bytes:movie.size,sound:window.mix.size,gl:v.r.getContext().getError(),speech,events}
    },{name,shot,fps,frames,width,height,rate})
    console.log(name,JSON.stringify(result))
    assert.equal(result.frames,frames)
    assert(result.peak>.002&&result.peak<1.05&&result.gl===0)
    if(!process.env.LENGTH&&name==='clerk'){
      assert(result.events.some(evt=>evt[10]===1)&&result.events.some(evt=>evt[8]==='down'))
      assert(result.events.every(evt=>evt[9]===100))
    }
    assert.deepEqual(errors,[])
    const stem=dir+'/'+name
    for(const [source,ext,n] of [['movie','264',result.bytes],['mix','f32',result.sound]]){
      const data=[]
      for(let i=0;i<n;i+=2097152){
        const a=await page.evaluate(async({source,i})=>{
          const buf=new Uint8Array(await window[source].slice(i,i+2097152).arrayBuffer())
          return buf.toBase64()
        },{source,i})
        data.push(Buffer.from(a,'base64'))
      }
      const bytes=Buffer.concat(data)
      assert.equal(bytes.length,n)
      writeFileSync(stem+'.'+ext,bytes)
    }
    await page.close()
    const r=spawnSync('ffmpeg',['-v','error','-y','-r',String(fps),'-f','h264','-i',stem+'.264',
      '-f','f32le','-ar',String(rate),'-ac','2','-i',stem+'.f32','-c:v','copy','-c:a','aac',
      '-b:a','256k','-movflags','faststart',stem+'.mp4'],{stdio:'inherit'})
    assert.equal(r.status,0)
  }
}finally{await browser.close()}
