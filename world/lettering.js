import {add,scale,rot,sub,plus,X,Y,Z,PI,mat,finishes,M,steel,tar,random} from './build.js'
import ink from './print.js'
import {bills} from './bills.js'

// A mask can also follow a pressed or tapering skin. Positions run left
// to right and bottom to top as in the flat enamel-sign pass.
export function stencil(w,id,n,m,surface){
  if(w.baking)return
  const [x,y,s,t]=ink[id]
  const paint={...M.grime,layer:44,pass:'letters'}
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){
    const cells=[[i/n,j/m],[(i+1)/n,j/m],[(i+1)/n,(j+1)/m],[i/n,(j+1)/m]]
    w.face(...cells.map(([a,b])=>surface(a,b)),paint,0,cells.map(([a,b])=>[x+s*a,y+t*(1.-b)]))
  }
}

// Keep the text on a physical surface. Tilt rotates a sheet about local X.
// A negative quarter turn lays a page face up, with its top toward local -Z.
export function lettering(w){
  if(w.baking)return
  for(const {id,p,w:width,h,yaw,kind,tilt,roll} of w.words){
    const label=ink[id]||bills[id]
    if(!label)throw Error('Unpacked sign '+id)
    const [x,y,s,t,page]=label
    const u=rot([Math.cos(roll),Math.sin(roll)*Math.cos(tilt),Math.sin(roll)*Math.sin(tilt)],yaw)
    const v=rot([-Math.sin(roll),Math.cos(roll)*Math.cos(tilt),Math.cos(roll)*Math.sin(tilt)],yaw)
    const m={...M.grime,layer:kind==='stop'?finishes.STOP:kind==='paint'?44:kind==='paper'?45:46,pass:'letters'}
    if(page!==undefined){
      m.layer=finishes.BILL
      const finish=kind==='paint'?0:kind==='paper'?1:kind==='latent'?3:kind==='timer'?4:2
      m.t=[page,finish,0]
    }
    const a=add(add(p,u,-width*.5),v,-h*.5)
    w.detail(Math.max(width,h)>.88?110:28,()=>{
      w.rect(a,scale(u,width),scale(v,h),m,0,[[x,y+t],[x+s,y+t],[x+s,y],[x,y]])
    })
  }
}
const iron=mat('plate',0x56514b)
export function shingle(f,id,x,y,width,height){
  for(let j of [-1,1]){
    f.box([x,y+j*.39*height,1.42],[.127,.113,2.95],iron)
    f.box([x,y+j*.39*height,.284],[.305,.428,.091],steel)
    f.beam([x,y+j*.39*height+j*.858,.25],[x,y+j*.39*height,1.37],.083,.087,iron,X)
  }
  f.box([x,y,2.295],[.346,height+.123,width+.139],M.rust)
  for(let i of [-1,1]){
    f.box([x+i*.177,y,2.295],[.042,height+.059,width+.082],steel)
    f.sign(id,[x+i*.203,y,2.295],width,height,i*PI/2)
    for(let j=0;j<11;j++){
      const a=[x+i*.192,y-height*.47+height*.094*j,2.295+width*.545]
      f.tube(a,add(a,X,i*.062),.025,tar,5,.02,true)
    }
  }
  f.cable([x,y+height*.445,2.52],[x+.656,y+height*.666,.314],.967,.03,tar)
}
export function wayfinding(w,lots){
  for(const [name,id,x,y,width,h] of [
    ['diner','eat',5.86,6.314,1.167,5.4],['hotel','rooms',5.629,9.43,1.853,8.64],
    ['pharmacy','rx',-6.66,5.21,1.904,1.904],['radio','freq',5.881,6.417,1.186,5.47],
    ['cinema','film',-8.373,8.83,1.937,8.91],['hospital','rx',7.173,6.107,2.24,2.24]
  ])shingle(lots[name].w,id,x,y,width,h)
  const r=random(218)
  for(const [k,lot] of Object.entries(lots)){
    const f=lot.w
    const u=lot.door
    for(let j=0;j<6;j++){
      const x=u+1.326+j*.435
      if(r()<.4)continue
      const id=['lost','safety','poster','note2'][Math.floor(r()*4)]
      f.sign(id,[x,r(.419,.664),.213+j*.003],.418,.575,0,'paper',0,r(-.14,.14))
    }
    const tag=({hospital:'triage',pharmacy:'rx',hotel:'gone',radio:'listen',club:'cash',cinema:'cash',
      diner:'alive',grocer:'flood',laundry:'notide',quay:'dock',store:'logistics',bank:'count',harbor:'outer'})[k]
    if(tag)f.sign(tag,[u-1.953,.542,.214],tag==='rx'?.636:1.076,tag==='rx'?.636:.461,0,'sign',0,.087)
  }
  for(const [name,id,x,y,wid,h] of [
    ['hotel','gone',4.47,.558,4.007,.71],['diner','safe',3.586,.5,2.316,.623],
    ['radio','signal',5.33,.506,2.692,.644],['cinema','quiet',2.317,.46,3.233,.735],
  ])lots[name].w.sign(id,[x,y,.231],wid,h,0,'paint')
}
