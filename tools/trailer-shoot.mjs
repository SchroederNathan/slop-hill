// Capture clean RGB plates from the browser. The shutter samples light at
// multiple poses within each frame, before tone mapping or video encoding.
import {chromium} from 'playwright'
import {mkdirSync,readFileSync,renameSync,existsSync} from 'node:fs'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {strict as assert} from 'node:assert'
const list=JSON.parse(readFileSync('tools/trailer-cut.json'))
const width=Number(process.env.W||3840),height=width*9/20
const fps=24
const dest='.work/trailer-'+width
const selected=process.argv.slice(2)
const args=['--enable-gpu','--ignore-gpu-blocklist','--disable-background-timer-throttling']
assert(Number.isInteger(height)&&!(height%2))
assert(list.at(-1).end===30*fps)
mkdirSync(dest,{recursive:true})
const browser=await chromium.launch({channel:'chromium',args})
const counts=file=>Number(execFileSync('ffprobe',['-loglevel','error','-count_packets','-select_streams','v:0',
  '-show_entries','stream=nb_read_packets','-of','csv=p=0',file],{encoding:'utf8'}))
try{
  let start=0
  for(const cut of list){
    const {scene}=cut
    const frames=cut.end-start
    start=cut.end
    if(scene==='black'||selected.length&&!selected.includes(scene))continue
    const out=dest+'/'+scene
    if(process.env.CONTINUE&&existsSync(out+'.mkv')&&counts(out+'.mkv')===frames)continue
    const samples=Number(process.env.SAMPLES||cut.samples||20)
    const errors=[]
    const before=performance.now()
    const page=await browser.newPage({viewport:{width,height}})
    // Keep this take independent of the Vite live-reload channel while
    // editing the trailer page. Each shot opens a fresh development page.
    await page.routeWebSocket(/^ws:\/\/127\.0\.0\.1:5174\//,()=>{})
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,900))})
    await page.goto('http://127.0.0.1:5174/',{timeout:120000})
    await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready,null,{timeout:120000})
    await page.evaluate(async({width,height,frames,cut,samples,fps})=>{
      const {view:v}=lab
      const {stage}=await import('/tools/trailer-scenes.mjs')
      const {Lens}=await import('/app/plate.js')
      v.resize(width,height,'native')
      if(!v.fp||v.width!==width||v.height!==height)throw Error('High precision buffer unavailable')
      const seconds=frames/fps
      v.temporal.u.grainAmount.value=.47
      const pose=await stage(cut.scene,seconds)
      const lens=new Lens(v)
      lens.stock=0
      lens.fNumber=cut.iris
      lens.wide=true
      const focus=(k,m)=>{
        const d=cut.focus
        if(d==='watch'){
          const wrist=v.cast.members.get(-1).pose.bones.Seconds.bone
          wrist.getWorldPosition(m)
          return Math.max(.16,v.camera.position.distanceTo(m)-.004+.021*Math.exp(-9*k))
        }
        if(typeof d==='number')return d
        const [a,b,lo=0,hi=1]=d
        const t=Math.max(0,Math.min(1,(k-lo)/(hi-lo)))
        const u=d.length<3?k:t*t*(3-2*t)
        return 1/((1-u)/a+u/b)
      }
      const m=v.camera.position.clone()
      lens.focusAt(v,.5,.5)
      window.picture=index=>{
        lens.begin(v)
        lens.count=lens.u.samples.value=samples
        // A 180-degree shutter. Move the actual camera, cloth and figures
        // between rays through the iris instead of blurring a finished image.
        for(let i=0;i<samples;i++){
          const s=(index+.5+((i+.5)/samples-.5)*.5)/fps
          const {frame,time}=pose(s)
          lens.centre.copy(v.camera.position)
          lens.focus=focus(s/seconds,m)
          v.temporal.stable=12
          lens.sample(v,frame,time)
        }
        const gl=v.r.getContext()
        if(gl.getError()!==0||gl.isContextLost())throw Error('Render error, frame '+index)
        return v.r.domElement.toDataURL('image/png').split(',')[1]
      }
    },{width,height,frames,cut,samples,fps})
    const ffmpeg=spawn('ffmpeg',['-loglevel','error','-y','-framerate',String(fps),'-f','image2pipe','-c:v','png',
      '-i','pipe:0','-an','-c:v','libx264rgb','-threads','5','-crf','7','-preset','veryfast','-pix_fmt','rgb24',out+'.partial.mkv'],
      {stdio:['pipe','ignore','inherit']})
    const closed=once(ffmpeg,'close')
    try{
      for(let n=0;n<frames;n++){
        const base64=await page.evaluate(i=>window.picture(i),n)
        assert.deepEqual(errors,[])
        const buf=Buffer.from(base64,'base64')
        assert(buf.length>10000,'Empty image')
        if(!ffmpeg.stdin.write(buf))await once(ffmpeg.stdin,'drain')
        if(n%12===0)console.log(scene,n+1,'/',frames,samples+' rays per pixel',Math.round((performance.now()-before)/100)/10+'s')
      }
    }finally{
      ffmpeg.stdin.end()
      await page.close()
    }
    const [status]=await closed
    assert.equal(status,0)
    assert.equal(counts(out+'.partial.mkv'),frames)
    renameSync(out+'.partial.mkv',out+'.mkv')
    console.log(scene,'complete',Math.round((performance.now()-before)/1000)+'s')
  }
}finally{await browser.close()}
