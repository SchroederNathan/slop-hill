import {random} from '../world/build.js'

// The convolver needs an impulse at the playback sample rate.
export function roomResponse(rate){
  const rng=random(1445)
  const channels=[new Float32Array(Math.floor(2.96*rate)),new Float32Array(Math.floor(2.96*rate))]
  for(const d of channels){
    let old=0
    for(let i=0;i<d.length;i++){
      const t=i/rate
      old=rng(-.36,.36)+.67*old
      d[i]=t>.037?old*Math.exp(-2.54*t):0
    }
  }
  return channels
}
