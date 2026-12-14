import {M,mat,PI,TAU,steel,tar,add,plus,sub,mix,rot,X,Y,Z,random} from './build.js'
import {Frame,steps} from './frame.js'
import {furniture,wallLamp,letter,cream,dirty,rubber,red,frame,mug} from './objects.js'
import {guard,eastPath,eastStop} from './wharf.js'
import {tower,keeperHouse} from './lighthouse.js'
import {lightPoint} from './channel.js'
import {bed,turf,drape} from './reclamation.js'
import {coil,reel} from './seamanship.js'

const salt=mat('ruin',0xafaea4,4.13)
const slate=mat('stone',0x848981,3.17)
const green=mat('plate',0x315754,.713)
const ochre=mat('grime',0xdca941,.972)
const enamel=mat('plate',0xc2cdc8,1.311)
export const isle=add(lightPoint,Y,-22.698)
export const turn=48, count=104, rise=20.898/count
const angle=j=>TAU*j/turn
const polar=(i,r,y)=>rot([r,y,0],angle(i))
export const tread=(i,r=4.723)=>plus(isle,polar(i+.5,r,rise*Math.min(count,i+1)))
const inner=3.705,outer=5.746
const width=outer-inner

function spiral(a){
  const top=count*rise, end=count+turn-12
  for(let j=0;j<end;j++){
    const walking=j<count,h=walking?(j+1)*rise:top
    const m=walking?steel:M.plate
    const centre=polar(j+.5,4.726,h)
    const u=polar(j,inner,h),v=polar(j,outer,h),s=polar(j+1,outer,h),t=polar(j+1,inner,h)
    const below=p=>add(p,Y,-.111)
    a.face(u,v,s,t,m)
    a.face(below(u),below(t),below(s),below(v),m)
    for(const [p,q] of [[u,v],[v,s],[s,t],[t,u]])a.face(below(p),below(q),q,p,tar)
    a.obstacle(below(add(centre,Y,.052)),[width,.118,.718],steel,angle(j+.5))
    a.detail(53,()=>{
      if(walking)a.beam(add(u,Y,.007),add(v,Y,.007),.053,.027,j%6===0?ochre:enamel,Y)
      for(let r of [inner+.112,outer-.112]){
        const p=polar(j+.279,r,h)
        a.tube(p,add(p,Y,.017),.03,tar,6,.026,true)
      }
    })
    for(const r of [inner,outer]){
      const y=walking?h-rise:h
      const p=polar(j,r,y),q=polar(j+1,r,h)
      // Sloping stringers carry the treads through the individual landings.
      a.beam(add(p,Y,-.113),add(q,Y,-.113),.109,.175,steel,Y)
      for(const dh of [.548,1.103])a.tube(add(p,Y,dh),add(q,Y,dh),dh<1?.029:.046,dh<1?tar:green,6)
      if(j%2===0){
        a.tube(add(p,Y,-.08),add(p,Y,1.112),.053,steel,7)
        a.tube(add(p,Y,.103),add(p,Y,.209),.078,green,7)
        a.obstacle(polar(j+1,r,h+.647),[.083,1.351,r*.269],steel,angle(j+1))
      }
    }
    if(j%4===0&&j>0){
      a.beam(polar(j,2.011,h-.316),polar(j,outer,h-.316),.142,.187,green,Y)
      if(j>8)a.beam(polar(j,2.17,h-2.316),polar(j,outer-.208,h-.385),.134,.144,steel)
    }
  }
  // Reaching the gallery leaves the final twelve steps clear overhead.
  const halt=new Frame(a,[0,top,0],angle(end))
  guard(halt,[inner,0,0],[outer,0,0])
  for(let j=0;j<turn;j+=6){
    const r=polar(j,outer-.041,0)
    const h=Math.floor((end-1-j)/turn)*turn+j
    const high=Math.min(top,h*rise)-.094
    a.tube(r,add(r,Y,high),.093,steel,8)
    a.tube(r,add(r,Y,.486),.176,green,9,.158,true)
    a.tube(r,add(r,Y,.058),.223,steel,9,.219,true)
    for(let k=j;k<h;k+=turn){
      const p=add(r,Y,k*rise+1.146),q=add(r,Y,Math.min((k+turn)*rise,top)-.315)
      if(q[1]<p[1])continue
      a.tube(p,add(p,Y,.16),.121,green,8,.117,true)
      a.tube(q,add(q,Y,.161),.127,green,8,.118,true)
    }
  }
  // A raised keeper's desk on the windward side of the gallery.
  halt.box([4.708,.522,.372],[1.723,1.057,.641],green,true)
  halt.box([4.708,1.064,.372],[1.782,.072,.696],M.boards)
  halt.prop('binoculars',[4.244,1.101,.404],.284,1.318)
  halt.prop('vintage_oil_lamp',[5.368,1.102,.219],.807,.687)
  mug(halt,[5.015,1.105,.483],red)
  letter(halt,19,[4.701,1.102,.423],-.057)
  // Old brass viewfinder faces the harbour.
  const g=new Frame(a,polar(31,5.317,top),-.631)
  g.tube([0,0,0],[0,.531,0],.287,green,14,.097,true)
  g.tube([0,.52,0],[0,1.341,0],.074,steel,12)
  g.tube([0,1.183,0],[0,1.35,0],.126,ochre,12)
  for(let s of [-1,1])g.tube([s*.132,1.38,.382],[s*.132,1.548,-.112],.108,green,14,.079,true)
  g.tube([-.278,1.417,.021],[.278,1.417,.021],.096,steel,12,.091,true)
  for(let s of [-1,1]){
    g.tube([s*.132,1.529,-.088],[s*.132,1.562,-.162],.077,rubber,12,.067,true)
    g.tube([s*.132,1.391,.319],[s*.132,1.365,.414],.116,ochre,14,.111,true)
  }
}

function foundation(w,a){
  const [x,y,z]=isle
  w.box([x,y*.5-1.725,z],[26.81,y+3.45,25.424],salt,true,0,1.32)
  const r=random(38132)
  for(let i=0;i<4;i++){
    const u=new Frame(a,[0,0,0],PI*.5*i)
    const d=(i%2?13.405:12.712),b=(i%2?12.712:13.405)
    if(i!==1)guard(u,[-b+.144,.129,d-.149],[b-.144,.129,d-.149])
    else {
      guard(u,[-b+.144,.129,d-.149],[-7.033,.129,d-.149])
      guard(u,[-.473,.129,d-.149],[b-.144,.129,d-.149])
    }
    for(let k=0;k<12;k++){
      const span=b/6,off=(k-5.5)*span
      if(i===1&&off<0&&off> -7.477)continue
      u.box([off,-.16,d-.059],[span-.023,.657,.702],M.stone)
      u.box([off,-3,d-.253],[.891,6.32,1.14],M.cement)
      if(k%3===2){
        u.prop('coast_rocks_03',[off,-2.32-y,d+2.493],-.047,[.637,1.431,.402])
        u.prop('coast_land_rocks_02',[off+r(-2,1),-2.239-y,d+1.252],r(-1.16,1.73),[1.284,2.274,1.052])
      }
    }
    if(i!==1)u.prop('coastal_cliff_02',[.589,-2.969-y,d-.197],.02,[.814,.642,.687])
    if(i===0||i===2)drape(u,[1.812,-.079,d+.297],0,11.723,3.856,random(440+i))
  }
  const avenue=eastStop+3.365, end=x+13.404
  const flight=74.66, half=3.368, approach=84.121
  w.box([(end+approach)*.5,-1.785,avenue],[approach-end,3.83,half*2],slate,true)
  for(let j=0;j<6;j++){
    const length=(approach-flight)/6
    w.box([approach-(j+.5)*length,.115,avenue],[length-.017,.079,half*2],M.cement)
  }
  for(let side of [-1,1]){
    const x=avenue+side*3.25
    guard(w,[flight,.149,x],[approach,.149,x])
  }
  const gang=new Frame(w,[flight,.13,avenue],PI/2)
  const step=(flight-end)/20
  steps(gang,0,0,0,6.497,y-.13,20,step,slate)
  for(const k of [-2.474,0,2.474])gang.beam([k,-.235,0],[k,y-.423,end-flight],.319,.482,steel,X)
  for(let i=1;i<5;i++)for(let k of [-2.483,2.483])gang.tube([k,-2,-i*step*4],[k,(y-.13)*i/5-.216,-i*step*4],.173,steel,7)
  const l=new Frame(w,[84.006,.132,-151.88])
  for(const x of [-2.151,2.151])l.box([x,2.156,0],[.186,4.33,.149],steel,true)
  l.box([0,3.674,0],[4.827,1.025,.186],green)
  l.sign('keeper',[0,3.656,.103],4.35,.914)
  l.sign('whitearrow',[0,2.809,.126],1.347,.452)
}

function cottage(a){
  const w=new Frame(a,[-10.662,0,-7.976],-.109)
  w.box([0,-3.58,0],[8.69,7.15,10.445],salt)
  keeperHouse(w,[0,0,0])
  w.obstacle([0,2.622,0],[8.221,5.269,10.105],M.stucco)
  w.sign('mast',[0,3.753,5.042],2.615,.547)
  wallLamp(w,[1.095,2.753,5.077])
  w.prop('utility_box_02',[-1.451,.095,5.133],0,.834)
  w.prop('wooden_crate_02',[-2.481,.007,5.532],.262,1.33)
  w.prop('lifebuoy',[-3.476,2.164,5.121],0,1.077)
  w.prop('rubber_boots',[.992,.0,5.566],-.384)
  w.prop('metal_jerrycan',[2.792,0,5.472],.451,1.21)
  for(let x of [-3.812,3.812])w.tube([x,.149,5.197],[x,4.472,5.197],.103,steel,8)
  drape(w,[-2.607,4.473,5.309],0,3.336,2.312,random(781))
}
export function glassyPoint(w){
  const a=new Frame(w,isle)
  foundation(w,a)
  cottage(a)
  tower(a,[0,0,0],{...M.grime,layer:66})
  a.obstacle([0,10.134,0],[5.104,20.27,5.104],M.stucco)
  for(let j=0;j<12;j++){
    const p=polar(j*4,2.937,2.233)
    a.obstacle(p,[.534,4.471,1.648],M.stone,angle(j*4))
  }
  spiral(a)
  const base=new Frame(a,[0,0,0])
  base.box([0,1.428,3.269],[1.68,2.858,.263],enamel)
  base.box([0,1.324,3.433],[1.481,2.673,.152],red)
  base.tube([.489,1.144,3.455],[.489,1.144,3.59],.067,steel,10,.071,true)
  wallLamp(base,[0,3.377,3.26])
  a.sign('beacon',[0,2.112,3.516],1.334,.31)
  a.prop('life_jacket',[5.856,.734,-1.912],PI/2,1.171)
  furniture(a,'painted_wooden_bench',[9.447,0,-8.425],-.363,1.74)
  furniture(a,'painted_wooden_bench',[-7.569,0,10.667],2.825,1.57)
  furniture(a,'barrel_03',[9.734,0,9.142],.567,1.22)
  a.prop('ocean_buoy',[-9.763,0,6.37],1.088,1.008,.241)
  a.prop('portable_generator',[-8.627,0,4.822],.61,1.18)
  reel(a,[7.743,0,8.637],.386,1.021)
  coil(a,[9.189,.026,7.779],.62,1.154)
  a.tube([10.169,.093,-10.424],[10.169,11.136,-10.424],.137,steel,8,.084,true)
  a.cable([10.169,10.757,-10.424],[.56,14.612,-2.63],2.126,.039,tar)
  a.cable([10.169,9.566,-10.424],[12.365,.168,-6.745],.231,.027,tar)
  const r=random(722)
  for(const [x,z,rx,rz] of [[-6.45,5.222,3.44,1.63],[6.417,-9.127,3.77,2.334],[-1.29,-10.063,2.416,1.742],
      [10.06,8.534,3.125,2.022],[-11.424,7.864,1.763,3.743],[2.17,11.157,3.317,1.638],[8.921,-3.051,2.234,1.247]]){
    bed(a,[x,.006,z],[rx,rz],r,.42)
    turf(a,[x,0,z],Math.min(rx,rz),34,r,true)
  }
}
