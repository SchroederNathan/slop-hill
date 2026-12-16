// Hold the device open while the player pauses and changes volume.
// Repeat with a rejected output switch, and with no routing API.
import assert from 'node:assert/strict'
import {driver,launchRenderer} from './render-driver.mjs'

const browser=await launchRenderer()
try{
  const page=await browser.newPage({viewport:{width:1030,height:580}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto('http://127.0.0.1:5174/')
  await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready,null,{timeout:90000})
  const results=await page.evaluate(async()=>{
    lab.freeze(true)
    const {QuayAudio}=await import('/app/audio.js')
    const Actual=window.AudioContext
    const modes=Actual.prototype.setSinkId?['delay','reject','legacy']:['legacy']
    const out=[]
    for(const mode of modes){
      const created=[]
      let release
      const gate=new Promise(resolve=>{release=resolve})
      class Output extends Actual {
        constructor(opts){
          super(opts)
          created.push(this)
        }
        async setSinkId(id){
          if(id!=='')throw Error('Only the default output is allowed')
          await gate
          if(mode==='reject')throw Error('Output switch unavailable')
          await super.setSinkId(id)
        }
      }
      if(mode==='legacy')Output.prototype.setSinkId=undefined
      window.AudioContext=Output
      const audio=new QuayAudio(lab.world)
      audio.start(.01)
      const pending=audio.ready
      audio.start(.01)
      audio.pause(true)
      audio.set(.025)
      const switched=created[0]?.sinkId?.type==='none'
      if(switched&&(!audio.opening||audio.ready!==pending||created.length!==1))
        throw Error('Racing device opens')
      release()
      await audio.ready
      const ctx=audio.ctx
      if(!ctx||!audio.buffers.call9||!audio.available||audio.level!==.025||
          ctx.sinkId?.type==='none'||ctx.state!=='suspended')throw Error('Failed to pause '+mode)
      if(created.length!==(switched&&mode==='reject'?2:1))throw Error('Unexpected device count')
      if(created.length===2&&created[0].state!=='closed')throw Error('Leaked silent clock')
      audio.pause(false)
      await ctx.resume()
      audio.speak(9)
      if(ctx.state!=='running'||!audio.voice)throw Error('Failed to resume '+mode)
      out.push({mode,switched,contexts:created.length})
      await ctx.close()
    }
    window.AudioContext=Actual
    return out
  })
  console.log(driver,results)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
