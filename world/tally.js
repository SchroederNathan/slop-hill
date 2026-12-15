// The night auctioneer's board shows which skiffs have made the crossing.
// One drum pays out to a pulley above the last float. Raising it changes the
// silhouette from both sides of the market and from the park above the row.
import {District,X,Z,mat,steel,tar,add,PI,TAU,finishes} from './build.js'
import {Frame} from './frame.js'
import {cream,red,rubber,green,lamp} from './objects.js'
import {float,blaze,pacific,vermilion,twine} from './rope.js'

const body=mat('plate',0x447668,.71)
const gilded={...mat('plate',0xcb9c53,.217),layer:finishes.BRASS}
const drive=mat('iron',0x5d6753,.62)
const blue=mat('grime',0x1473a9,.46)
const faded=mat('grime',0xd08337,.429)
export const origin=[-130,0,65.152]
export const crankPos=[4.153,1.349,-.364]
export const diameter=.246,turns=2,lift=PI*diameter*turns
export const rail=4.153, low=2.063, lineZ=-.248
export const hooks=[-3.086,-2.131,-1.131,-.115,.885,1.874,2.878]

function wheel(w,x,y,r){
  w.tube([x,y,-.147],[x,y,-.354],.052,drive,11,.052,true)
  w.tube([x,y,-.195],[x,y,-.287],r,drive,16,r,true)
  for(const z of [-.181,-.285])w.tube([x,y,z],[x,y,z-.023],r+.036,steel,18,r+.036,true)
  w.tube([x,y,-.308],[x,y,-.37],.047,gilded,10,.044,true)
  w.beam([x,4.308,.052],[x,y,-.17],.106,.093,tar,X)
}

export function countingRail(w){
  const f=new Frame(w,origin)
  f.tube([-3.478,rail,lineZ],[3.295,rail,lineZ],.051,drive,11)
  for(const x of hooks){
    f.beam([x,rail+.164,0],[x,rail,lineZ],.068,.073,steel,X)
    f.tube([x-.063,rail,lineZ],[x+.066,rail,lineZ],.073,tar,8)
  }
  const [x,y,z]=crankPos
  wheel(f,hooks[6]+.113,rail,.113)
  wheel(f,x+.012,rail,.111)
  f.tube([hooks[6]+.114,rail+.109,lineZ],[x+.012,rail+.109,lineZ],.014,twine,7)
  f.tube([x+diameter*.5,y,lineZ],[x+diameter*.5,rail,lineZ],.014,twine,7)
  f.box([x,.799,.007],[.316,1.598,.25],drive,true)
  f.box([x,.178,0],[.488,.356,.434],body,true)
  f.box([x,y,.053],[.675,.711,.217],body)
  f.tube([x,y,.086],[x,y,z],.074,steel,12)
  const sign=3.661
  f.box([sign,1.926,-.01],[1.029,.312,.157],drive)
  f.box([x+.241,1.932,-.01],[.52,.113,.106],drive)
  f.sign('launch',[sign,1.929,-.097],1.006,.251,PI)
  f.sign('launch',[sign,1.929,.077],1.006,.251)
  f.signal(29,[x,y,z-.235],2**28)
  f.beam([4.588,2.376,.011],[4.588,2.539,-.863],.06,.072,drive,X)
  lamp(f,[4.588,2.202,-.863],.221,.348,[.545,.301,.114])
}

export function cork(i){
  const w=new District()
  const bands=[cream,green,red,cream,pacific,cream,blue]
  const colours=[blaze,vermilion,cream,faded,cream,vermilion,blaze]
  float(w,[0,0,0],i===6?1.264:1.377,colours[i],bands[i])
  for(let y of [.302,.337,.362])w.tube([0,y,0],[0,y+.019,0],.058,twine,9,.059,true)
  return w.finish()
}
export function drum(){
  const w=new District()
  w.tube([0,0,-.039],[0,0,.259],diameter*.5,twine,22)
  for(let j=0;j<14;j++)w.tube([0,0,-.019+j*.017],[0,0,-.006+j*.017],.131,j%3?twine:faded,16)
  for(const z of [-.048,.228]){
    w.tube([0,0,z],[0,0,z+.033],.198,red,24,.198,true)
    w.tube([0,0,z-.014],[0,0,z+.056],.121,drive,18,.113,true)
    for(let j=0;j<12;j++){
      const a=TAU*j/12
      const p=[.158*Math.cos(a),.158*Math.sin(a),z]
      w.tube(p,add(p,Z,-.007),.013,gilded,6,.013,true)
    }
  }
  w.beam([-.057,0,-.077],[.309,0,-.077],.049,.056,steel)
  w.tube([.288,0,-.083],[.288,0,-.341],.021,gilded,9)
  w.tube([.288,0,-.116],[.288,0,-.317],.041,rubber,11,.044,true)
  w.tube([.288,0,-.317],[.288,0,-.351],.044,gilded,11,.041,true)
  w.tube([0,0,0],[0,0,-.112],.048,gilded,9,.039,true)
  return w.finish()
}
export function pendant(){
  const w=new District()
  w.tube([0,0,0],[0,-1,0],.014,twine,7)
  return w.finish()
}
