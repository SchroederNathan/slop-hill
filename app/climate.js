import {clamp} from '../world/build.js'

export const forecasts=['passing','sunbreak','squall','moonlight','nightRain']
const ease=x=>x*x*(3-2*x)
const smooth=(a,b,x)=>ease(clamp((x-a)/(b-a)))
// The leading edge of a maritime squall arrives before the precipitation.
// Let one patch break apart in the sun as the next comes over the headland.
export function forecast(t,setting){
  const gust=.5+.31*Math.sin(t*.479)+.19*Math.cos(t*.773)
  if(setting==='sunbreak')return {cloud:0,rain:0,night:0}
  if(setting==='moonlight')return {cloud:0,rain:0,night:1}
  if(setting==='squall'||setting==='nightRain')return {cloud:.942+.058*gust,rain:.798+.202*gust,night:+(setting==='nightRain')}
  const wave=Math.cos((t-39)*.0597+.409*Math.sin(.029*(t-39)))
  const edge=.55*Math.cos((t-34)*.061)+.45*wave
  const cloud=.037+.956*smooth(-.916,.954,edge)
  const rain=smooth(-.38,.924,wave)*(.692+.308*gust)
  return {cloud,rain,night:0}
}

export function lightWeather(view,initial){
  const {u}=view
  const noon=u.sunTint.value.clone().fromArray(initial,24)
  u.cloud={value:0}
  u.night={value:0}
  return t=>{
    const o=view.options
    const {cloud,rain,night}=forecast(t,view.exposureWeather??o.weather)
    const wet=o.rain??rain
    u.rain.value=wet
    u.night.value=night
    u.cloud.value=cloud
    const sun=1-.934*smooth(.017,.951,cloud)
    const gain=u.directGain.value
    if(night){
      gain.set(.081,.157,.266).multiplyScalar(.38+.62*sun)
      u.skyGain.value.set(.125,.187,.248).multiplyScalar(1-.17*cloud)
    }else{
      gain.set(sun,.94*sun+.06,.859*sun+.141)
      u.skyGain.value.set(1-.521*cloud,1-.423*cloud,1-.319*cloud)
    }
    u.sunTint.value.copy(noon).multiply(gain)
    u.mist.value=o.mist*(1+.323*cloud+wet*.962+night*.186)
    return wet
  }
}
