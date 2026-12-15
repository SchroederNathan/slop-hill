// The port fleet predates the surge. Pressed steel body sections, tyres,
// wheel wells and a separate passenger cell share a metric chassis.
import {M,mat,PI,TAU,X,Y,Z,add,random,steel,District} from './build.js'
import {Frame} from './frame.js'
import {coachwork,axles} from './coachwork.js'

const paint=hex=>({...mat('plate',hex,1.476),layer:47})
const enamel=[0x788d93,0xe1d7b6,0x752b1f,0xb78c36,0x25443c,0x254367,0x9f9779,0xb8c7bf]
const rubber=mat('cement',0x25282a,.34)
const rubberDark=mat('cement',0x0c1011,.56)
const dark=mat('plate',0x333937,.46)
const chrome=mat('grime',0x838884,.749)
const head={...mat('grime',0xcebfa1,.87),layer:49}
const tail={...head,t:[177,35,16]}
const turn={...head,t:[198,84,12]}
const well=mat('iron',0x221e1a,.83)

function wheel(f,side,z,tier){
  const x=side*.787
  const h=.292
  f.tube([x-side*.048,h,z],[x+side*.077,h,z],.215,well,16,.197,true)
  if(tier<2){
    const x0=x+side*.092
    f.tube([x,h,z],[x0,h,z],.158,steel,18,.146,true)
    f.tube([x0,h,z],[x0+side*.02,h,z],.077,chrome,10,.066,true)
    if(tier===0)for(let j=0;j<13;j++){
      const t=j*TAU/13,c=Math.cos(t),s=Math.sin(t)
      const p=[x0,h+.121*c,z+.121*s]
      f.tube(p,add(p,X,side*.004),.019,well,7,.019,true)
      if(j<6){
        const b=[x0,h+.061*Math.cos(j*PI/3),z+.061*Math.sin(j*PI/3)]
        f.tube(b,add(b,X,side*.04),.012,M.iron,6,.013,true)
      }
      const e=[x0,h+.179*c,z+.179*s]
      f.tube(e,[x0,h+.179*Math.cos(t+TAU/13),z+.179*Math.sin(t+TAU/13)],.017,chrome,6)
    }
  }
}

function lamps(f,m,broken){
  for(const side of [-1,1]){
    const front=side===1
    const z=front?2.182:-2.232
    f.box([0,.492,z],[1.647,.504,.134],m)
    f.box([0,.343,z+side*.141],[1.82,.187,.153],dark)
    f.box([0,.396,z+side*.174],[1.883,.029,.137],chrome)
    f.box([0,.363,z+side*.234],[.446,.161,.022],mat('grime',0x96865b))
    f.box([0,.59,z+side*.074],[1.658,.211,.062],rubber)
    for(const j of [-1,1]){
      f.box([j*.641,.578,z+side*.115],[.371,.181,.046],front&&broken&&j===1?well:front?head:tail)
      f.box([j*.812,.58,z+side*.142],[.096,.188,.018],turn)
      f.box([j*.826,.328,z-side*.044],[.175,.174,.358],dark)
      if(front)f.box([j*.61,.586,z+side*.148],[.019,.188,.022],chrome)
      else f.box([j*.496,.591,z+side*.146],[.07,.163,.022],head)
    }
    f.box([0,.578,z+side*.117],[.896,.208,.041],front?rubberDark:m)
    if(front){
      for(let j=0;j<6;j++)f.box([0,.502+j*.034,z+.141],[.867,.011,.033],steel)
      f.box([0,.579,z+.145],[.044,.195,.038],chrome)
      f.tube([0,.591,z+.146],[0,.591,z+.181],.053,chrome,12,.052,true)
    }else{
      f.tube([-.62,.187,-2.232],[-.62,.187,-2.446],.046,well,8,.043,true)
      f.box([.547,.756,-2.292],[.217,.029,.013],chrome)
    }
  }
}
function body(f,m,style,tier){
  coachwork(f,m,style,tier)
  for(const side of [-1,1])for(const z of axles)wheel(f,side,z,tier)
  lamps(f,m,style>1)
}

export function carModel(style,tier){
  const w=new District()
  body(w,paint(0xffffff),style,tier)
  return w.finish().groups
}

export function car(w,p,yaw,k=0,style=0){
  const f=new Frame(w,p,yaw),m=paint(enamel[k%enamel.length])
  const r=random(Math.floor(p[0]*21+p[2]*79+17)),wagon=style%2===1
  w.vehicles.push({p,yaw,style,tint:m.t})
  if(w.baking)body(f,m,style,1)
  f.obstacle([0,.425,0],[1.821,.895,4.596],m)
  f.obstacle([0,1.089,wagon?-.485:-.381],[1.553,.59,wagon?2.817:2.185],m)
  const plate='plate'+Math.floor(r()*12)
  for(const side of [-1,1]){
    const z=side===1?2.182:-2.232
    f.sign(plate,[0,.361,z+side*.248],.411,.163,side===1?0:PI)
    for(const q of axles){
      const angle=PI*.5+(q>0?r(-.122,.012):0)
      f.prop('old_tyre',[side*.787,-.031,q],angle,[1.08,1.08,1.2744])
    }
  }
}
export function wrecks(w){
  for(const a of [
    [[4.733,-.022,23.85],-.792,0,3],
    [[-5.395,-.061,14.02],1.966,1,2],
    [[-5.35,-.013,38.064],.281,5,0],
    [[5.526,-.061,45.32],3.07,2,2],
    [[-3.211,-.023,52.627],1.936,4,1],
    [[1.616,-.014,56.64],-.473,3,2],
    [[-20.689,-.026,8.418],1.94,6,2],
    [[25.72,-.021,-3.62],1.19,7,3],
    [[31.011,-.015,-4.166],-1.691,3,1],
    [[38.691,-.026,-4.77],.697,1,2],
    [[10.013,-.02,-13.68],-.133,2,0],
    [[7.968,-.038,-33.175],.645,5,2],
    [[-23.43,-.025,49.866],.376,2,2],
    [[-31.862,-.025,41.647],1.524,1,1]
  ])car(w,...a)
}
