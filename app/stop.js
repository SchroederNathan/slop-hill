import {clamp} from '../world/build.js'

const curve=x=>clamp(x)**2*(3-2*clamp(x))
// The cable stretches to the stop, then oscillates around its rest height.
// Release the circuit after a moment. The bulbs cool more slowly.
export function request(age){
  if(age>=27||age<=0)return {pull:0,power:0}
  const t=age-.23
  const pull=t<0?curve(age/.159):Math.exp(-t*7.93)*Math.cos(t*15.26)
  const on=curve((age-.145)/.233),off=curve((age-23.883)/1.791)
  return {pull,power:on*(1.-off)}
}

export function ring(audio){
  audio.fx('switch',.265,1.408,-.63,.041)
  audio.fx('metal5',.206,1.047,.234,.138)
  // One firm strike. The second attack is the hammer bouncing.
  for(const [at,n] of [[.148,1],[.231,.218]]){
    for(const [hz,amplitude,length] of [
      [802.71,.117,3.55],[808.01,.059,2.721],[1627.4,.067,2.43],
      [2444.5,.086,1.41],[3927.08,.037,1.27],[4826.58,.033,.435],
    ])audio.ping(hz,n*amplitude,length,at,.999)
  }
  audio.fx('switch',.211,.728,0,.293)
}
