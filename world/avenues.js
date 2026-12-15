import {riseAt} from './parkland.js'
import {M,PI,TAU,X,Y,Z,steel,tar,add,rot,random,mat} from './build.js'
import {Frame} from './frame.js'
import {block} from './architecture.js'
import {tree,bed,turf,drape} from './reclamation.js'
import {green,dirty,rubber,red,frame,furniture} from './objects.js'
import {lens} from './receivers.js'

const paint=tint=>({...mat('grime',tint,2.13),layer:50})
export const white=paint(0xd5d5bf), gold=paint(0xf0bb4e)
const paving=mat('pave',0xc0c1b6,2.707)
const kerb=mat('cement',0xb1b3a3,2.327)
const enamel=mat('plate',0x525a54,.917)
const aged=mat('rust',0xa39781,.591)
const oxide=mat('iron',0x685643,1.114)

// [centre east, centre south, frontage, depth, upper floors, exterior, yaw].
// Gaps between rows are real lanes. The high blocks step down towards the quay.
export const rows=[
  [17.81,-55.907,15.443,15.331,3,5,PI],[36.361,-56.477,16.207,13.905,6,3,PI],
  [55.193,-56.673,17.68,14.164,4,0,PI],[76.453,-53.82,17.607,13.211,2,8,PI],
  [80.6,-17.693,16.529,16.818,3,9,0],
  [81.196,21.16,17.732,17.841,3,3,PI],[81.627,55.732,24.856,17.993,6,2,-PI/2],
  [106.463,21.472,14.446,17.594,3,5,PI],[125.892,20.718,18.83,16.094,4,6,PI],
  [108.143,56.471,26.45,18.582,3,1,PI/2],[131.49,52.714,18.6,19.925,5,9,PI],
  [49.716,51.381,14.724,10.249,2,5,PI],
  [-66.438,20.61,18.263,13.541,6,1,PI],
  [-66.549,56.14,23.421,16.889,3,3,PI/2],
  [-84.6,55.799,21.351,12.815,5,4,-PI/2],
  [-85.476,20.201,14.17,16.242,3,6,PI],
  [-45.438,102.618,22.119,17.468,4,9,PI],
  [-23.866,101.036,18.559,14.29,6,0,PI],
  [23.47,100.257,18.781,15.424,4,4,PI],[47.83,100.137,24.443,15.632,7,5,PI],
  [74.863,103.114,20.616,20.76,6,8,-PI/2],
  [-41.486,138.913,24.421,14.671,3,1,0],[39.664,139.742,23.483,16.827,6,4,0],
  [72.748,137.596,20.424,15.384,3,5,PI],
]
export function pavement(w,x,z,span,depth,yaw=0,surface=paving){
  const u=new Frame(w,[x,0,z],yaw)
  u.box([0,.022,0],[span,.247,depth],surface,true)
  const n=Math.ceil(span/1.856)
  const side=depth*.5
  u.detail(58,()=>{
    for(let i=0;i<n;i++){
      const p=span*((i+.5)/n-.5)
      u.box([p,.093,side],[span/n-.022,.146,.286],kerb)
      if(i%4===0){
        u.box([p,.006,side+.301],[.69,.009,.397],tar)
        for(let j=-2;j<=2;j++)u.box([p+j*.116,.013,side+.301],[.046,.012,.354],M.iron)
      }
    }
  })
  return u
}
function buildings(w){
  for(const [lot,[x,z,width,depth,h,k,yaw]] of rows.entries()){
    const f=block(w,x,z,width,depth,h,k,yaw,lot)
    const d=1.874+.137*(k%4)
    const p=f.at([0,0,depth*.5+d*.5-.051])
    const walkway=pavement(w,p[0],p[2],width+.703,d,yaw,(k===3||k===8)?M.cobbles:paving)
    if(k%3===0)walkway.prop('metal_trash_can',[width*.386,.148,.313],.389,1.032)
    if(k%2===0){
      walkway.prop('trashbag',[-width*.26,.143,-.354],1.463,1.184)
      walkway.prop('trashbag',[-width*.289,.144,-.356],-.361,.803)
    }
    // The public line at Exchange Square is housed in its own kiosk.
    if(k%3===1&&x!==23.47)walkway.prop('korean_public_payphone_01',[width*.337,1.024,-d*.5+.311],0,.993)
    if(k%4===2)walkway.prop('painted_wooden_bench',[-width*.309,.149,-.342],.027,1.328)
  }
}
// A continuous strip in one draw call, with gaps at the junctions.
export function road(w,centre,from,to,across,lane,skip=[],colour=white){
  const axis=across?PI*.5:0
  const f=new Frame(w,across?[0,0,centre]:[centre,0,0],axis)
  for(let end=from;end<to;end+=4.788){
    if(skip.some(c=>Math.abs(end-c)<8))continue
    f.rect([-.068,.008,end+1.369],[.136,0,0],[0,0,-2.738],colour)
    if(lane>0)for(let s of [-1,1]){
      f.rect([s*lane,.008,end+2.362],[.096,0,0],[0,0,-4.721],white)
    }
  }
}
function walk(w,x,z,yaw=0,width=12.16){
  const f=new Frame(w,[x,.012,z],yaw)
  for(let j=-7;j<=7;j++)f.rect([width*j/15-.212,0,1.396],[.424,0,0],[0,0,-2.784],white)
  f.rect([-width*.5,.001,1.825],[width,0,0],[0,0,-.197],white)
}
function wirePole(w,x,z,height=8.684){
  const y=riseAt(x,z)
  const f=new Frame(w,[x,y,z])
  f.tube([0,-.071,0],[0,height,0],.189,M.bark,8,.13,true)
  f.obstacle([0,height*.5,0],[.343,height,.343],M.bark)
  for(let y of [.224,1.141,3.226,height-1.581,height-.489])f.tube([0,y,0],[0,y+.106,0],.193,steel,8)
  for(let y of [height-.714,height-1.836]){
    f.box([0,y,.176],[2.113,.14,.164],M.boards)
    for(let s of [-1,1]){
      f.beam([0,y-.814,.176],[s*.842,y,.177],.063,.05,tar)
      f.tube([s*.852,y,.163],[s*.852,y+.282,.163],.071,green,7,.084,true)
    }
  }
  f.sign('notice',[0,1.789,.198],.293,.422,0,'paper')
  return [x,height+y,z]
}
function cables(w,path,seed){
  const r=random(seed)
  let before=null
  for(const [x,z] of path){
    const p=wirePole(w,x,z,r(8.077,10.34))
    if(before){
      for(let s of [-1,1])for(let h of [-.522,-1.644]){
        const d=[s*.853,h,.156]
        w.cable(add(before,d,1),add(p,d,1),r(.632,2.633),.023,tar,9)
      }
      w.cable(add(before,Y,-3.125),add(p,Y,-3.125),1.439,.059,tar,9)
    }
    before=p
  }
}
export function signalPole(w,p,yaw=0,k=0){
  const f=new Frame(w,p,yaw)
  f.tube([0,0,0],[0,6.755,0],.152,enamel,9,.101,true)
  f.obstacle([0,3.38,0],[.241,6.76,.241],steel)
  f.tube([0,0,0],[0,.588,0],.321,steel,9,.208,true)
  f.tube([0,5.316,0],[4.88,5.316,0],.092,enamel,8,.062,true)
  f.tube([0,6.691,0],[4.883,5.316,0],.046,tar,6)
  f.sign('stripe',[0,1.169,.159],.214,.831)
  for(let i of [0,1]){
    const t=new Frame(f,[i?4.381:0,i?4.589:3.293,i?0:.18],0)
    t.box([0,0,0],[.477,1.279,.244],aged)
    t.box([0,0,.135],[.398,1.218,.061],rubber)
    for(let j=0;j<3;j++){
      const y=(1-j)*.387
      t.tube([0,y,.124],[0,y,.203],.15,j===0&&k?lens(7):rubber,12,.143,true)
      t.box([0,y+.166,.234],[.339,.069,.234],tar)
    }
  }
}
function pavementPaint(w){
  road(w,-36.34,8.27,95.452,true,4.561,[30.72,68.515])
  road(w,36.85,-94.133,-27.1,true,4.617,[-52.07,-75.833],gold)
  road(w,36.85,27.841,144.292,true,4.643,[68.83,94.865,121.71],gold)
  road(w,84.523,-67.766,138.449,true,5.191,[-58.326,0,66.14,94.873])
  road(w,0,74.63,148.46,false,5.496,[84.52,121.02],gold)
  road(w,94.84,-67.778,82.043,false,3.71,[3.458,36.85,84.523])
  road(w,67.319,11.832,110.043,false,3.64,[36.85,84.523])
  road(w,-104.513,-67.416,56,false,4.016,[3.49,36.85])
  road(w,-71.883,-67.113,-2.693,false,4.964,[-36.34])
  walk(w,0,76.263)
  walk(w,0,91.792,PI)
  walk(w,9.699,84.517,PI/2)
  walk(w,-9.686,84.517,-PI/2)
  walk(w,94.86,45.066)
  walk(w,86.883,36.81,-PI/2,10.05)
  walk(w,36.285,-36.35,PI/2,10.204)
  signalPole(w,[-7.683,.063,76.964],0,1)
  signalPole(w,[7.933,.004,92.18],PI)
  signalPole(w,[6.684,.03,76.986],PI/2)
  signalPole(w,[-7.29,.028,92.347],-PI/2)
  signalPole(w,[88.864,0,30.999],0)
  signalPole(w,[100.913,0,42.867],PI,0)
  cables(w,[[-101.71,30.824],[-79.16,30.63],[-54.746,31.423]],72)
  cables(w,[[27.274,-27.512],[49.605,-27.86],[66.25,-29.776],[88.3,-28.51]],31)
  cables(w,[[-72.763,77.417],[-53.29,78.047],[-33.276,78.721],[-10.688,78.434],[10.811,78.166],[32.357,78.592],[61.281,76.446],[90.34,75.381]],664)
  cables(w,[[60.856,11.57],[66.37,28.634],[64.298,41.843],[62.774,56.878],[61.359,76.746]],262)
}
export function avenues(w){
  buildings(w)
  pavementPaint(w)
}
