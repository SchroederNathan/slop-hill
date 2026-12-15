// Check the shipped viewer through ordinary media and navigation APIs.
// BASE can point at the production Pages origin or the development server.
import {chromium,webkit,firefox} from 'playwright'
import {strict as assert} from 'node:assert'
import {mkdirSync,readFileSync,statSync} from 'node:fs'
import {nativePath} from './film-pages.mjs'

const driver=process.argv[2]||'chromium',engine={chromium,webkit,firefox}[driver]
const options=driver==='chromium'?{channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']}:{}
if(driver==='firefox'&&process.platform==='darwin'){
  const home=process.cwd()+'/.work/fx-home'
  mkdirSync(home+'/Library/Application Support/Firefox/Profiles',{recursive:true})
  options.env={...process.env,HOME:home,CFFIXED_USER_HOME:home}
}
const origin=process.env.BASE||'http://127.0.0.1:5174/'
const viewer=new URL('/trailer/',origin).href
const native=process.env.NATIVE==='1'
const route=native?nativePath:'/trailer.mp4'
const movie=new URL(route,origin).href
const file=native?'exports/SLOP-HILL.mp4':'public/trailer.mp4'
const filename=native?'SLOP-HILL-4K.mp4':'SLOP-HILL.mp4'
const requested=paths=>paths.some(p=>p.endsWith('.mp4')||p.startsWith('/trailer/4k-'))
const dir=native?'.work/watch-4k/':'.work/watch/'
mkdirSync(dir,{recursive:true})
const browser=await engine.launch(options)
try{
  const page=await browser.newPage({viewport:{width:1440,height:810},acceptDownloads:true})
  const requests=[],errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>requests.push(new URL(r.url()).pathname))
  page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
  page.setDefaultTimeout(30000)
  await page.goto(viewer)
  await page.waitForSelector('#cover')
  await page.evaluate(()=>document.fonts.ready)
  assert.match(await page.title(),/^SLOP HILL/)
  assert.equal(await page.getAttribute('h1 img','alt'),'SLOP HILL')
  const formats=await page.isVisible('#formats')
  if(native)assert(formats,'Missing 4K master')
  if(formats){
    const hd=page.getByRole('button',{name:'HD',exact:true})
    const four=page.getByRole('button',{name:'4K',exact:true})
    assert.equal(Number(await page.getAttribute('#formats','data-native-bytes')),statSync('exports/SLOP-HILL.mp4').size)
    assert.equal(await hd.getAttribute('aria-pressed'),'true')
    await four.click()
    assert.equal(await four.getAttribute('aria-pressed'),'true')
    assert.equal(await page.getAttribute('#download','href'),nativePath)
    assert.equal(await page.getAttribute('video','src'),nativePath)
    assert.equal(new URL(page.url()).searchParams.get('quality'),'4k')
    if(native)await page.reload()
    else await hd.click()
    await page.waitForSelector('#formats')
    assert.equal(await page.getAttribute('#download','href'),route)
    assert.equal(await page.getAttribute('video','src'),route)
    assert.equal(await (native?four:hd).getAttribute('aria-pressed'),'true')
  }
  const expectClean=()=>{
    const game=requests.filter(p=>/\.(glb|wasm|bin|mp3)$/.test(p))
    assert.deepEqual(game,[],'Viewer fetched game data')
    assert.deepEqual(errors,[])
  }
  for(const [width,height] of [[390,844],[320,568],[568,320],[844,390],[768,1024],[1024,768],[1198,672],[1440,810]]){
    await page.setViewportSize({width,height})
    const bad=await page.evaluate(()=>{
      const blocked=[]
      for(const el of document.querySelectorAll('h1, #start, #download, #game, #formats:not([hidden]) button')){
        const r=el.getBoundingClientRect()
        if(r.left<0||r.top<0||r.right>innerWidth||r.bottom>innerHeight||
           !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))blocked.push(el.id||el.tagName)
        if(innerWidth<innerHeight&&el.matches('h1,#start')&&Math.abs(r.x+r.width/2-innerWidth/2)>2)blocked.push('off centre')
      }
      return blocked
    })
    assert.deepEqual(bad,[],width+' × '+height)
    await page.screenshot({path:dir+driver+'-'+width+'.png'})
  }
  expectClean()
  assert(!requested(requests),'Fetched movie before pressing play')
  const start=async()=>{
    await page.click('#start')
    await page.waitForFunction(()=>document.querySelector('video').currentTime>.12,null,{timeout:native?120000:30000})
    await page.waitForSelector('#cover',{state:'hidden'})
  }
  await start()
  const info=await page.evaluate(()=>{
    const v=document.querySelector('video')
    v.textTracks[0].mode='showing'
    return {length:v.duration,w:v.videoWidth,h:v.videoHeight,n:[...v.textTracks].filter(t=>t.kind==='captions').length,controls:v.controls,
      muted:v.muted,language:v.textTracks[0].language,src:v.currentSrc}
  })
  console.log(driver,info)
  if(native){
    assert(info.src.startsWith('blob:'+new URL(origin).origin+'/'))
    assert.equal(requests.filter(p=>p===nativePath).length,1)
    // A 4K replay and download must work even if the connection drops.
    await page.route(movie,route=>route.abort())
  }
  assert.deepEqual(info,{length:30,w:native?3840:1920,h:native?1728:864,n:1,
    controls:true,muted:false,language:'en',src:native?info.src:movie})
  await page.waitForFunction(()=>document.querySelector('video').textTracks[0].cues?.length===16)
  const cues=await page.evaluate(()=>Array.from(document.querySelector('video').textTracks[0].cues,
    c=>[c.startTime,c.endTime,c.text]))
  for(const [start,end,line] of cues){
    assert.match(line,/^\[[^\[\]]+\]$/)
    assert(start<end&&end<=30)
  }
  const seek=async (t,expected=1)=>{
    await page.evaluate(t=>{
      const v=document.querySelector('video')
      v.pause()
      v.currentTime=t
    },t)
    await page.waitForFunction(({t,expected})=>{
      const v=document.querySelector('video')
      return !v.seeking&&Math.abs(v.currentTime-t)<.1&&v.readyState>=2&&v.textTracks[0].activeCues.length===expected
    },{t,expected})
    return page.evaluate(()=>document.querySelector('video').textTracks[0].activeCues[0]?.text)
  }
  assert.match(await seek(4.76),/knocks to the right/)
  assert.match(await seek(7.71),/knocks to the left/)
  await seek(10.51,0)
  assert.match(await seek(11.67),/foghorn/)
  assert.match(await seek(18.22),/church bell/)
  assert.match(await seek(20.32),/groans/)
  assert.match(await seek(21.37),/gravel/)
  assert.match(await seek(22.69),/metal scrapes/)
  await seek(23.38,0)
  assert.match(await seek(26.42),/screech/)
  await seek(26.74,0)
  assert.match(await seek(24.84),/sharp breath/)
  await page.screenshot({path:dir+driver+'-line.png'})
  await page.keyboard.press('Escape')
  await page.waitForSelector('#cover')
  await start()
  assert.match(await seek(2.64),/telephone/)
  await page.click('#close')
  await start()
  assert.match(await seek(28.98),/surf/)
  await page.evaluate(()=>document.querySelector('video').play())
  await page.waitForSelector('#start:has-text("Replay trailer")')
  await start()
  assert(await page.evaluate(()=>document.querySelector('video').currentTime<3))
  await page.keyboard.press('Escape')
  assert.equal(await page.getAttribute('#download','href'),native?info.src:route)
  assert.equal(await page.getAttribute('#download','download'),filename)
  const [download]=await Promise.all([page.waitForEvent('download',{timeout:90000}),page.click('#download')])
  assert.equal(download.suggestedFilename(),filename)
  assert(readFileSync(await download.path()).equals(readFileSync(file)),
    'The download differs from the selected encode')
  await download.delete()
  if(native)assert.equal(requests.filter(p=>p===nativePath).length,1)
  expectClean()
  if(driver==='chromium'){
    const stamp=requests.length
    await page.click('#game')
    await page.waitForSelector('#enter',{timeout:90000})
    assert(!requested(requests.slice(stamp)),'Game preloaded the movie')
    await page.screenshot({path:dir+'menu.png'})
    await page.locator('#trailer-link').focus()
    await page.keyboard.press('Enter')
    await page.waitForURL(viewer)
    await page.waitForSelector('#start')
    assert.deepEqual(errors,[])
  }
  console.log(driver,'On-demand load, captions, seeks, exit, replay, download and navigation passed')
}finally{await browser.close()}
