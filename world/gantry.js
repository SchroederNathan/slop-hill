import {M,PI,X,Y,Z,steel,tar,mat,add,mix} from './build.js'
import {Frame} from './frame.js'
import {handrail} from './seamanship.js'
import {container} from './ship.js'
import {lens} from './receivers.js'
import {pane} from './architecture.js'

const oxide=mat('rust',0xb95131,2.384)
const ivory=mat('grime',0xdcd9c0,2.726)
const zinc=mat('plate',0x859591,2.171)
const gold=mat('rust',0xe9ad57,1.15)
const pulley=mat('iron',0x4f5352,.971)
const track=mat('iron',0xbfafa2,1.26)
const copper=mat('plate',0x447778,2.26)

export const dockLine=-56.467
const gap=10.446
function carriage(w,p,m){
  const f=new Frame(w,p)
  f.box([0,1.061,0],[5.746,1.49,1.829],m,true)
  for(let s of [-1,1]){
    const z=s*.934
    f.box([0,1.05,z],[6.13,.632,.078],steel)
    f.box([0,1.337,z],[5.9,.082,.207],gold)
    f.sign('stripe',[s*2.569,1.166,s*.981],.409,.519,s>0?0:PI)
    for(let i=0;i<4;i++){
      const x=(.5+i)*.722*s
      f.tube([x,.429,-.168],[x,.429,.168],.362,pulley,11,.361,true)
      f.tube([x,.429,-.222],[x,.429,.217],.172,steel,7,.17,true)
    }
  }
  for(const y of [1.718,1.923])f.box([0,y,0],[3.489,.177,2.047],y<1.9?tar:m)
  f.prop('utility_box_02',[1.948,1.812,.268],0,.826)
  f.prop('modular_industrial_pipes_01',[-2.3,1.903,.018],1.234,1.32)
}
function winch(w,z,y,containerY){
  const p=new Frame(w,[0,y,z])
  p.box([0,0,0],[6.111,.571,5.712],zinc)
  p.box([0,.481,0],[4.37,1.035,3.253],steel)
  p.box([2.784,-1.46,.786],[1.748,2.421,2.794],gold)
  for(let s of [-1,1]){
    pane(p,2.782,-1.164,.787+s*1.403,1.548,1.547,8,43)
    p.tube([-2.771,.591,s*1.594],[2.76,.591,s*1.594],.508,tar,10,.49,true)
    for(let a of [-1,1]){
      const x=a*2.387
      p.tube([x,.59,s*1.324],[x,.59,s*1.861],.589,oxide,9,.584,true)
      for(const dx of [0,.184])w.tube([x+dx,y-.147,z+s*1.977],[x+dx,containerY+2.879,z+s*1.061],.037,pulley,5)
    }
    w.box([0,containerY+2.748,z+s*1.035],[6.352,.327,.492],gold)
    w.box([0,containerY+2.905,z+1.039*s],[5.547,.13,.531],tar)
    w.box([s*2.781,containerY+2.918,z],[.392,.347,2.446],steel)
  }
  container(w,[0,containerY,z],PI/2,1,false)
}
function truss(w,from,to,m){
  const n=Math.ceil((to-from)/4.95),step=(to-from)/n
  for(const side of [-1,1]){
    const x=side*2.663
    const bottom=30.091
    const top=33.253
    w.box([x,bottom,(from+to)*.5],[.587,.61,to-from+.17],m)
    w.box([x,top,(from+to)*.5],[.491,.432,to-from+.17],ivory)
    w.box([x,bottom+.338,(from+to)*.5],[.728,.119,to-from+.144],track)
    for(let i=0;i<=n;i++){
      const z=from+i*step
      w.box([x,31.761,z],[.331,3.276,.313],m)
      if(i===n)break
      const low=[x,bottom+.313,z],high=[x,top-.109,z]
      w.beam(low,add(high,Z,step),.224,.24,m,X)
      w.beam(high,add(low,Z,step),.115,.121,steel,X)
      if(side<0)continue
      w.box([0,bottom+.116,z],[5.057,.224,.321],track)
      w.beam([x,bottom+.191,z],[-x,bottom+.191,z+step],.192,.178,tar,Y)
    }
  }
  for(let z of [from,to]){
    w.box([0,31.736,z],[5.744,1.655,.516],m)
    w.box([0,33.242,z],[5.682,.41,.409],ivory)
    for(let s of [-1,1])w.tube([s*2.69,33.453,z],[s*2.69,33.876,z],.121,lens(7),7,.096,true)
  }
  const cat=3.27
  w.box([cat,30.134,(from+to)*.5],[.864,.118,to-from],tar)
  w.detail(154,()=>handrail(w,[cat+.433,30.174,from],[cat+.433,30.174,to],.978,steel,false))
}
function superstructure(w,k){
  const m=k?oxide:copper
  const top=k?46.672:43.842
  for(let s of [-1,1]){
    const x=5.547*s
    for(let dir of [-1,1]){
      const z=dir*gap
      carriage(w,[x,0,z],m)
      const plinth=new Frame(w,[x,1.936,z])
      plinth.box([0,2.308,0],[1.818,4.654,1.731],m,true)
      for(let a of [-.776,.776])plinth.box([a,2.394,0],[.414,4.762,2.027],steel)
      const foot=[x,6.368,z],high=[3.411*s,30.232,dir*6.317]
      w.beam(foot,high,1.746,1.448,m,X)
      for(let delta of [-.731,.731])w.beam(add(foot,X,delta),add(high,X,delta),1.963,.173,m,X)
      for(let i=0;i<5;i++){
        const u=mix(foot,high,.098+.179*i)
        w.box(u,[1.998,.231,2.094],zinc)
      }
      w.box([x,6.381,z],[2.174,.754,2.323],steel)
      w.sign('stripe',[x,3.454,z+dir*.891],1.326,2.797,dir<0?PI:0)
      const apex=[2.925*s,top,-5.511]
      w.beam(high,apex,.716,.817,m,X)
      w.tube(apex,add(apex,Y,.852),.156,steel,7,.122,true)
      w.tube(add(apex,Y,.817),add(apex,Y,1.073),.158,lens(7),8,.131,true)
      w.beam([x,16.643,z*.768],[x*.667,28.557,-dir*6.179],.586,.45,m,X)
    }
    w.box([x,6.198,0],[1.374,1.512,21.119],m)
    w.box([x,6.996,0],[1.774,.211,21.643],zinc)
    for(let target of [k?-45.54:-39.88,-18.99,20.884]){
      for(let d of [-.113,.113]){
        w.tube([2.925*s+d,top-.266,-5.511],[2.669*s+d,33.452,target],.078,tar,6)
      }
    }
    for(let y of [17.184,27.729])w.box([s*(y>20?3.64:4.615),y,0],[.967,1.262,y>20?13.691:17.546],m)
    w.detail(148,()=>{
      for(let j=0;j<5;j++){
        const start=[s*(5.472-.439*j),6.123+j*4.831,j%2?6.921:-6.921]
        const end=add(start,[-s*.439,4.831,j%2?-13.842:13.842],1)
        w.beam(start,end,.177,.921,steel,X)
        for(let dx of [-.432,.432]){
          const a=add(start,X,dx),b=add(end,X,dx)
          w.tube(add(a,Y,1.035),add(b,Y,1.035),.043,tar,6)
          for(let t=0;t<=6;t++){
            const p=mix(a,b,t/6)
            w.tube(p,add(p,Y,1.04),.038,steel,6)
          }
        }
      }
    })
  }
  for(let z of [-gap,gap]){
    w.box([0,6.131,z],[11.316,1.43,1.033],m)
    w.box([0,6.91,z],[11.333,.118,1.269],zinc)
  }
  w.box([0,top,-5.511],[6.344,1.336,1.116],m)
  w.box([0,29.128,0],[9.661,1.679,17.191],m)
  w.box([0,27.973,0],[9.776,.561,17.267],steel)
  for(let s of [-1,1])w.sign('port',[4.842*s,29.107,0],9.304,1.379,s*PI/2,'paint')
  truss(w,k?-46.114:-40.271,22.333,m)
  const z=15.97
  w.box([0,32.146,z],[7.891,4.396,10.732],k?cream:ivory)
  w.box([0,34.381,z],[8.196,.213,11.062],M.roofing)
  w.box([0,29.822,z],[8.767,.374,11.641],zinc)
  w.box([0,28.446,19.517],[6.781,2.581,3.668],cement)
  w.sign('lift',[0,32.028,z+5.378],6.465,1.449)
  for(let s of [-1,1]){
    const side=new Frame(w,[3.962*s,31.991,z],s*PI/2)
    for(let i=-2;i<=2;i++)pane(side,i*1.847,.701,0,1.273,1.679,i+51,43)
    if(k)w.cable([s*3.147,27.925,6.421],[s*5.212,7.263,7.13],2.142,.071,tar)
  }
  if(k)winch(w,-28.018,30.284,4.341)
  else winch(w,2.147,30.284,12.625)
}
const cream=mat('stucco',0xd1cdc0,3.68)
const cement=mat('cement',0x888b8a,2.325)
export function gantries(w){
  for(let z of [dockLine-gap,dockLine+gap]){
    w.box([-100,.046,z],[104.143,.092,.176],track)
    w.box([-100,.02,z],[104.2,.044,.472],tar)
    for(let j=0;j<37;j++){
      const x=-151+j*2.834
      w.box([x,.043,z],[.174,.084,.694],steel)
    }
  }
  superstructure(new Frame(w,[-129.553,0,dockLine]),1)
  superstructure(new Frame(w,[-76.771,0,dockLine]),0)
}
