import {clamp,random,TAU} from '../world/build.js'

const rate=32000
// Strikes alternate between the two cups on the telephone. Their upper
// partials decay independently. The spacing is set by the exchange current.
function strike(a,offset,level,partials){
  const start=Math.floor(offset*rate)
  for(const [hz,lifetime,strength] of partials){
    for(let i=start;i<a.length;i++){
      const t=(i-start)/rate
      a[i]+=level*strength*Math.min(t*1100,1)*Math.exp(-t/lifetime)*Math.sin(TAU*hz*t)
    }
  }
}
export function paper(){
  const r=random(1487),a=new Float32Array(rate*.526)
  let slow=0,last=0
  for(let i=0;i<a.length;i++){
    const t=i/rate
    const n=r(-1,1)
    slow+=.26*(n-slow)
    const h=slow-last
    last=slow
    const level=.61*Math.exp(-(((t-.113)*16)**2))+.94*Math.exp(-(((t-.352)*11.6)**2))
    a[i]+=level*(slow*.41+h*.84)*(1.+.29*Math.cos(109*t)+.16*Math.cos(712*t))
    if(r()<.0017)strike(a,t,.24*level,[[r(1374,5697),r(.0011,.003),.78]])
  }
  return a
}
export function knocks(){
  const a=new Float32Array(rate)
  for(const [time,level] of [[0,.917],[.194,.785],[.395,.654]]){
    strike(a,time,level,[[89.3,.077,.31],[161,.046,.185],[517,.021,.133],[873,.016,.09],[1346,.006,.103]])
  }
  return a
}
export function tap(){
  const a=new Float32Array(rate*.531)
  strike(a,0,1.,[[177,.056,.286],[329,.082,.197],[754,.047,.117],[1682,.028,.104],[3297,.013,.081]])
  strike(a,.011,.54,[[239,.037,.212],[653,.029,.148],[1879,.036,.122]])
  return a
}
export function jangle(){
  const a=new Float32Array(rate*.834)
  const left=[[947,.079,.28],[1461,.056,.264],[2703,.039,.112],[3319,.041,.101],[4937,.015,.061]]
  const right=[[1192,.073,.261],[1684,.067,.228],[2397,.061,.104],[3767,.037,.09],[5174,.013,.052]]
  for(let i=0;i<15;i++)strike(a,i*.0272,.75+.133*Math.sin(.95*i),i%2?left:right)
  return a
}
export function mailSamples(){
  return {paper:paper(),knocks:knocks(),tap:tap(),jangle:jangle()}
}
export function effects(ctx,samples=mailSamples()){
  const sounds={}
  for(const [name,a] of Object.entries(samples)){
    const b=ctx.createBuffer(1,a.length,rate)
    b.getChannelData(0).set(a)
    sounds[name]=b
  }
  return sounds
}
export function ringPower(d){
  return clamp(1-d/48)**1.53/(1+.052*d)
}
