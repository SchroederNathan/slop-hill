// Exercise the offscreen passes too. A program compiled on the wrong
// geometry layout can still need linking during the first visible draw.
import {launchRenderer,driver} from './render-driver.mjs'
import assert from 'node:assert/strict'
import {approach} from '../world/bearings.js'

const browser=await launchRenderer()
try{
  const page=await browser.newPage({viewport:{width:1216,height:684}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))})
  if(process.env.BUNDLE)await page.route('**/app/main.js*',route=>route.fulfill({
    path:process.env.BUNDLE,contentType:'text/javascript',
  }))
  await page.addInitScript(()=>localStorage.setItem('the-bell-below/settings',
    JSON.stringify({quality:'native',targetFps:'off'})))
  await page.goto('http://127.0.0.1:5174/')
  await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready,null,{timeout:90000})
  const results=await page.evaluate(approach=>{
    const {journey:j,view:v}=lab,gl=v.r.getContext()
    const link=gl.linkProgram.bind(gl)
    const storage=gl.texStorage2D.bind(gl)
    const links=[],allocations=[]
    let event='entry'
    gl.linkProgram=program=>{links.push(event);link(program)}
    const checkStorage=(target,levels,format,width,height)=>{
      if(width*height>=512*512)allocations.push([event,width,height])
      storage(target,levels,format,width,height)
    }
    gl.texStorage2D=checkStorage
    if(j.started||j.audio.ctx||v.options.rain!=null||v.cast.members.size)throw Error('Stale entrance')
    lab.freeze(true)
    v.options.rain=1
    j.survival.animate(0)
    lab.draw()
    if(v.eaves.needs(v.camera.position))throw Error('Missed wet entrance')
    event='windscreen'
    lab.shot(3.925,-.116,24.728,-.61512,-.63955,4.33)
    if(!v.u.gatherRain.value)throw Error('Missed wet glass')
    gl.texStorage2D=storage
    v.cast.clear()
    v.options.rain=null
    const street=[-1.82,0,31.8,-.059,-.117],coast=[-134.4,2.59,-163.657,-.1,-.36]
    const draw=(name,pose,t,flags=0)=>{
      event=name
      lab.shot(...pose,t,flags)
      if(gl.getError())throw Error('WebGL error during '+event)
    }
    draw('street',street,11)
    if(v.preload||v.inFlight||v.bodyMap||v.finder)throw Error('Lingering startup state')
    j.photos.open()
    draw('meter',street,12)
    v.finder.stock=1
    v.finder.wide=true
    draw('preview',street,13)
    j.photos.close()
    v.flightAt=4.1
    draw('aircraft',street,14)
    if(!v.inFlight)throw Error('Missed aircraft')
    v.flightAt=-Infinity
    draw('coast',coast,15)
    v.passageAt=6
    draw('spray',coast,16,2**44+31)
    if(!v.bodyMap||!v.scene.getObjectByName('Fluke runoff').visible)throw Error('Missed pod')
    v.highWater=true
    draw('flood',[-1.82,8,31.8,-.059,-.27],17)
    const boats=v.scene.getObjectByName('Paper boats')
    if(!boats.visible||v.u.immersed.value)throw Error('Missing flotilla')
    draw('submerged',street,18)
    const silt=v.scene.getObjectByName('Suspended silt')
    if(!silt.visible||!v.u.immersed.value)throw Error('Missed dive')
    v.highWater=false
    draw('street again',street,19)
    if(silt.visible||boats.visible||v.u.immersed.value)throw Error('Stale water')
    // The claim checks, clinic roll and switchboard used to generate
    // their textures and link three new programs on first approach.
    gl.texStorage2D=checkStorage
    const plates=()=>{
      let count=0
      v.scene.traverseVisible(mesh=>{
        const plate=mesh.material?.uniforms?.plate
        if(!plate?.value?.isCanvasTexture)return
        if(plate.value.image)throw Error('Retained paper backing store')
        count++
      })
      return count
    }
    if(plates())throw Error('Premature paper visibility')
    for(const [id,expected] of [[27,1],[1,4],[15,12]]){
      const [x,y,z]=approach[id]
      const [,a,b,c]=lab.world.signals.find(signal=>signal[0]===id)
      draw('desk '+id,[x,y,z,Math.atan2(x-a,z-c),Math.atan2(b-y-1.62,Math.hypot(x-a,z-c))],20+id)
      if(plates()<expected)throw Error('Missing paper at '+id)
    }
    return {programs:v.r.info.programs.length,links,allocations}
  },approach)
  console.log(driver,results)
  assert.deepEqual(errors,[])
  assert.deepEqual(results.links,[])
  assert.deepEqual(results.allocations,[])
}finally{await browser.close()}
