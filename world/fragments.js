// Fracture a roughly elliptical piece of concrete into three strata. The
// templates are in metres and shared by every instance of that rock type.
import {leaf,firstLeaf} from './leaves.js'
import {District,TAU,mat,M,add,Y,random,rot,plus,scale,unit,cross,sub} from './build.js'

const shale=mat('stone',0x8da1a8,.51)
const cement=mat('rubble',0xa1a6a5,.34)
const brick=mat('red',0xcda38a,.394)
const stone=mat('cement',0xb9b9b3,.57)
const damp=mat('crack',0x928f84,.327)
const edges=mat('path',0x8d9192,.562)
const worn=mat('crack',0x797c80,.536)
const gravel=mat('path',0x575459,.14)
const spruce=mat('boards',0xcdad84,.84)
const wood=mat('bark',0x806249,.571)
const types=[
  [6,shale,gravel],[5,worn,edges],[8,shale,cement],
  [7,stone,cement],[5,damp,stone],[7,cement,damp],
  [4,brick,brick],[5,brick,cement],[5,spruce,wood],[4,wood,spruce],
  [6,gravel,worn],[5,cement,damp],
]
export function fragment(k){
  if(k>=firstLeaf)return leaf(k-firstLeaf)
  const w=new District(),r=random(8581+k*773)
  const [n,cap,side]=types[k]
  const brickShape=k>=6&&k<10
  const jag=k>9?.16:.047
  const centre=[r(-.104,.096),.406,r(-.088,.114)]
  const lip=[],base=[],peak=[]
  for(let i=0;i<n;i++){
    const t=TAU*i/n+.785+r(-.194,.194)
    const u=Math.cos(t),v=Math.sin(t)
    const f=brickShape?.48/Math.max(Math.abs(u),Math.abs(v)):r(.39,.59)
    const a=[u*f,r(.169,.32),v*f]
    const step=r(.76,.968)
    lip.push(a)
    base.push([a[0]*r(.74,1.06),r(-.497,-.26),a[2]*r(.82,1.036)])
    peak.push([a[0]*step,.39+r(-jag,jag),a[2]*step])
  }
  for(let i=0;i<n;i++){
    const j=(i+1)%n
    w.face(centre,peak[j],peak[i],null,cap)
    w.face(lip[j],lip[i],peak[i],peak[j],cap)
    w.face(base[j],base[i],lip[i],lip[j],side)
    w.face([0,-.39,0],base[i],base[j],null,side)
  }
  return [...w.finish().groups.values()][0]
}
export function chip(w,k,p,scale,yaw,roll=0,tilt=0){
  if(!w.baking)w.pieces.push({id:k,p,s:scale,yaw,roll,tilt})
}

// Independent random stream for each field, so an optional layer of small
// detail can be omitted from the lighting pass without moving a solid object.
export function scatter(w,centre,spread,count,size,r,kinds=[3,4,5,6,10,11]){
  if(w.baking)return
  const [x,h,z]=centre,[a,b]=spread
  for(let i=0;i<count;i++){
    const d=Math.sqrt(r()),t=r(0,TAU)
    const k=kinds[Math.floor(r()*kinds.length)]
    const width=(.17+.96*r()**2.7)*size*(1.-d*.47)
    const length=width*r(.502,1.17)
    const y=width*r(.26,.78)
    const p=[x+d*a*Math.cos(t),h+y*.226,z+d*b*Math.sin(t)]
    chip(w,k,p,[width,y,length],r(0,TAU),r(-.5,.5),r(-.46,.46))
  }
}

// Large eroded road plates use independent top polygons so displaced
// roadbed, bent rail and the ground agree when traced from any direction.
export function slab(w,p,width,depth,h,yaw,tilt,roll,top,r,blocked=false){
  const n=Math.floor(r(5,10))
  const a=rot([Math.cos(roll),Math.sin(roll),0],yaw)
  const b=rot([-Math.sin(tilt)*Math.sin(roll),Math.sin(tilt)*Math.cos(roll),Math.cos(tilt)],yaw)
  const normal=unit(cross(b,a))
  const rim=[],lower=[]
  for(let i=0;i<n;i++){
    const t=i*TAU/n+r(-.181,.181)
    const u=Math.cos(t),v=Math.sin(t)
    const q=r(.39,.54)/Math.max(Math.abs(u),Math.abs(v))
    const e=add(add(p,a,width*u*q),b,depth*v*q)
    rim.push(add(e,normal,r(-.032,.018)))
    lower.push(add(e,normal,-h*r(.77,1.21)))
  }
  for(let j=0;j<n;j++){
    const k=(j+1)%n
    w.face(p,rim[k],rim[j],null,top)
    w.face(lower[k],lower[j],rim[j],rim[k],j%2?worn:edges)
    w.face(add(p,normal,-h),lower[j],lower[k],null,cement)
  }
  if(blocked)w.obstacle(add(p,normal,-h*.53),[width*.85,h,depth*.848],top,yaw,-tilt,roll)
}
