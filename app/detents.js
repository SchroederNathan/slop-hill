import {random,TAU} from '../world/build.js'

// A spring releases, then lands against a fibre washer. Record a few
// variants at the context's own sample rate so a sweep isn't a pure buzz.
export function impulse(rate,seed){
  const r=random(seed*177+695)
  const modes=[[r(499,547),.56,179],[r(1613,1877),.32,329],[r(2631,3357),.271,422]]
  const signal=new Float32Array(Math.round(.049*rate))
  const gap=r(.0061,.0083)
  for(let i=0;i<signal.length;i++){
    const t=i/rate
    const excite=s=>{
      if(s<=0)return 0
      let q=r(-.51,.51)*Math.exp(-933*s)
      for(const [hz,g,decay] of modes)q+=g*Math.sin(TAU*hz*s)*Math.exp(-decay*s)
      return q
    }
    signal[i]=.62*(excite(t)-.461*excite(t-gap))
  }
  return signal
}

export function detents(ctx,target){
  const samples=Array.from({length:5},(_,i)=>{
    const data=impulse(ctx.sampleRate,i)
    const sample=ctx.createBuffer(1,data.length,ctx.sampleRate)
    sample.copyToChannel(data,0)
    return sample
  })
  const rubber=ctx.createGain()
  rubber.gain.value=.083
  rubber.connect(target)
  let prev=0,last=-1
  return freq=>{
    if(prev&&freq&&freq!==prev&&ctx.currentTime-last>.041){
      const click=ctx.createBufferSource()
      click.buffer=samples[freq%samples.length]
      click.playbackRate.value=freq>prev?.94:1.11
      click.connect(rubber)
      click.start()
      last=ctx.currentTime
    }
    prev=freq
  }
}
