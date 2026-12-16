// Exercise the offscreen passes too. A program compiled on the wrong
// geometry layout can still need linking during the first visible draw.
import {launchRenderer,driver} from './render-driver.mjs'
import assert from 'node:assert/strict'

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
  const results=await page.evaluate(async()=>{
    const {journey:j,view:v}=lab,gl=v.r.getContext()
    const link=gl.linkProgram.bind(gl)
    const links=[]
    let event='entry'
    gl.linkProgram=program=>{links.push(event);link(program)}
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
    return {programs:v.r.info.programs.length,links}
  })
  console.log(driver,results)
  assert.deepEqual(errors,[])
  assert.deepEqual(results.links,[])
}finally{await browser.close()}
