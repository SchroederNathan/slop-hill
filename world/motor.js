// The port fleet predates the surge. Pressed steel body sections, tyres,
// wheel wells and a separate passenger cell share a metric chassis.
import {fittings} from './fittings.js'
import {mat,PI,random,District,finishes} from './build.js'
import {Frame} from './frame.js'
import {entangle} from './creeper.js'
import {coachwork,axles,bonnet} from './coachwork.js'

const paint=hex=>({...mat('plate',hex,1.476),layer:finishes.COAT})
const enamel=[0x788d93,0xe1d7b6,0x752b1f,0xb78c36,0x25443c,0x254367,0x9f9779,0xb8c7bf]
function body(f,m,style,tier){
  coachwork(f,m,style,tier)
  fittings(f,m,style,tier)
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
  const seed=Math.floor(Math.abs(p[0]*937+p[2]*1543))
  const byDiner=Math.abs(p[0]-4.733)<.01&&Math.abs(p[2]-23.85)<.01
  if(p[1]<.26&&(byDiner||seed%6===2))entangle(f,byDiner||seed%5<2?1:-1,style,seed,bonnet)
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
