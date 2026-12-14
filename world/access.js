import {M,X,Y,Z,PI,mat,steel,tar,add,mix,sub,scale,rot,unit,plus,len} from './build.js'
import {shipOrigin,heading} from './channel.js'
import {Frame,steps} from './frame.js'

const rail=mat('plate',0x789285,1.87)
const bright=mat('grime',0xe8a338,1.13)
const stepMetal=mat('plate',0x999777,1.03)
const wood=mat('boards',0xc8b299,1.487)
export const trackHeight=7.504
export const stairX=-17.81
export const boarding=[-25.81,trackHeight,.266]
export const gangEnd=plus(shipOrigin,rot([-9.46,11.04,-26.028],heading))

function stairs(w){
  const x=stairX,n=14,t=.309,rise=trackHeight/3,span=2.477,land=1.585
  let z=7.202+3*n*t+2*land
  for(let j=0;j<3;j++){
    const y=j*rise
    steps(w,x,y,z,span,rise,n,t,stepMetal)
    for(let i=0;i<n;i+=2)w.box([x,y+(i+1)*rise/n+.006,z-i*t-.064],[span-.03,.011,.105],bright)
    for(const side of [-1,1]){
      const a=x+side*span*.5
      w.beam([a,y-.11,z],[a,y+rise-.11,z-n*t],.234,.17,rail,X)
      w.tube([a,y+1.03,z],[a,y+rise+1.03,z-n*t],.048,bright)
    }
    if(j===2)break
    z-=n*t
    const h=y+rise
    w.box([x,h-.124,z-land/2],[span+.087,.248,land],stepMetal,true)
    for(const side of [-1,1]){
      const a=x+side*span*.5
      for(const y1 of [.526,1.03])w.tube([a,h+y1,z],[a,h+y1,z-land],.045,bright)
      w.obstacle([a,h+.52,z-land/2],[.075,1.054,land],rail)
      for(let u of [0,-land]){
        w.box([a,h/2,z+u],[.162,h,.16],rail,true)
        w.box([a,.164,z+u],[.443,.33,.441],M.cement)
      }
      w.beam([a,.17,z],[a,h-.18,z-land],.142,.119,steel,X)
      w.beam([a,.17,z-land],[a,h-.18,z],.142,.119,steel,X)
    }
    z-=land
  }
  for(const s of [-1,1]){
    w.box([x+1.525*s,1.868,23.239],[.186,3.741,.175],rail,true)
    w.box([x+1.525*s,.389,23.239],[.392,.782,.392],M.stone)
  }
  w.box([x,3.524,23.239],[3.987,.971,.265],tar)
  w.sign('elevated',[x,3.528,23.376],3.964,.911)
  w.sign('rail',[x-1.647,2.499,23.335],.722,.728)
  w.box([x+1.63,2.372,23.291],[.784,.652,.142],steel)
  w.sign('bridge',[x+1.629,2.392,23.373],.759,.314,0,'paint')
  w.sign('arrow',[x+1.647,2.198,23.371],.476,.197,0,'paint',0,PI*.5)
  for(const x of [-19.81,-15.81])w.tube([x,7.413,7.084],[x,8.786,7.084],.063,rail)
  w.sign('evac',[-19.382,1.32,23.352],1.495,.575,0,'sign',0,-.079)
}

function crossing(w){
  const delta=sub(gangEnd,boarding)
  const yaw=Math.atan2(-delta[0],-delta[2]),d=Math.hypot(delta[0],delta[2])
  const f=new Frame(w,boarding,yaw),length=len(delta),theta=Math.atan2(delta[1],d)
  const run=[0,delta[1],-d],tangent=unit(run),up=[0,Math.cos(theta),Math.sin(theta)]
  const n=41,span=1.91
  const middle=add(scale(run,.5),up,-.083)
  f.obstacle(middle,[span,.166,length+.08],wood,0,theta)
  f.cuboid(add(middle,up,-.068),[X,up,scale(tangent,-1)],[span,.13,length+.11],tar)
  for(let i=0;i<n;i++){
    const p=scale(run,(i+.5)/n)
    const axes=[X,up,scale(tangent,-1)]
    f.cuboid(add(p,up,-.05),axes,[span+.073,.098,length/n-.012],i%4?wood:M.boards)
    if(i%3===0)f.cuboid(add(p,up,.012),axes,[span-.05,.037,.093],i%6===0?bright:M.rust)
  }
  for(const side of [-1,1]){
    const x=side*span*.5
    f.beam([x,-.127,0],[x,delta[1]-.127,-d],.297,.16,steel,X)
    f.obstacle(add(add(middle,X,x),Y,.572),[.094,1.092,length],steel,0,theta)
    const n=9
    for(let i=0;i<=n;i++){
      const a=add(scale(run,i/n),X,x)
      f.tube(a,add(a,Y,1.028),.049,bright)
      if(i===n)break
      const b=add(scale(run,(i+1)/n),X,x)
      for(const h of [.49,1.018])f.cable(add(a,Y,h),add(b,Y,h),.104,.032,M.boards,5)
    }
  }
  f.sign('bridge',[0,.035,-.311],1.616,.567,0,'paint',-PI/2+theta)
}
export function access(w){
  stairs(w)
  crossing(w)
}
