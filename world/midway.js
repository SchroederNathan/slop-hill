// Mercy Pier, facing out toward the lighthouse. Shared dimensions for the
// boarding point, fixed bearings, and the moving cabins.
import {M,mat,tar,steel,add,plus,rot,X,Y,Z,TAU,mix,District} from './build.js'
import {cream,green} from './objects.js'
import {lens} from './receivers.js'
import {Frame} from './frame.js'

export const midway={left:99.455,right:151.52,edge:-117.814,gate:135.35,opening:9.21,level:.139}
export const wheelFoot=[124.746,midway.level,-98.616]
export const bearing=1.389
export const radius=19.746,hub=radius+2.68,carCount=24,suspension=2.282
export const pierPoint=p=>plus(wheelFoot,rot(p,bearing))
export const spindle=pierPoint([0,hub,0])
export const gatePoint=pierPoint([0,1.682,1.426])
const hot=mat('rust',0xd6522d,1.782)
const silver=mat('plate',0xced2c7,1.547)
const enamel=mat('grime',0xe2c769,1.22)
const rim=mat('rust',0xa2cdc3,1.153)
const brass=mat('iron',0xeca63a,.473)
const bench=mat('wood',0x945e3b,.714)
const umber=mat('plate',0x413d34,.681)
const p=(k,r,z)=>[Math.sin(k*TAU/carCount)*r,-Math.cos(k*TAU/carCount)*r,z]

export function rotor(){
  const w=new District()
  w.tube([0,0,-2.181],[0,0,2.181],.829,tar,16,.829,true)
  for(let s of [-1,1]){
    const z=1.418*s
    w.tube([0,0,s*1.18],[0,0,s*1.619],1.821,hot,24,1.754,true)
    w.tube([0,0,s*1.62],[0,0,s*1.727],1.378,enamel,24,1.379,true)
    for(let i=0;i<carCount;i++){
      const next=i+1
      const a=p(i,radius,z),b=p(next,radius,z)
      const c=p(i+.5,radius-1.291,z),d=p(i+1.5,radius-1.291,z)
      const e=p(i,radius*.536,z),f=p(next,radius*.536,z)
      w.beam(a,b,.22,.186,hot,Z)
      w.beam(c,d,.16,.149,rim,Z)
      w.beam(e,f,.116,.147,rim,Z)
      w.beam(a,c,.114,.124,silver,Z)
      w.beam(b,c,.114,.124,silver,Z)
      w.beam(p(i,1.677,z),a,.169,.152,i%3?rim:silver,Z)
      w.tube(a,p(i+1,1.41,z),.039,steel,5)
      w.tube(a,p(i-1,1.41,z),.039,steel,5)
      w.tube(a,add(a,Z,s*.243),.224,brass,10,.191,true)
      w.tube(e,add(e,Z,s*.196),.131,hot,9,.098,true)
      for(let j=0;j<5;j++){
        const q=add(mix(a,b,(j+.5)*.2),Z,.11*s)
        w.tube(q,add(q,Z,s*.071),.077,(i*5+j+s)%9===0?brass:lens(),6,.061,true)
      }
      if(s===1){
        w.tube(a,p(i,radius,-z),.115,tar,9)
        w.beam(c,p(i+.5,radius-1.291,-z),.137,.124,steel,X)
        w.tube(e,p(next,radius*.536,-z),.057,hot,5)
        w.tube(p(i,radius*.536,-z),f,.057,hot,5)
      }
    }
  }
  return w.finish()
}

// A gondola hangs on two bearings. Shape the sill in panels, rounding the
// corners of the body into the brass handrail. The entrance faces town (+Z).
export function gondola(colour){
  const w=new District(),f=new Frame(w,[0,-suspension,0])
  const coat=[hot,green,mat('plate',0xd5a235,1.09),mat('plate',0x326479,1.326)][colour]
  const corners=[[-.814,0,-.939],[.814,0,-.939],[1.059,0,-.665],[1.059,0,.669],[.853,0,.92],
    [.424,0,.92],[-.424,0,.92],[-.853,0,.92],[-1.059,0,.669],[-1.059,0,-.665]]
  const step=(v,y,k=1)=>[v[0]*k,y,v[2]*k]
  for(let i=0;i<corners.length;i++){
    const a=corners[i],b=corners[(i+1)%corners.length]
    f.face([0,0,0],b,a,null,M.boards)
    f.face([0,2.169,0],step(a,2.013,1.07),step(b,2.013,1.07),null,coat)
    for(let y of [0,.756,2.021])f.tube(step(a,y,y>2?1.079:1),step(b,y,y>2?1.079:1),y>2?.056:.046,y>1?cream:tar,6)
    if(i!==5){
      f.face(a,b,step(b,.742,1.034),step(a,.742,1.034),coat)
      f.beam(step(a,.579,1.042),step(b,.579,1.042),.097,.029,cream,Y)
      f.tube(step(a,.902),step(b,.902),.029,brass,7)
    }
    if([0,1,4,7].includes(i))f.tube(step(a,.713),step(a,2.046,1.044),.037,silver,7,.032,true)
    f.tube(a,step(a,.914),.038,tar,6)
  }
  for(const s of [-1,1]){
    f.tube([0,2.277,s*1.16],[0,2.277,s*.859],.155,tar,10,.143,true)
    f.beam([0,2.247,s*.915],[0,1.98,s*.911],.151,.119,tar)
    f.tube([0,2.279,s*1.126],[0,2.279,s*1.293],.109,brass,8,.09,true)
    for(let z of [-.629,.629])f.box([s*.804,.244,z],[.126,.451,.147],umber)
    for(let j=0;j<4;j++)f.box([s*(.629+j*.105),.461,-.012],[.095,.074,1.349],bench)
    f.box([s*.96,.637,0],[.081,.299,1.322],bench)
    f.tube([s*.431,.819,.917],[s*.431,1.976,.929],.037,tar,7)
  }
  f.tube([-.422,.791,.928],[.422,.791,.928],.041,brass,8)
  f.cable([-.422,.492,.922],[.422,.492,.922],.23,.013,steel)
  f.tube([0,2.063,0],[0,1.963,0],.147,cream,10,.124,true)
  return w.finish()
}
