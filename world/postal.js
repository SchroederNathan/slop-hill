import {PI,Y,Z,M,add,plus,rot,mat,District,finishes} from './build.js'
import {Frame} from './frame.js'
import {cream,dirty,frame,red,rubber,green} from './objects.js'
import {floor,airPoint,sections} from './flight.js'
import {loft,rim,trim,cap} from './form.js'
import {lettering} from './lettering.js'
import {lens} from './receivers.js'

export const houses=[
  {id:32,name:'18 Heron Row',p:[125.169,0,76.883],yaw:.026,x:-1.728},
  {id:33,name:'7 Orchard Lane',p:[-54.128,0,74.282],yaw:-.059,x:-1.733},
  {id:34,name:'61 Cable Row',p:[-48.714,0,-10.266],yaw:.098,x:1.617},
]
export const round=houses.reduce((bits,{id})=>bits+2**id,0)
export const stoop=.641
export const postPoint=({p,yaw,x},y,z)=>plus(p,rot([x,y,z],yaw))
export const postSlot=home=>postPoint(home,stoop+1.043,.384)
export const stepsTo=home=>postPoint(home,stoop,1.477)
export const satchel=[.237,floor+.639,-1.738]
export const bagSpot=airPoint([.237,floor+1.024,-1.578])
const canvas={...mat('grime',0x9b281b,.488),layer:53}
const leather=mat('plate',0x633921,.382)
export const brass={...mat('grime',0xbb904e,.457),layer:finishes.BRASS}
const sides=[-1,1]

export function locker(w){
  const row=new Frame(w,[0,floor,-1.836])
  row.box([0,.293,0],[1.979,.588,.528],green,true)
  row.box([0,.613,.018],[2.067,.053,.656],M.wood)
  for(let i=-1;i<=1;i++){
    row.box([i*.636,.297,.277],[.591,.508,.057],frame)
    row.box([i*.636,.319,.313],[.294,.126,.039],leather)
    row.sign('ticket'+(i+2),[i*.636,.319,.339],.223,.094)
    row.box([i*.636,.419,.366],[.193,.038,.076],rubber)
  }
  for(let s of sides){
    const at=new Frame(row,[s*.813,1.22,-.033])
    for(let k=0;k<6;k++){
      const h=-.466+.186*k
      at.box([0,h,0],[.364,.023,.39],green)
      if((k+s)%3===0)continue
      at.box([0,h+.063,-.031],[.261,.096,.278],dirty,false,.039*k*s)
      at.box([0,h+.113,-.033],[.024,.01,.267],red)
    }
    for(let a of sides)at.box([a*.176,0,.006],[.033,1.188,.392],green)
  }
  const pouch=new Frame(w,satchel)
  const bag=sections(11,t=>rim(.658-.041*t,.402-.048*t,.071,5).map(([x,z],j)=>{
    const d=.012*Math.sin(j*3.82+t*9.77)+.005*Math.sin(j*4.31+t*20)
    return [x+d,t*(.412+.032*Math.cos(x*11)),z+d]
  }))
  loft(pouch,bag,canvas,{closed:true,span:.428})
  trim(pouch,bag.at(-1),.012,leather,6,true,Y)
  cap(pouch,[0,.322,0],bag.at(-1).map(p=>add(p,Y,-.106)),rubber,[0,-1,0])
  const strap=sections(16,t=>[-.288+t*.576,.429+.312*Math.sin(PI*t),-.118-.031*Math.sin(PI*t)])
  trim(pouch,strap,.023,leather,7)
  for(const s of sides){
    const x=.211*s
    pouch.box([x,.196,.201],[.052,.377,.038],leather)
    pouch.box([x,.277,.23],[.084,.067,.013],brass)
    pouch.box([x,.274,.242],[.043,.042,.009],rubber)
    for(let k=0;k<5;k++)pouch.box([x,.058+.034*k,.222],[.009,.009,.006],brass)
  }
  pouch.box([0,.207,.219],[.333,.177,.014],leather)
  pouch.sign('express',[0,.207,.229],.3,.142,0,'paper',0,-.047)
  // The flap has been unfastened. Leave the bag itself as a landmark.
  pouch.signal(31,[0,.407,.16])
  row.box([-.341,.784,.019],[.328,.28,.363],green,false,-.048)
  row.sign('airMail',[-.317,.788,.207],.303,.093)
  row.box([-.343,.957,.051],[.275,.051,.287],cream,false,.157)
  row.sign('manifest',[-.343,.987,.047],.184,.239,.14,'paper',-PI/2)
  row.box([-.038,1.683,-.213],[1.459,.441,.062],blue)
  row.sign('airMail',[-.038,1.683,-.179],1.417,.393)
  row.box([0,1.984,-.069],[.574,.076,.193],rubber)
  row.box([0,1.944,-.031],[.486,.021,.083],lens())
  row.light([0,1.868,.087],[.309,.164,.054],2.451)
}

const blue=mat('plate',0x394b4a)
export function slot(f){
  const w=.397,h=.098
  f.box([0,0,-.096],[.507,.218,.143],leather)
  f.box([0,0,-.018],[w,h,.019],rubber)
  for(const s of sides){
    f.box([0,s*.073,.012],[.48,.047,.047],brass)
    f.box([s*.218,0,.013],[.046,h,.047],brass)
    for(const x of [-.218,.218]){
      const q=[x,.072*s,.042]
      f.tube(add(q,Z,-.01),q,.01,rubber,7,.009,true)
      f.box(add(q,Z,.002),[.012,.002,.002],brass)
    }
  }
  f.sign('keyhole',[0,.074,.038],.128,.038)
}
export function flap(){
  const w=new District()
  w.box([0,-.043,0],[.382,.081,.018],brass)
  w.box([0,-.069,.013],[.337,.012,.013],leather)
  w.tube([-.198,0,0],[.198,0,0],.012,brass,9)
  return w.finish()
}
export function envelope(i){
  const w=new District()
  w.box([0,0,0],[.247,.009,.139],cream)
  w.sign('letter'+i,[0,.0054,0],.246,.138,0,'paper',-PI/2)
  w.sign('letter'+i,[0,-.0054,0],.246,.138,0,'paper',PI/2)
  lettering(w)
  return w.finish()
}

