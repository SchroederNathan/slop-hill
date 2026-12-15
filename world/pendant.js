import {mat,finishes,Y,add,scale} from './build.js'
import {turn,cap} from './form.js'

const shell={...mat('plate',0x3e5648,.746),layer:finishes.TIN}
const porcelain={...mat('grime',0xcdcaac,.94),layer:finishes.GLAZE}
const collar={...mat('plate',0xa57c45,.483),layer:finishes.BRASS}
const resin={...mat('plate',0x292624,.188),layer:finishes.BAKELITE}
const flax=mat('grime',0xb8b398,.515)
const cord=mat('grime',0x21201d,.09)

// An enamelled shade with a rolled rim around a frosted diffuser. The
// emissive surface and the photometric point share a centreline.
export function lamp(w,p,r=.233,lead=1.54,colour=[.257,.166,.069]){
  const top=add(p,Y,lead)
  w.tube(add(p,Y,.232),top,.0082,cord,7)
  const tint=colour&&colour.map(v=>Math.round(v/Math.max(...colour)*255))
  const shade=[[.07,.192],[.146,.177],[.214,.171],[.254,.15],
    [.288,.119],[.426,.091],[.872,.056],[.956,.041],[.99,.026],
    [1,.013],[1,0],[.988,-.004],[.96,-.005],[.941,.001],[.926,.012],[.906,.018]]
  const cover=shade.map(([x,y])=>[x*r,y]).reverse()
  w.detail(61,()=>{
    turn(w,p,Y,cover,(i,j)=>j<3?porcelain:j===4?collar:shell,22)
    w.tube(add(p,Y,.163),add(p,Y,.235),.043,resin,10,.042,true)
    const opal=colour?{...flax,layer:finishes.OPAL,t:tint}:flax
    const dish=turn(w,p,Y,[[.18*r,.003],[.57*r,.004],[.842*r,.012],[.924*r,.022]],opal,22)
    cap(w,add(p,Y,.003),dish[0].reverse(),opal,scale(Y,-1))
  },true)
  w.detail(18,()=>{
    turn(w,p,Y,[[.046,.19],[.047,.206],[.047,.215],[.038,.23],[.02,.246],[.014,.261]],collar,14)
    for(let j=0;j<3;j++){
      const a=add(p,Y,.24+j*.01)
      w.tube(a,add(a,Y,.004),.019,resin,11,.021,true)
    }
    turn(w,top,Y,[[.014,-.072],[.026,-.066],[.034,-.041],[.078,-.023],[.083,0]],shell,16)
  })
  if(colour)w.light(add(p,Y,-.109),colour,4.103)
}
