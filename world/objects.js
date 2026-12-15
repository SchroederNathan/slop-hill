import {Frame} from './frame.js'
import {M,mat,X,Y,Z,add,rot,PI,TAU,random,steel,tar} from './build.js'
import catalogue from './catalogue.js'
import {lens} from './receivers.js'

export const cream=mat('grime',0xd7ccab,1.202)
export const dirty=mat('grime',0xb0b5a5,1.83)
export const porcelain=mat('grime',0xf2ead1,.757)
export const frame=mat('plate',0x7b827f,.83)
export const dark=mat('grime',0x292a26,.864)
export const rubber=mat('cement',0x222423,.417)
export const grey=mat('grime',0x727b72,.84)
export const green=mat('grime',0x567065,.929)
export const label=mat('grime',0xe7e0c5,.384)
export const red=mat('grime',0xa83624,.982)

export function furniture(w,id,p,yaw=0,s=1,solid=true){
  w.prop(id,p,yaw,s)
  if(!solid)return
  const [x,y,z]=catalogue[id].size.map((v,i)=>v*(Array.isArray(s)?s[i]:s))
  w.obstacle(add(p,Y,y*.482),[x*.928,y*.964,z*.915],M.boards,yaw)
}
export function sheet(w,key,p,yaw=0,size=1){
  w.sign(key,add(p,Y,.008),.223*size,.314*size,yaw,'paper',-PI/2)
}
export function letter(w,no,p,yaw=0,design='note'+(no%4)){
  const a=new Frame(w,p,yaw)
  a.box([0,.018,0],[.287,.029,.372],M.boards)
  sheet(a,design,[0,.031,0],-.03,1.166)
  a.box([-.008,.046,-.152],[.123,.014,.046],frame)
  a.box([-.115,.044,-.155],[.024,.015,.023],lens(7))
  a.signal(no,[0,.085,0])
}
export function litter(w,centre,size,r,n=12){
  if(w.baking)return
  const [a,b]=size
  w.detail(24,()=>{
    for(let i=0;i<n;i++){
      const p=[centre[0]+r(-a,a),centre[1]+.004+i*.00046,centre[2]+r(-b,b)]
      sheet(w,r()<.45?'press'+i%3:'note'+i%4,p,r(0,TAU),r(.498,1.377))
    }
  })
}
const dyes=[0x6d261b,0x1d3336,0x303e27,0x635031,0x7c4d2f,0x3f5a45]
const lids=[red,steel,frame,green,cream]
export function bottle(w,p,k=1,s=1){
  const colour=mat('grime',dyes[k%6],.45),h=.171*s
  const at=y=>add(p,Y,y*s)
  w.tube(p,at(.17),.039*s,colour,9,.038*s)
  w.tube(at(.17),at(.203),.038*s,colour,9,.014*s)
  w.tube(at(.203),at(.261),.014*s,colour,8,.014*s)
  w.tube(at(.257),at(.271),.017*s,lids[k%5],8,.017*s,true)
  w.tube(at(.043),at(.121),.0397*s,k%3?label:red,9)
}
export function mug(w,p,m=cream){
  w.tube(p,add(p,Y,.098),.044,m,11,.049)
  w.tube(add(p,Y,.094),add(p,Y,.097),.045,rubber,11,.045,true)
  w.tube(add(p,Y,.094),add(p,Y,.099),.049,m,11)
  let last=add(p,[.039,.082,0],1)
  for(let j=0;j<=6;j++){
    const q=[p[0]+.042+.035*Math.sin(j*PI/6),p[1]+.053+.031*Math.cos(j*PI/6),p[2]]
    w.tube(last,q,.007,m,5)
    last=q
  }
}
export function chart(w,p,width,h,name='poster',yaw=0){
  const a=new Frame(w,p,yaw)
  a.box([0,0,0],[width+.071,h+.071,.062],dark)
  a.sign(name,[0,0,.036],width,h,0,'paper')
}
export function lamp(w,p,radius=.233,long=1.54,colour=[.257,.166,.069]){
  const t=add(p,Y,long)
  w.tube(add(p,Y,.024),t,.009,rubber,6)
  w.tube(add(p,Y,.14),add(p,Y,.262),.046,steel,7,.036,true)
  w.tube(p,add(p,Y,.158),radius,green,14,radius*.24)
  w.tube(add(p,Y,-.006),add(p,Y,.022),radius+.007,steel,14)
  w.tube(add(p,Y,.011),add(p,Y,.023),radius*.946,colour?lens():dirty,14,radius*.893,true)
  if(colour)w.light(add(p,Y,-.109),colour,4.103)
}
export function wallLamp(w,p,colour=[.116,.082,.046]){
  w.box(p,[.269,.486,.157],frame)
  w.box(add(p,Z,.095),[.197,.35,.12],colour?lens():grey)
  for(let j=-1;j<2;j++)w.box(add(add(p,Y,.12*j),Z,.156),[.252,.018,.032],tar)
  if(colour)w.light(add(p,Z,.294),colour,3.896)
}
export function board(w,p,yaw=0,wid=2.15,h=1.37){
  const b=new Frame(w,p,yaw)
  b.box([0,0,0],[wid+.067,h+.067,.085],tar)
  b.box([0,0,.042],[wid,h,.035],M.boards)
  const rng=random(374+Math.floor(p[0]*59))
  for(let i=0;i<16;i++){
    const s=rng(.214,.39)
    const x=rng(-wid*.381,wid*.405),y=rng(-h*.319,h*.317)
    b.sign(['note1','note2','press0','lost','safety','note3'][i%6],[x,y,.064+.002*i],s,s*1.384,0,'paper',0,rng(-.151,.151))
    b.box([x,y+s*.556,.071+.002*i],[.022,.022,.014],i%3?red:green)
  }
}
