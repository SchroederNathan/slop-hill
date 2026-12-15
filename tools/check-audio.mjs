import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto('http://127.0.0.1:5174/')
  await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready)
  const results=await page.evaluate(async ()=>{
    const {QuayAudio}=await import('/app/audio.js')
    const {default:clips}=await import('/app/sounds.js')
    const {default:calls}=await import('/world/voices.js')
    const lab=window.lab,src=new QuayAudio(lab.world)
    lab.freeze(true)
    src.start(.003)
    await src.ready
    for(const filter of [src.water.input,src.air]){
      if(filter.channelCountMode!=='explicit'||filter.channelCount!==2)throw Error('Unstable stereo bus')
    }
    const rms=[]
    for(const [id,buffer] of Object.entries(src.buffers)){
      const values=buffer.getChannelData(0)
      const power=values.reduce((a,b)=>a+b*b,0)
      rms.push([id,Math.sqrt(power/values.length)])
    }
    const sound=src.buffers.sounds
    const bad=[]
    for(const [id,[from,duration]] of Object.entries(clips)){
      const b=sound.getChannelData(0).slice(Math.floor(from*sound.sampleRate),Math.floor((from+duration)*sound.sampleRate))
      if(b.reduce((sum,v)=>sum+Math.abs(v),0)/b.length<.002)bad.push(id)
    }
    let lines=0,voicePeak=0
    for(let i=0;i<calls.length;i++){
      const c=src.buffers['call'+i]
      if(Math.abs(c.duration-calls[i].duration)>.121)bad.push('call'+i)
      let stop=0
      const data=c.getChannelData(0)
      for(const [a,b,caption] of calls[i].captions){
        const samples=data.subarray(Math.floor(a*c.sampleRate),Math.ceil(b*c.sampleRate))
        let ss=0
        for(const r of samples){voicePeak=Math.max(voicePeak,Math.abs(r));ss+=r*r}
        if(a<stop||b>c.duration+.024||b<=a||!caption||Math.sqrt(ss/samples.length)<.033)bad.push('alignment '+i)
        stop=b
        lines++
      }
      src.speak(i)
    }
    for(let i=1;i<88;i++){
      const f=lab.frame
      f[6]=i*.04;f[121]=i%2;f[123]=i/88;f[5]=1.31;f[8]=i===33?.5:0
      src.update(f,i*.255,{amount:i/88,name:'diner'},.5,false)
    }
    const f=lab.frame
    f[0]=-35;f[1]=1.7;f[2]=53;f[12]=1<<14
    src.update(f,6,{amount:1,name:'cinema'},.5,false,6)
    if(!src.song||Math.abs(src.buffers.matinee.duration-35)>.12)bad.push('matinee')
    f[12]=0
    f.panel={id:14,roll:false}
    src.update(f,7,{amount:1,name:'cinema'},.5,false)
    if(!src.song)bad.push('negative')
    f.panel=null
    src.update(f,8,{amount:1,name:'cinema'},.5,false)
    if(src.song)bad.push('switch')
    src.stopVoice()
    const {eddies,hydrophone}=await import('/app/hydrophone.js')
    const flow=eddies()
    if(flow[0]!==flow.at(-1)||!flow.every(Number.isFinite))bad.push('bubble loop')
    const pressure=Math.sqrt(flow.reduce((sum,s)=>sum+s*s,0)/flow.length)
    if(pressure<.08||pressure>.19)bad.push('tide level')
    const test=async immersion=>{
      const ctx=new OfflineAudioContext(2,48000,48000)
      const shell=hydrophone(ctx,ctx.destination)
      const osc=ctx.createOscillator(),voice=ctx.createOscillator()
      osc.frequency.value=3900
      voice.frequency.value=1700
      osc.connect(shell.input)
      voice.connect(ctx.destination)
      osc.start();voice.start()
      shell.update(immersion)
      const buf=await ctx.startRendering(),x=buf.getChannelData(0)
      const bin=f=>{
        let re=0,im=0
        for(let i=24000;i<48000;i++){
          const phase=2*Math.PI*f*i/48000
          re+=Math.sin(phase)*x[i];im+=Math.cos(phase)*x[i]
        }
        return Math.hypot(re,im)/12000
      }
      return [bin(3900),bin(1700)]
    }
    const dry=await test(0),wet=await test(2)
    if(!(dry[0]>.95&&wet[0]<.05&&Math.abs(dry[1]-wet[1])<.02))bad.push('submerged mix')
    for(const n of [1,2,0])src.update(f,8,{amount:0,name:''},0,false,0,Infinity,[],n)
    const {Offshore,releases,exhale}=await import('/app/offshore.js')
    const {sounding}=await import('/world/sounding.js')
    const watch=new Offshore(src)
    const cam={position:{x:-134,y:4.2,z:-164},rotation:{y:0}}
    for(const young of [true,false]){
      const sample=exhale(young)
      const level=Math.sqrt(sample.reduce((a,v)=>a+v*v,0)/sample.length)
      if(!(level>.11&&level<.29&&Math.abs(sample.at(-1))<.001&&sample[0]===0))bad.push('air level')
    }
    const tick=(age,mute=false)=>{
      watch.update({pod:age===null?null:[sounding(age),sounding(age,true)],camera:cam},mute)
    }
    for(const freq of [10,30,65,144]){
      for(let i=0;i<16*freq;i++){
        const age=i/freq
        tick(age)
        tick(age)
        // Audio callbacks cannot run until the synchronous loop returns.
        if(watch.running.size!==releases.filter(([t])=>t<=age).length){
          bad.push('offshore timing at '+age+' / '+freq)
          break
        }
      }
      tick(null)
      tick(7.62,true)
      if(watch.running.size)bad.push('muted crossing')
    }
    cam.position.x=55
    for(let i=0;i<160;i++)tick(i*.1)
    if(watch.running.size)bad.push('distant crossing')
    src.pause(true)
    src.pause(false)
    await src.ctx.close()
    return {rms,bad,dry,wet,lines,voicePeak}
  })
  assert.deepEqual(errors,[])
  const {default:calls}=await import('../world/voices.js')
  assert.deepEqual(results.rms.map(e=>e[0]).sort(),
    ['foley','wind','fire','rain','static','sounds','reel','matinee',...calls.map((_,i)=>'call'+i)].sort())
  for(const [name,n] of results.rms)assert(n>.008&&n<.7,name)
  assert.deepEqual(results.bad,[])
  console.log('Surface and voice amplitudes',results.dry,'and underwater',results.wet)
  assert(results.voicePeak<1,results.voicePeak)
  console.log('Decoded',results.rms.length,'tracks,',results.lines,'captioned lines, peak',results.voicePeak,'and all 34 sound effects')
}finally{await browser.close()}
