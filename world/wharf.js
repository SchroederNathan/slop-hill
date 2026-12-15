import {hook,drop} from './keepsake.js'
import {midway} from './midway.js'
import {M,mat,steel,tar,PI,TAU,X,Y,Z,add,plus,mix,scale,sub,rot,len,random} from './build.js'
import {Frame,steps} from './frame.js'
import {mooring,handrail,coil,reel} from './seamanship.js'
import {lamp,wallLamp,furniture,frame,red,dirty,rubber,cream,chart,board} from './objects.js'
import {supplyPile} from './stock.js'
import {cutX,wallZ,tide,berth} from './channel.js'
import {lens} from './receivers.js'

const damp=mat('cement',0x777570,2.382)
const coping=mat('stone',0xb4a694,3.465)
const safety=mat('grime',0xbd9335,2.911)
const plank=mat('boards',0x948677,2.719)
const green=mat('plate',0x38625b,1.433)
const rope=mat('bark',0xcdb786,.461)
const jetty=-2.777
export const eastPath=88,westPath=-98
export const pierTip=-105.662
export const quay=-80
export const eastCut=cutX+12.1,westCut=cutX-12.1
export const eastStop=-153.93
export function guard(w,a,b){
  const v=sub(b,a),n=Math.ceil(len(v)/3.2)
  const p=(j,h=0)=>add(mix(a,b,j/n),Y,h)
  for(let i=0;i<=n;i++){
    const q=p(i)
    w.tube(q,p(i,1.154),.07,tar,7,.051)
    w.tube(p(i,1.084),p(i,1.174),.084,safety,7,.077,true)
    if(i===n)continue
    w.tube(p(i,1.075),p(i+1,1.075),.048,steel,6)
    w.tube(p(i,.465),p(i+1,.465),.029,tar,5)
  }
  w.obstacle(add(mix(a,b,.5),Y,.626),[.109,1.257,len(v)],tar,Math.atan2(v[0],v[2]))
}
function oldPiles(w,x,z,r,n,axis=0){
  for(let j=0;j<n;j++){
    const p=[x+(axis?0:j)*2.861,-2.117,z+(axis?j:0)*2.861]
    const top=add(p,[r(-.206,.203),r(.863,3.175),r(-.191,.216)],1)
    w.tube(p,top,r(.181,.255),M.bark,9,r(.143,.203),true)
    if(j%4===3)w.tube(add(top,Y,-.283),add(top,Y,-.19),.211,steel,9)
  }
}
function landing(w){
  w.signal(18,add(hook,Y,.127-drop),(1<<17)|(1<<4))
  w.obstacle(add(hook,[0,-1.12,.568],1),[.165,2.424,.171],steel)
  const a=new Frame(w,[jetty,0,quay])
  const r=random(2247),length=quay-pierTip
  // The gangway joins the apron at street height. The collider runs as
  // one slab underneath individually warped and split boards.
  a.obstacle([0,-.154,-length/2],[6.376,.424,length+.036],plank)
  for(let x of [-2.864,-1.535,0,1.535,2.864])a.box([x,-.112,-length*.5],[.295,.359,length],M.wood)
  for(let j=0;j<96;j++){
    const d=length/96,z=-(.5+j)*d
    const split=r(-1.89,1.968)
    for(const [x1,x2] of [[r(-3.174,-3.116),split],[split+.023,r(3.132,3.192)]]){
      const y=r(-.016,-.006)
      a.box([(x1+x2)/2,y,z],[x2-x1,.133,d-.013],j%7===1?M.wood:plank,false,r(-.00093,.00093))
    }
    if(!(j%2))a.detail(25,()=>{
      for(const x of [-2.906,-1.512,1.509,2.926])a.tube([x,.039,z],[x,.061,z],.017,tar,5,.016,true)
    })
  }
  for(const side of [-1,1]){
    const x=3.067*side
    for(let j=0;j<=8;j++){
      const z=-.141-j*(length-.468)/8
      a.tube([x,-4.841,z],[x,.648,z],.234,M.bark,10,.217,true)
      for(const t of [.219,.517,-.674])a.tube([x,t,z],[x,t+.053,z],.232,steel,9)
      if(j%2===0)a.prop('old_tyre',[(x+.28*side),-.824,z],PI*side/2,1.513,0,.116)
      a.beam([x,-1.824,z],[x*.387,-.264,z],.183,.137,M.wood)
      a.box([x*.49,-.478,z],[3.214,.17,.239],M.boards)
    }
    guard(a,[x-.088*side,.07,-.102],[x-.088*side,.07,-length+.174])
    mooring(a,[side*2.441,.065,-20.779],PI/2,.933)
    for(let j=0;j<9;j++){
      const q=[side*3.172,-.343,-1.591-j*2.948]
      a.box(q,[.158,.636,2.746],M.boards)
    }
  }
  guard(a,[-3.089,.061,-length+.184],[3.089,.061,-length+.184])
  a.prop('lifebuoy',[2.837,.387,-8.613],-PI/2,1.1)
  a.prop('lifebuoy',[-2.856,.452,-18.953],PI/2,.928)
  a.prop('life_jacket',[2.744,.236,-9.65],-PI/2,.919)
  a.prop('rubber_boots',[1.916,.061,-10.293],.883)
  a.prop('binoculars',[2.614,.691,-6.419],.134,1.316)
  a.prop('metal_jerrycan',[1.755,.064,-7.547],.478,1.034)
  a.box([2.528,.346,-6.328],[.706,.674,1.477],green,true)
  a.box([2.528,.694,-6.328],[.718,.059,1.496],steel)
  coil(a,[-2.114,.069,-7.369],-.227,1.28)
  coil(a,[.661,.069,-21.166],.761,1.08)
  supplyPile(a,[1.958,.067,-3.11],-.142,2)
  a.prop('wooden_crate_02',[2.304,.059,-11.372],.32,1.082)
  a.prop('portable_searchlight',[2.274,.562,-11.498],-2.351,1.775)
  for(let x of [-2.578,2.578]){
    a.box([x,2.124,-1.106],[.221,4.238,.256],tar,true)
    a.tube([x,-.123,-1.106],[x,.853,-1.106],.226,steel,9,.173,true)
    a.tube([x,.544,-1.106],[x,.838,-1.106],.181,safety,9,.169)
    a.beam([x,2.418,-1.106],[x*.587,3.761,-1.106],.152,.203,steel)
  }
  a.box([0,3.758,-1.106],[5.963,.954,.232],green)
  a.sign('dock',[0,3.782,-.975],4.066,.827)
  a.sign('pier',[0,3.769,-1.24],4.23,.835,PI)
  a.light([-.083,3.228,-1.207],[.196,.246,.208],5.283)
  a.cable([-2.61,4.29,-1.081],[2.807,4.772,-18.734],1.361,.023,tar)
  a.tube([2.801,.048,-18.732],[2.801,4.966,-18.732],.106,steel,10,.084,true)
  a.tube([2.802,4.111,-18.731],[2.802,4.536,-18.731],.147,lens(),12,.144,true)
  for(const s of [-1,1])oldPiles(a,s*7.09,-28,r,4,1)
}
function apron(w){
  const r=random(4031)
  const n=64,delta=320/n
  for(let i=0;i<n;i++){
    const x=-160+delta*(i+.5)
    w.box([x,-2.063,quay-.086],[delta-.017,4.169,.506],i%4?damp:M.ruin)
    w.box([x,-.213,quay-.194],[delta-.024,.626,.598],coping)
    for(let j=0;j<2;j++){
      const p=[x-.972+j*1.771,-.924,quay-.368]
      w.box(p,[.256,2.149,.322],M.boards)
      if(j===0)w.prop('old_tyre',add(p,[0,-.197,-.316],1),0,r(1.532,2.13),r(-2.,2.))
    }
    const near=[eastPath,westPath,jetty,midway.gate].some(p=>Math.abs(x-p)<6.8)
    if(!near){
      w.box([x,.093,quay+.141],[delta-.027,.184,.376],steel,true)
      if(i%5===0)mooring(w,[x,0,quay+.836],0,1.118)
      if(i%7===0)w.prop('lifebuoy',[x,.484,quay+.369],0,.994)
    }
  }
  for(let [a,b] of [[-160,westPath-3.917],[westPath+3.917,jetty-3.077],[jetty+3.077,eastPath-3.919],[eastPath+3.919,midway.gate-midway.opening/2],[midway.gate+midway.opening/2,160]])
    guard(w,[a,0,quay+.051],[b,0,quay+.051])
  for(let i=-158;i<157;i+=5.944){
    w.box([i,.011,-76.904],[4.156,.016,.147],{...safety,layer:50})
    w.box([i,.012,-70.439],[3.582,.012,.109],{...dirty,layer:50})
  }
  for(let x of [-43.1,-16.76,19.453,52.325,112.419,-126.81]){
    reel(w,[x,0,-77.7],Math.PI/2,1.036)
    coil(w,[x+1.747,.035,-77.696],.293,1.383)
    w.prop('metal_jerrycan',[x+.845,.017,-76.691],r(-2,2),.994)
  }
}
function seaWall(w,x1,x2,z,r){
  const length=x2-x1,n=Math.ceil(length/6.4)
  const gap=length/n
  w.box([(x1+x2)*.5,-1.691,z],[length,3.603,7.843],damp,true,0,1.75)
  for(let i=0;i<n;i++){
    const x=x1+(i+.5)*gap
    w.box([x,.134,z],[gap-.032,.086,7.851],coping)
    w.box([x,.238,z-3.646],[gap-.031,.45,.488],M.cement,true)
    w.box([x,.36,z-3.646],[gap-.03,.23,.676],M.stone)
    if(i%2===0)w.prop('coast_rocks_03',[x,-2.448,z-7.619],r(-.156,.178),[.636,.927,.416])
    w.prop('coast_land_rocks_02',[x+r(-.544,.618),-1.93,z-5.331],r(-2.8,.81),r(.836,1.627))
    if(i%3===1)w.prop('coast_land_rocks_02',[x,-2.217,z+6.665],r(-.779,.61),r(1.062,1.33))
    if(i%4===2)mooring(w,[x,.182,z+2.973],.06)
    if(i%5===1)w.prop('ocean_buoy',[x+.68,.181,z-2.28],-.375,.957,-.269)
  }
  w.obstacle([(x1+x2)*.5,.141,z],[length,.068,7.805],coping)
  guard(w,[x1,.179,z-3.589],[x2,.179,z-3.589])
  guard(w,[x1,.179,z+3.739],[x2,.179,z+3.739])
  const side=x1===eastCut?1:-1
  const x=side===1?x1:x2
  guard(w,[x,.18,z-3.68],[x,.18,z+3.753])
  w.tube([x+side*2.01,.168,z],[x+side*2.01,.586,z],1.932,M.stone,14,1.651,true)
  w.obstacle([x+side*2.01,.46,z],[2.94,.728,2.939],M.stone)
  w.prop('lateral_sea_marker',[x+side*2.01,.568,z],side*.615,1.061)
  w.tube([x+side*2.01,7.798,z],[x+side*2.01,8.136,z],.223,lens(),9,.166,true)
  w.prop('lifebuoy',[x+side*6.27,.46,z+3.628],PI,.973)
}
function causeway(w,x,z1,z2){
  const length=z2-z1
  const n=Math.ceil(length/6.72)
  w.box([x,-1.842,(z1+z2)*.5],[7.833,3.944,length],damp,true,0,2)
  for(let i=0;i<n;i++){
    const z=z1+(i+.5)*length/n
    w.box([x,.103,z],[7.914,.112,length/n-.023],M.stone)
    w.box([x,.168,z],[.091,.012,2.939],{...dirty,layer:50})
    for(let side of [-1,1])w.box([x+side*3.815,-.837,z],[.451,1.964,.675],M.wood)
  }
  const outside=x<0?-1:1,edge=3.764*outside
  if(x===westPath){
    guard(w,[x+edge,.126,z1],[x+edge,.126,wallZ-1.584])
    guard(w,[x+edge,.126,wallZ+1.584],[x+edge,.126,z2])
  }else guard(w,[x+edge,.126,z1],[x+edge,.126,z2])
  guard(w,[x-edge,.126,wallZ+3.735],[x-edge,.126,z2])
  if(x===westPath)guard(w,[x-3.773,.129,z1],[x+3.921,.129,z1])
  else{
    guard(w,[x-edge,.126,z1+6.73],[x-edge,.126,wallZ-3.585])
    guard(w,[x-3.927,.126,z1],[x+3.812,.126,z1])
  }
}
export function wharf(w){
  apron(w)
  landing(w)
  const r=random(21954)
  seaWall(w,westPath+3.91,westCut,wallZ,r)
  seaWall(w,eastCut,eastPath-3.91,wallZ,r)
  causeway(w,westPath,wallZ-3.918,quay)
  causeway(w,eastPath,eastStop,quay)
  const ends=[[5.725,-111.71],[14.251,-98.456],[-46.711,-106.645],[-80.245,-138.219],[32.184,-179.137]]
  for(const [x,z] of ends)w.prop('ocean_buoy',[x,tide-1.117,z],r(-PI,PI),1.314,r(-.305,.271))
}
