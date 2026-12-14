// Windrow is a remnant stand of shore pines and broadleaf trees. Space old
// trees apart. Saplings, broken limbs and bracken gather in the gaps.
import {M,PI,TAU,Y,X,rot,add,scale,random,mat,clamp} from './build.js'
import {fir} from './bluff.js'
import {tree} from './reclamation.js'
import {trailDistance,riseAt} from './parkland.js'
import {Frame} from './frame.js'
import {furniture} from './objects.js'
import {chip} from './fragments.js'

const wood=mat('wood',0x94826a,1.527)
const green=mat('plate',0x285845,.797)
const rust=mat('rust',0xcb843f,.714)
const shade=mat('leaves',0x94a47a,1.863)
const uv=[[.003,.997],[.997,.997],[.997,.003],[.003,.003]]
const foliage=[[37,0xa4b478],[38,0xc3a656],[39,0xe2c378],[33,0x9ab670],[34,0xbacb83]]
  .map(([layer,t])=>({...mat('leaves',t,1,'leaf'),layer}))

const point=(x,z,d=0)=>[x,riseAt(x,z)+d,z]
const clearing=(x,z)=>Math.max(Math.abs(x+109)-12.83,Math.abs(z-108)-13.14)
function grove(x,z){
  return (Math.sin(x*.267+.041*z)+.895*Math.cos(.285*z+x*.11)+1.934)*.25
}
export function pine(w,p,s,a,solid=true){
  w.plant('pine_tree_01',p,s,a)
  if(solid)w.obstacle(add(p,Y,s*3.968),[.788*s,8.032*s,.821*s],M.bark,a)
  if(w.baking){
    w.tube(p,add(p,Y,17.47*s),s*.367,M.bark,8,s*.18)
    for(let j=0;j<3;j++){
      const q=add(p,Y,(7.67+j*3.246)*s)
      w.tube(q,add(q,Y,s*5.45),s*(2.081-.237*j),shade,7,s*.493)
    }
  }
}
export function shoreTree(w,p,s,a,k=0,solid=true){
  w.plant(k?'island_tree_02':'island_tree_01',p,s,a)
  const h=k?3.39:4.968,d=(k?.272:.316)*s
  if(solid)w.obstacle(add(p,Y,h*s*.349),[d,h*s*.696,d],M.bark,a)
  if(w.baking){
    w.tube(p,add(p,Y,h*s*.775),d*.5,M.bark,7,d*.32)
    w.tube(add(p,Y,h*s*.427),add(p,Y,h*s*.936),s*1.413,shade,7,s*.592,true)
  }
}
function trees(w){
  const r=random(64922),stems=[]
  for(let i=0;i<1900;i++){
    const x=r(-151.2,-65.48),z=r(70.94,151.82)
    if(clearing(x,z)<1.293||trailDistance(x,z)<2.34)continue
    if(x>-76&&z>111&&z<134)continue
    const density=grove(x,z),radius=r(1.714,2.937)-.41*density
    if(stems.some(p=>(p.x-x)**2+(p.z-z)**2<(p.r+radius)**2))continue
    stems.push({x,z,r:radius})
    const angle=r(0,TAU),s=r(.683,1.221)*radius/2.125
    const p=point(x,z,-.151*s)
    const id=r()
    if(id<.28)fir(w,p,s,angle)
    else if(id<.57)pine(w,p,s,angle)
    else if(id<.76)tree(w,p,s*.746,angle)
    else shoreTree(w,p,s*r(.926,1.592),angle,id<.917?1:0)
    if(r()<.423){
      w.prop('root_cluster_01',point(x,z,-.172),r(0,TAU),r(.29,.56)*s,0,r(-.148,.153))
    }
    if(r()<.287)w.prop('dry_branches_medium_01',point(x+.43,z,-.058),angle,r(1.658,3.346))
  }
  // Leave a few windfalls with a hollow underneath the exposed roots.
  for(let j=0;j<88;j++){
    const x=r(-149.931,-72.106),z=r(74.292,149.264)
    if(clearing(x,z)<2.414||trailDistance(x,z)<3.817)continue
    const angle=r(0,TAU),s=r(.558,1.351)
    if(j%4===0){
      w.prop('tree_stump_01',point(x,z,-.137),angle,s)
      w.obstacle(point(x,z,.124*s),[.893*s,.415*s,1.127*s],M.bark,angle)
    }else{
      const a=rot(X,angle)
      const tilt=Math.atan((riseAt(x+a[0],z+a[2])-riseAt(x-a[0],z-a[2]))*.5)
      w.prop('dead_tree_trunk_02',point(x,z,-.111),angle,s,tilt)
      w.obstacle(point(x,z,.225*s),[s*3.651,.554*s,s*.539],M.bark,angle,0,tilt)
    }
  }
}
function tuft(w,x,z,r,h,colour){
  const p=point(x,z,-.055),a=r(0,PI)
  for(let k=0;k<2;k++){
    const t=a+k*1.591
    const u=scale(rot(X,t),h*r(1.073,1.56))
    w.rect(add(p,u,-.5),u,[r(-.121,.114),h,r(-.116,.123)],foliage[colour],0,uv)
  }
}
function forestFloor(w){
  if(w.baking)return
  const r=random(6991),small=random(91617)
  w.detail(41,()=>{
    for(let i=0;i<1587;i++){
      const x=r(-153.85,-67.23),z=r(69.41,154.31)
      const distance=trailDistance(x,z)
      if(clearing(x,z)<-.296||distance<1.412)continue
      const density=grove(x,z)
      const a=Math.floor(r(0,5))
      const spread=r(.64,2.76)
      for(let j=0;j<15;j++){
        const u=x+r(-spread,spread),v=z+r(-spread,spread)
        const t=clamp((distance-1.06)/1.749)
        if(distance<3.574&&trailDistance(u,v)<1.076)continue
        const h=r(.227,.686)*(.897+.676*density)*(.47+.53*t)
        tuft(w,u,v,r,h,r()<.76?a:0)
      }
      for(let j=0;j<3;j++){
        const u=x+r(-.853,.853),v=z+r(-.742,.741)
        const q=point(u,v,-.043)
        const a=r(0,TAU),s=r(.674,1.446)
        if(j===0)w.plant('fern_02',q,s*1.419,a)
        if(j===1&&r()>.284)w.plant('wild_rooibos_bush',q,s*1.238,a)
        if(j===2){
          w.plant('nettle_plant',q,s*2.364,a)
          if(r()<.21)w.plant('flower_gazania',point(u+.413,v,-.018),s*1.425,a)
        }
      }
    }
  })
  for(let j=0;j<2374;j++){
    const x=small(-150.331,-67.213),z=small(70.346,150.321)
    if(clearing(x,z)<-.279)continue
    const s=small(.023,.441)*(trailDistance(x,z)<1.74?.289:1.)
    if(j%6===0){
      w.prop(j%12?'dry_branches_medium_01':'bark_debris_01',point(x,z,-.012),small(0,TAU),.76+1.417*s,small(-.114,.118))
    }else{
      chip(w,j%3?10:2,point(x,z,.073*s),[s,s*small(.324,.967),s*small(.701,1.636)],small(0,TAU),small(-.534,.401),small(-.381,.348))
    }
  }
}
function signs(w){
  for(let [x,z,yaw] of [[-62.483,88.119,PI/2],[-102.347,71.183,PI],[-65.733,109.289,PI/2]]){
    const p=point(x,z)
    const f=new Frame(w,p,yaw)
    for(let s of [-1,1]){
      f.box([s*1.434,1.181,0],[.212,3.118,.195],M.bark,true)
      f.box([s*1.434,2.756,0],[.263,.179,.244],rust)
    }
    f.box([0,2.161,0],[3.836,1.048,.238],wood)
    f.sign('garden',[0,2.173,.124],3.686,.882)
    f.sign('garden',[0,2.173,-.124],3.686,.882,PI)
    f.box([0,1.123,0],[1.144,.783,.106],green)
    f.sign('safety',[0,1.116,.066],.926,.721)
    f.prop('trashbag',[1.326,0,.672],.578,1.226)
  }
  for(let [x,z,a] of [[-125.76,135.36,-.692],[-88.524,83.357,.188],[-96.586,92.616,2.543],[-132.123,114.136,-PI/2]]){
    const p=point(x,z,-.045)
    furniture(w,'painted_wooden_bench',p,a,1.776)
  }
}
export function woodland(w){
  trees(w)
  forestFloor(w)
  signs(w)
}
