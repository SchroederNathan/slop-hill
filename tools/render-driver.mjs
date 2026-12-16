// Launch the same WebGL 2 checks across Playwright's three graphics stacks.
import {mkdirSync} from 'node:fs'
import {chromium,webkit,firefox} from 'playwright'

export const driver=process.env.DRIVER||'chromium'

// Keep decoding, mixing, analyser data and the audio clock live. Only silence
// the connection to the speakers. Offline renders and game settings stay intact.
function silentOutput(){
  const sinks=new WeakMap()
  const connect=AudioNode.prototype.connect
  AudioNode.prototype.connect=function(to,...ports){
    const ctx=this.context
    if(!(ctx instanceof AudioContext)||to!==ctx.destination)return connect.call(this,to,...ports)
    let sink=sinks.get(ctx)
    if(!sink){
      sink=ctx.createGain()
      sink.gain.value=0
      connect.call(sink,to)
      sinks.set(ctx,sink)
    }
    connect.call(this,sink,...ports)
    return to
  }
  // The trailer uses native video controls. Keep the authored mute state
  // observable to playback checks while setting just the test player's volume.
  const quiet=e=>{if(e.target instanceof HTMLMediaElement)e.target.volume=0}
  document.addEventListener('loadstart',quiet,true)
  document.addEventListener('play',quiet,true)
}

export async function launchRenderer(name=driver,chromiumArgs=[]){
  const opts=name==='chromium'?{channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist',...chromiumArgs,'--mute-audio']}:{}
  if(name==='firefox')opts.firefoxUserPrefs={'media.volume_scale':'0.0'}
  if(name==='firefox'&&process.platform==='darwin'){
    const home=process.cwd()+'/.work/fx-home'
    mkdirSync(home+'/Library/Application Support/Firefox/Profiles',{recursive:true})
    opts.env={...process.env,HOME:home,CFFIXED_USER_HOME:home}
  }
  const browser=await ({chromium,webkit,firefox})[name].launch(opts)
  return {
    version:()=>browser.version(),
    close:()=>browser.close(),
    async newPage(options){
      const page=await browser.newPage(options)
      await page.addInitScript(silentOutput)
      return page
    },
  }
}
