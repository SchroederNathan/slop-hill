import {PI,M,mat,add,X,Y,Z,steel,tar,random} from './build.js'
import {Frame} from './frame.js'
import {sheet,label,dark,grey,green,cream,frame,red,furniture} from './objects.js'

const frost=mat('grime',0xd2d2b2,.475)
const copper=mat('iron',0x9b6c4a,.471)
const timber=mat('boards',0xb99a78,1.7)
const counter=mat('grime',0xe6dbb8,.961)
const trade=[0x354736,0xb8aa86,0x2d5b58,0x653822,0x466776,0xae693b].map(c=>mat('grime',c,.373))
const amber=mat('iron',0x733631,.488)
const packs=['tonic','mint','soap','dressing','flour','oats']
export function packet(w,p,yaw,k,s=1){
  const f=new Frame(w,p,yaw),h=.157*s,b=.108*s,d=.068*s
  f.box([0,h*.5,0],[b,h,d],trade[k%6])
  f.sign(packs[k%6],[0,h*.5,d*.52],b,h)
}
export function jar(w,p,s,k){
  const h=.139*s,r=.041*s
  w.tube(p,add(p,Y,h*.82),r,k%2?amber:dark,8,r)
  w.tube(add(p,Y,h*.82),add(p,Y,h*.89),r,k%2?amber:dark,8,r*.699)
  w.tube(add(p,Y,h*.86),add(p,Y,h),r*.816,k%3?frost:trade[k%6],8,r*.834,true)
  w.tube(add(p,Y,h*.21),add(p,Y,h*.66),r*1.024,label,8)
  w.tube(add(p,Y,h*.526),add(p,Y,h*.674),r*1.031,trade[k%6],8)
}
export function shelf(w,p,yaw,seed,kind='rx',size=1){
  const f=new Frame(w,p,yaw),r=random(seed)
  const heights=[.119,.635,1.141,1.644,2.124]
  furniture(f,'steel_frame_shelves_01',[0,0,0],0,size)
  f.detail(18,()=>{
    for(let i=0;i<4;i++){
      if(r()<.208)continue
      const y=heights[i]*size
      if(i===0||kind==='yard'){
        if(r()<.54)f.prop('cardboard_box_01',[r(-.23,.07)*size,y,0],PI/2+r(-.044,.043),.942*size)
        else f.prop('plastic_crate_01',[r(-.21,.21)*size,y,.021],-.27,1.017*size)
        continue
      }
      const start=kind==='rx'?Math.floor(r(0,4)):i%2+4
      const n=kind==='food'?4:7
      for(let j=0;j<n;j++){
        if(r()<.36)continue
        const x=(j-(n-1)*.5)*.933/n*size
        const a=[x,y,r(-.128,.134)*size],angle=r(-.265,.352)
        const s=r(.86,1.164)*size
        if(kind==='rx'&&r()<.369)jar(f,a,s*r(1.11,1.4),i+j)
        else packet(f,a,angle,start,s*(kind==='food'?1.76:1.06))
      }
    }
  })
}
export function cashier(w,p,yaw,span,colour=green){
  const f=new Frame(w,p,yaw)
  f.box([0,.458,0],[span,.912,.854],colour,true,0,5)
  f.box([0,.929,0],[span+.095,.086,.94],counter,true,0,4)
  for(let y of [.115,.846])f.box([0,y,0],[span+.044,.088,.882],frame)
  f.box([0,.855,.429],[span-.084,.076,.05],copper)
  const panels=Math.ceil(span/.894)
  for(let j=0;j<=panels;j++){
    const x=span*(j/panels-.5)
    f.box([x,.474,.434],[.041,.659,.045],timber)
    if(j<panels)f.box([x+.5*span/panels,.669,-.441],[.327,.042,.036],tar)
  }
  f.prop('CashRegister_01',[-.319*span,.972,-.081],PI-.194,.873)
  f.prop('can_rusted',[-.18*span,.973,-.027],1.17,.858)
  sheet(f,'press1',[.144*span,.974,-.084],-.176,1.167)
  return f
}
export function supplyPile(w,p,yaw,count=3){
  const f=new Frame(w,p,yaw)
  const r=random(Math.floor(267+p[2]*291+p[0]*27))
  for(let i=0;i<count;i++){
    const y=.459*i
    furniture(f,'wooden_crate_02',[r(-.043,.038),y,r(-.024,.035)],PI*.5+r(-.067,.071))
  }
  f.prop('cardboard_box_01',[-.218,.46*count,-.076],1.136,.873)
  f.prop('metal_jerrycan',[.361,.46*count,.097],.363,.833)
}
