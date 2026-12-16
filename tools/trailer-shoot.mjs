// Capture clean RGB plates from the browser. The shutter samples light at
// multiple poses within each frame, before tone mapping or video encoding.
import {launchRenderer} from './render-driver.mjs'
import {mkdirSync,readFileSync,renameSync,existsSync,writeFileSync} from 'node:fs'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {createHash} from 'node:crypto'
import {shots} from './trailer-scenes.mjs'
import {preset} from '../app/graphics.js'
import {strict as assert} from 'node:assert'
const list=JSON.parse(readFileSync('tools/trailer-cut.json'))
const square=process.env.SQUARE==='1'
const framing=square?JSON.parse(readFileSync('tools/trailer-square.json')):null
const masterWidth=square?2160:3840
const width=Number(process.env.W||masterWidth),height=square?width:width*9/20
const fps=30
const samples=Number(process.env.SAMPLES||48)
const dest=(square?'.work/slop-hill-square-':'.work/slop-hill-')+fps+'-'+width
const exact=readFileSync('exact.rev','utf8').trim()
const native=preset('native')
const sha=data=>createHash('sha256').update(data).digest('hex')
const source=sha(['tools/trailer-shoot.mjs','tools/trailer-scenes.mjs','app/view.js','app/plate.js',
  'app/graphics.js','app/mist.js'].map(file=>readFileSync(file,'utf8')).join('\n'))
const selected=process.argv.slice(2)
assert(Number.isInteger(height)&&height>0&&!(height%2))
if(square){
  assert.deepEqual(Object.keys(framing),Object.keys(shots))
  for(const {fov,turn,end=turn} of Object.values(framing)){
    assert(fov>0&&fov<180)
    for(const pair of [turn,end])assert(pair.length===2&&pair.every(Number.isFinite))
  }
}
assert(list.at(-1).end===30*fps)
assert.deepEqual(list.map(s=>s.scene),Object.keys(shots))
assert(selected.every(name=>Object.hasOwn(shots,name)), 'Unknown take')
assert(Number.isInteger(samples)&&samples>0&&samples<=48)
assert(width<masterWidth||samples===48,'The master requires the full desktop lens')
assert.equal(execFileSync('git',['-C','.work/exact','rev-parse','HEAD'],{encoding:'utf8'}).trim(),exact)
mkdirSync(dest,{recursive:true})
const browser=await launchRenderer('chromium',['--disable-background-timer-throttling'])
const counts=file=>Number(execFileSync('ffprobe',['-loglevel','error','-count_packets','-select_streams','v:0',
  '-show_entries','stream=nb_read_packets','-of','csv=p=0',file],{encoding:'utf8'}))
try{
  let start=0
  for(const cut of list){
    const {scene}=cut
    const frames=cut.end-start
    start=cut.end
    if(selected.length&&!selected.includes(scene))continue
    const out=dest+'/'+scene
    const recipe={source,exact,cut,frames,width,height,fps,samples,native,framing:framing?.[scene]}
    const spec=out+'.json'
    if(process.env.CONTINUE&&existsSync(out+'.mkv')&&existsSync(spec)){
      const old=JSON.parse(readFileSync(spec))
      if(JSON.stringify(recipe)===JSON.stringify(old.recipe)&&counts(out+'.mkv')===frames&&
        old.sha256===sha(readFileSync(out+'.mkv')))continue
    }
    const hashes=new Set()
    const errors=[]
    const before=performance.now()
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1})
    // Keep this take independent of the Vite live-reload channel while
    // editing the trailer page. Each shot opens a fresh development page.
    await page.routeWebSocket(/^ws:\/\/127\.0\.0\.1:5174\//,()=>{})
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,900))})
    await page.goto('http://127.0.0.1:5174/',{timeout:120000})
    await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready,null,{timeout:120000})
    const settings=await page.evaluate(async({width,height,frames,cut,samples,fps,native,framing})=>{
      const {view:v,journey:j}=lab
      const {stage}=await import('/tools/trailer-scenes.mjs')
      const {Lens}=await import('/app/plate.js')
      // Take the very same preset route as the settings panel, including
      // texture residency, dynamic resolution and all independent passes.
      lab.freeze(true)
      j.display.select('native')
      j.apply()
      j.resize()
      const gl=v.r.getContext()
      const actual=()=>({
        width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,scale:j.display.pace.scale,
        textures:j.display.loadedTextures,fp:!!v.fp,detail:v.detail,shadows:v.shadows,
        near:v.nearSun.width,far:v.farSun.width,torch:v.spot.width,atlas:v.motionAtlas.height,
        relief:v.u.reliefQuality.value,ao:v.u.aoSlices.value,fog:[v.fog.volume.width,v.fog.volume.height],
        reflection:v.reflectionLevel,mirror:[v.mirror.width,v.mirror.height],
        rays:v.u.traceFire.value,bounce:v.u.gi.value,water:v.u.waterOn.value,bloom:v.u.strength.value,
        aa:v.options.temporal
      })
      for(const [key,value] of Object.entries(native)){
        if(j.settings[key]!==value)throw Error('Missing Native option '+key)
      }
      if(v.mobile||v.width!==width||v.height!==height)throw Error('Native desktop size unavailable')
      const seconds=frames/fps
      v.temporal.u.grainAmount.value=.47
      const pose=await stage(cut.scene,seconds,framing)
      const lens=new Lens(v)
      lens.stock=0
      lens.fNumber=cut.iris
      lens.wide=true
      const focus=k=>{
        const d=cut.focus
        if(typeof d==='number')return d
        const [a,b,lo=0,hi=1]=d
        const t=Math.max(0,Math.min(1,(k-lo)/(hi-lo)))
        const u=d.length<3?k:t*t*(3-2*t)
        return 1/((1-u)/a+u/b)
      }
      lens.focusAt(v,.5,.5)
      const setup=actual()
      window.picture=index=>{
        lens.begin(v)
        if(lens.count!==48)throw Error('Desktop 48-sample iris unavailable')
        if(samples<lens.count)lens.count=lens.u.samples.value=samples
        // A 180-degree shutter. Move the actual camera, cloth and figures
        // between rays through the iris instead of blurring a finished image.
        for(let i=0;i<samples;i++){
          const s=(index+.5+((i+.5)/samples-.5)*.5)/fps
          const {frame,time}=pose(s)
          lens.centre.copy(v.camera.position)
          lens.focus=focus(s/seconds)
          v.temporal.stable=12
          const done=lens.sample(v,frame,time)
          if(done!==(i===samples-1))throw Error('Incomplete exposure')
        }
        if(JSON.stringify(actual())!==JSON.stringify(setup))throw Error('Quality changed within take')
        if(gl.getError()!==0||gl.isContextLost())throw Error('Render error, frame '+index)
        return v.r.domElement.toDataURL('image/png').split(',')[1]
      }
      return setup
    },recipe)
    const grid=Math.max(8,Math.sqrt(width*height/46200))
    assert.deepEqual(settings,{width,height,scale:1,textures:'full',fp:true,detail:3,shadows:3,near:4096,far:3072,
      torch:1280,atlas:2048,relief:1.5,ao:4,fog:[8*Math.ceil(width/grid),8*Math.ceil(height/grid)],
      reflection:3,mirror:[Math.ceil(width/1.55),Math.ceil(height/1.55)],
      rays:1,bounce:1,water:1,bloom:.111,aa:true})
    const ffmpeg=spawn('ffmpeg',['-loglevel','error','-y','-framerate',String(fps),'-f','image2pipe','-c:v','png',
      '-i','pipe:0','-an','-c:v','libx264rgb','-threads','5','-crf','0','-g',String(2*fps),'-preset','veryfast','-pix_fmt','rgb24',out+'.partial.mkv'],
      {stdio:['pipe','ignore','inherit']})
    const closed=once(ffmpeg,'close')
    try{
      for(let n=0;n<frames;n++){
        const base64=await page.evaluate(i=>window.picture(i),n)
        assert.deepEqual(errors,[])
        const buf=Buffer.from(base64,'base64')
        assert(buf.length>10000,'Empty image')
        hashes.add(sha(buf))
        assert.equal(hashes.size,n+1,'Duplicate exposure: '+scene+' '+n)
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
    writeFileSync(spec,JSON.stringify({recipe,settings,sha256:sha(readFileSync(out+'.mkv')),
      images:[...hashes]},null,2)+'\n')
    console.log(scene,'complete',Math.round((performance.now()-before)/1000)+'s')
  }
}finally{await browser.close()}
