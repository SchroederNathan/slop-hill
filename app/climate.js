import {clamp} from '../world/build.js'

// 100% retains the local climate and its time-varying density.
export const mistAt=percent=>percent/100
export const forecasts=['tide','still','nightRain']
const ease=x=>x*x*(3-2*x)
const smooth=(a,b,x)=>ease(clamp((x-a)/(b-a)))
export function forecast(t,setting){
  const gust=.5+.31*Math.sin(t*.479)+.19*Math.cos(t*.773)
  if(setting==='still')return {cloud:.86,rain:0,night:1,density:.691}
  if(setting==='nightRain')return {cloud:.963+.037*gust,rain:.798+.202*gust,night:1,density:.86}
  // Wind and thin rain advance ahead of the thickest bank. Low cloud
  // occasionally opens enough to silhouette the crane and the bell tower.
  const wave=Math.cos((t-51)*.046+.392*Math.sin(.023*(t-51)))
  const edge=.55*Math.cos((t-45)*.05)+.45*wave
  const cloud=.77+.23*smooth(-.916,.954,edge)
  const rain=smooth(-.32,.891,wave)*(.634+.366*gust)
  const density=.721+.199*smooth(-.51,.95,edge)+.079*Math.sin(t*.137)+.024*Math.sin(t*.247)
  return {cloud,rain,night:1,density}
}

export function lightWeather(view,initial){
  const {u}=view
  const noon=u.sunTint.value.clone().fromArray(initial,24)
  const low=noon.clone().set(.296,.078,.037)
  const umber=noon.clone().set(.093,.076,.079)
  const copper=noon.clone().set(.031,.024,.022)
  u.cloud={value:0}
  u.night={value:1}
  return t=>{
    const o=view.options
    const {cloud,rain,density}=forecast(t,o.weather)
    const wet=o.rain??rain
    const surge=clamp(view.surge||0)
    u.rain.value=wet
    u.cloud.value=cloud
    const gain=u.directGain.value,moon=1-.649*wet-.421*smooth(.87,1,cloud)
    gain.set(.118,.143,.178).multiplyScalar(Math.max(.235,moon)).lerp(low,surge)
    u.skyGain.value.set(.141,.178,.183).multiplyScalar(1-.297*wet).lerp(umber,surge)
    u.sunTint.value.copy(noon).multiply(gain)
    u.saltLight.value.set(.04,.0485,.05).multiplyScalar(1-.48*wet).lerp(copper,surge)
    u.mist.value=o.mist*(density+.293*surge)
    return wet
  }
}
