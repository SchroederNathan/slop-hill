// Exercise test output routing without playing any sound through the device.
import assert from 'node:assert/strict'
import {driver,launchRenderer} from './render-driver.mjs'

const browser=await launchRenderer()
try{
  const page=await browser.newPage()
  await page.goto('data:text/html,<video></video>')
  const result=await page.evaluate(async()=>{
    const video=document.querySelector('video')
    video.dispatchEvent(new Event('loadstart'))
    const initial=video.volume
    video.volume=.75
    video.dispatchEvent(new Event('play'))
    const ctx=new AudioContext(),bus=ctx.createDynamicsCompressor(),outputs=[]
    const gain=ctx.createGain.bind(ctx)
    ctx.createGain=()=>{
      const sink=gain()
      outputs.push(sink)
      return sink
    }
    const returned=bus.connect(ctx.destination)
    bus.disconnect()
    bus.connect(ctx.destination)
    const offline=new OfflineAudioContext(1,128,44100),source=offline.createConstantSource()
    source.connect(offline.destination)
    source.start()
    const sample=(await offline.startRendering()).getChannelData(0)[64]
    await ctx.close()
    return {initial,volume:video.volume,muted:video.muted,connected:returned===ctx.destination,
      gains:outputs.map(node=>node.gain.value),sample}
  })
  assert.deepEqual(result,{initial:0,volume:0,muted:false,connected:true,gains:[0],sample:1})
  console.log(driver,'silent media and live output, offline samples preserved')
}finally{await browser.close()}
