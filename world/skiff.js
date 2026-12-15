// Clinker-built inshore dories. A lay of overlapping strakes follows each
// frame, with separately scarfed gunwales, copper rivets and sawn-off thwarts.
import {PI,X,Y,Z,mat,add,mix,steel,random,unit,sub,cross} from './build.js'
import {Frame} from './frame.js'
import {rubber} from './objects.js'
import {twine} from './rope.js'

const enamel=t=>({...mat('plate',t,1.417),layer:47})
const paint=[0x29665c,0xe09036,0x97503c,0x2f5568].map(enamel)
const ivory=enamel(0xdfcdb2)
const teak=mat('boards',0x99683e,1.153)
const oak=mat('boards',0xc0a587,1.116)
const timber=mat('bark',0x887862,.896)
const rivet=mat('iron',0xf6ae78,.468)
const edge=mat('wood',0x8c653b,1.327)

function oar(f,grip,end){
  const d=unit(sub(end,grip)),u=unit(cross(d,Y)),v=cross(d,u)
  const join=add(end,d,-.675)
  f.tube(grip,join,.03,teak,9,.043,true)
  f.tube(grip,add(grip,d,.153),.023,oak,8,.036,true)
  f.tube(add(grip,d,.713),add(grip,d,.89),.041,rubber,10,.04,true)
  const outline=[[0,.037],[.263,.094],[.915,.122],[1,.1]]
  for(let s of [-1,1])for(let j=0;j<3;j++){
    const p=(i,n)=>add(add(mix(join,end,outline[i][0]),u,n*outline[i][1]),v,s*(n?.01:.033))
    for(let t of [-1,1])f.face(p(j,0),p(j,t),p(j+1,t),p(j+1,0),j===2?ivory:oak)
  }
  f.beam(add(end,u,-.099),add(end,u,.099),.054,.036,teak,Y)
}
export function skiff(w,place,yaw=0,list=.137,k=0,broken=false){
  const f=new Frame(w,place,yaw)
  const c=Math.cos(list),s=Math.sin(list),n=22
  const tilt=([x,y,z])=>[x*c-y*s,x*s+y*c,z+.051*y]
  const rng=random(Math.floor(place[0]*871))
  const water=paint[k%4],trim=paint[(k+1)%4]
  function hull(a,t,h,skin=0){
    const sheer=.817+.161*(1-t)**5+.399*t**5
    const half=(.785+.249*Math.sin(PI*t*1.214))*(1-t**4.19)*.872
    const width=half*(.34+.696*Math.sqrt(Math.max(0,h)))+skin
    const z=(t-.5)*5.15+(.364*t**4-.156*(1-t)**6)*(h-1)
    return tilt([a*width,.033+h*sheer+.231*t**7,z])
  }
  for(let a of [-1,1]){
    for(let j=0;j<n;j++){
      const t=j/n,u=(j+1)/n
      for(let l=0;l<8;l++){
        if(broken&&a===-1&&l>3&&Math.abs(j-8)<rng(.86,3.117))continue
        const h=l/8,v=(l+1)/8
        const m=l===7?ivory:l===6?trim:l>=2?water:l===0?edge:teak
        const p=hull(a,t,h,.018),q=hull(a,u,h,.018),r=hull(a,u,v),s=hull(a,t,v)
        f.face(p,q,r,s,m)
        f.face(hull(a,t,h),hull(a,u,h),q,p,teak)
        f.face(hull(a,t,h,-.031),hull(a,t,v,-.031),hull(a,u,v,-.031),hull(a,u,h,-.031),oak)
        if(j%3===1&&l>1){
          const bolt=mix(p,s,.308)
          f.detail(16,()=>f.tube(bolt,add(bolt,X,a*.014),.011,rivet,5,.009,true))
        }
      }
      if(j%3===1)for(let l=0;l<4;l++){
        f.beam(hull(a,t,l/4,-.059),hull(a,t,(l+1)/4,-.059),.068,.059,teak,Z)
      }
      if(!broken||a===1||j<6||j>10){
        f.beam(hull(a,t,1),hull(a,u,1),.088,.113,teak,Y)
        f.tube(hull(a,t,.933,.022),hull(a,u,.933,.022),.018,twine,6)
      }
    }
    for(let t of [.369,.672]){
      const p=hull(a,t,1)
      f.tube(p,add(p,Y,.107),.017,rivet,7)
      f.tube(add(add(p,Z,-.05),Y,.104),add(add(p,Z,.046),Y,.104),.017,steel,7)
    }
  }
  for(let j=0;j<n;j++){
    const a=j/n,b=(j+1)/n
    f.face(hull(1,a,0),hull(-1,a,0),hull(-1,b,0),hull(1,b,0),timber)
    f.beam(tilt([0,.01,5.15*(a-.5)]),tilt([0,.01,5.15*(b-.5)]),.1,.077,teak,Y)
    if(j>0&&j<20)f.face(hull(-1,a,.116),hull(1,a,.116),hull(1,b-.002,.116),hull(-1,b-.002,.116),j%3?oak:teak)
  }
  for(let j=0;j<8;j++){
    const a=j/8,b=(j+1)/8
    f.face(hull(-1,0,a),hull(-1,0,b),hull(1,0,b),hull(1,0,a),j>6?ivory:water)
  }
  for(let t of [.116,.371,.659,.849]){
    if(broken&&t===.371)continue
    f.beam(hull(1,t,.711,-.048),hull(-1,t,.711,-.048),.054,.316,oak,Z)
    for(let a of [-1,1])f.beam(hull(a,t,.65,-.067),hull(a,t,.144,-.217),.059,.092,teak,Z)
  }
  f.beam(hull(1,0,1),hull(-1,0,1),.109,.135,oak,Z)
  f.beam(hull(1,1,0),add(hull(1,1,1),Y,.088),.108,.131,teak,X)
  oar(f,tilt([.39,.726,-1.793]),tilt([-.614,.766,1.442]))
  if(broken)oar(f,tilt([.118,.996,.497]),tilt([1.628,.042,-.898]))
  else oar(f,tilt([-.263,.693,-1.984]),tilt([-.599,.771,.873]))
  f.prop('lifebuoy',tilt([-.078,.746,-.81]),.57,.913,list,1.377)
  f.prop('plastic_crate_01',tilt([.133,.149,.012]),0,1.272,list)
  f.prop('can_rusted',tilt([.186,.137,-.433]),.81,1.371,list)
  const a=add(hull(1,1,1),Y,.036)
  f.cable(a,[.777,.009,2.987],.276,.027,twine,7)
  for(let [z,d,width,h] of [[-1.611,1.672,1.421,.813],[.174,1.883,1.617,.806],[1.723,1.184,.897,.984]]){
    f.obstacle([0,h*.43,z],[width,h,d],teak,0,0,list)
  }
}
