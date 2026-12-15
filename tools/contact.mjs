// Re-photograph the streets with the game's own lens. Run against npm run dev.
// The only authored inputs to the contact sheet are positions, angles and time.
import {chromium} from 'playwright'
import {contact,prints} from '../world/exposures.js'
import {fieldOfView} from '../app/projection.js'
import {mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'

const shots=prints.map(p=>[p.id,contact(p),fieldOfView(61,p.power),4.7,'sunbreak'])
shots.push(['gulls',[11.567,0,-74.62,-.17659,-.04835],16,1.13,'sunbreak'],
  ['steeple',[89.87,.014,71.91,-2.619,.336],60,9.47,'sunbreak'],
  ['bow',[-1.82,0,31.8,-.059,.186],57,5.3,'sunbreak'],
  ['plane',[106.347,.078,37.777,1.35149,.0821],53,4.7,'sunbreak'],
  // The final exposure was taken at the crest, from a few inches above the water.
  [42,[43.848937,4.462,85.157526,.508109,-.371],24,190,'moonlight'])
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  const page=await browser.newPage({viewport:{width:1600,height:900}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1900))})
  await page.goto('http://127.0.0.1:5173/')
  await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready,{},{timeout:75000})
  await page.addStyleTag({content:'*{transition:none!important}'})
  mkdirSync('.work/proofs',{recursive:true})
  for(const shot of shots){
    await page.evaluate(([key,p,fov,time,weather])=>{
      lab.freeze(true)
      const v=lab.view
      v.camera.fov=fov
      v.camera.updateProjectionMatrix()
      v.highWater=key===42
      v.options.weather=weather
      lab.shot(...p,time)
    },shot)
    if(shot[0]===42)await page.waitForFunction(()=>lab.view.scene.getObjectByName('Paper boats').material.uniforms.hasInk.value)
    await page.evaluate(()=>{
      const {temporal}=lab.view
      temporal.stable=temporal.index=0
      for(let i=0;i<12;i++)lab.draw()
    })
    if(errors.length)throw Error(errors[0])
    await page.screenshot({path:'.work/proofs/'+shot[0]+'.png',timeout:30000})
    console.log('Exposed',shot[0])
  }
}finally{await browser.close()}
execFileSync('.work/py/bin/python',['tools/proof.py'],{stdio:'inherit'})
