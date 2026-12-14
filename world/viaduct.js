import {Frame,steps} from './frame.js'
import {M,mat,PI,TAU,X,Y,Z,plus,add,rot,steel,tar,random} from './build.js'
import {dirty,cream,grey,green,furniture,letter,chart,board,litter,wallLamp} from './objects.js'
import {lens} from './receivers.js'
import {guard} from './wharf.js'
import {trackHeight} from './access.js'
import {bed,turf,drape} from './reclamation.js'

const copper=mat('rust',0x689281,1.821)
const tile=mat('tile',0xb1ab98,1.923)
const wood=mat('boards',0xa69472)
const zinc=mat('roofing',0x536f73,3.09)
const creamBrick=mat('panel',0xbab1a5,1.872)
const lead=mat('plate',0x777869,.719)
const signal=mat('grime',0xd8a82b,1.271)
const cement=mat('cement',0x92948f,3.154)
export const stationY=trackHeight+.113
export const terminalX=side=>side<0?-119.81:121.442
export const landingX=side=>terminalX(side)-side*8.799
export const stepsFoot=-21.539
const rear=-5.74,trackZ=-.144
function shelter(q,side){
  // A V of riveted stanchions catches the canopy above both tracks.
  for(let j=-2;j<=2;j++){
    const x=j*6.724
    for(let s of [-1,1]){
      const z=s===-1?-4.872:6.354
      q.box([x,1.854,z],[.24,3.84,.21],copper,true)
      q.box([x,.214,z],[.431,.494,.387],M.stone)
      q.beam([x,2.184,z],[x,3.747,z-s*2.438],.157,.129,steel,X)
      for(let a of [-1,1])q.beam([x,2.763,z],[x+a*1.189,3.665,z],.092,.107,copper)
    }
    q.box([x,3.721,.777],[.229,.298,13.761],tar)
    for(let a of [-1,1]){
      q.beam([x,3.882,.778],[x,5.38,.778],.091,.1,steel,X)
      q.beam([x,5.351,.751],[x,3.883,.751+6.871*a],.151,.116,copper,X)
    }
  }
  const r=random(851+side),d=random(193+side)
  for(let s of [-1,1]){
    const z=.741+6.966*s
    q.box([0,3.853,z],[29.782,.427,.212],copper)
    for(let i=-9;i<=9;i++){
      const x=i*1.562
      if(i%5===-2||r()<.095)continue
      const run=[0,-1.491,s*6.946]
      q.rect([x-.77,5.391,.741],[1.54,0,0],run,zinc)
      q.beam([x-.754,5.35,.741],[x-.754,3.868,z],.066,.073,lead,X)
    }
    if(s<0){
      drape(q,[9.68,3.83,z],PI,5.971,2.281,d)
      drape(q,[-13.159,3.816,z],PI,2.852,2.393,d)
    }
  }
  q.box([0,5.434,.738],[30.174,.136,.411],steel)
  for(let x of [-7.552,3.923,10.386]){
    q.box([x,3.526,-1.3],[2.83,.12,.327],tar)
    q.box([x,3.461,-1.3],[2.614,.048,.284],x>0?dirty:lens())
    if(x<0)q.light([x,3.302,-1.31],[.186,.212,.201],6.877)
  }
  q.box([0,2.996,-.389],[5.162,.908,.194],copper)
  for(let s of [-1,1])q.box([s*1.921,3.479,-.377],[.047,.902,.064],tar)
  q.sign(side<0?'west':'pier',[0,2.993,-.273],4.039,.865)
  q.sign('railside',[0,2.995,-.51],3.729,.878,PI)
}
function platform(w,side){
  const x=terminalX(side),stair=landingX(side)
  const q=new Frame(w,[x,stationY,0]),z=(rear+trackZ)/2
  const a=stair-x,d=14.45
  q.box([0,-.297,z],[2*d,.59,trackZ-rear+.091],cement,true,0,1.56)
  q.box([0,-.041,z],[2*d-.036,.087,trackZ-rear+.121],tile)
  q.box([0,.012,-.332],[2*d,.022,.216],signal)
  for(let i=0;i<33;i++)q.box([-13.91+i*.871,.013,-.618],[.488,.019,.136],dirty)
  for(let u of [-d,d]){
    guard(q,[u,.019,rear],[u,.019,trackZ])
    q.box([u,-.721,z],[.265,.336,trackZ-rear],copper)
  }
  guard(q,[-d,.012,rear],[a-1.517,.012,rear])
  guard(q,[a+1.517,.012,rear],[d,.012,rear])
  for(let x of [-13.518,-6.773,0,6.773,13.518]){
    q.box([x,-4.071,-4.657],[.622,7.327,.581],copper,true)
    q.box([x,-7.189,-4.657],[1.316,.941,1.247],M.cement,true)
    q.box([x,-.639,z],[.486,.468,6.381],steel)
    for(let s of [-1,1])q.beam([x,-3.682,-4.657],[x+2.807*s,-.813,-4.657],.207,.262,tar)
  }
  for(let z0 of [-4.693,-2.2,-.296])q.box([0,-.672,z0],[29.18,.614,.23],copper)
  const stairs=new Frame(w,[stair,0,stepsFoot],PI)
  const n=44,depth=(rear-stepsFoot)/n
  steps(stairs,0,0,0,3.026,stationY,n,depth,lead)
  for(let k=0;k<n;k+=3){
    const y=(1+k)*stationY/n
    stairs.box([0,y+.006,-depth*k-.067],[2.974,.014,.109],signal)
    if(k%9===0&&k>3)for(let s of [-1,1])stairs.box([s*1.426,y*.47,-k*depth],[.157,y-.227,.168],copper,true)
  }
  for(let s of [-1,1]){
    const pos=1.742*s
    stairs.box([pos,2.032,.068],[.18,4.117,.177],copper,true)
    stairs.box([pos,.416,.068],[.488,.85,.492],cement)
    stairs.sign('rail',[pos,2.228,.192],.713,.728)
  }
  stairs.box([0,3.699,.127],[4.374,.839,.214],zinc)
  stairs.sign('elevated',[0,3.672,.251],4.363,.736)
  stairs.prop('metal_trash_can',[-2.348,0,.257],.53,1.164)
  stairs.prop('trashbag',[-2.977,0,.659],.291,1.391)
  shelter(q,side)
  for(let j of [-1,1]){
    const bx=j*3.217
    furniture(q,'painted_wooden_bench',[bx,.018,-4.682],0,1.578)
    q.prop('vintage_suitcase',[bx-j*1.282,.016,-4.406],-.427*j,.996)
  }
  const s=side
  const desk=new Frame(q,[s*9.682,.011,-4.31])
  desk.box([0,.519,0],[2.538,1.036,.927],green,true)
  desk.box([0,1.063,0],[2.599,.081,.992],wood)
  desk.prop('vintage_oil_lamp',[.932,1.109,.017],.674,.857)
  desk.prop('vintage_radio_transceiver',[-.794,1.108,0],.096,.911)
  if(side<0)letter(desk,20,[.117,1.107,.092],-.236)
  else desk.prop('metal_tool_chest',[.042,1.101,.047],-.25,.68)
  for(let b of [-1,1])desk.box([b*1.277,1.424,-.39],[.116,2.847,.125],steel)
  board(desk,[0,2.171,-.358],0,2.395,1.166)
  desk.prop('metal_trash_can',[1.957,0,.183],.428,1.092)
  litter(q,[1.86,.015,-2.937],[11.07,1.914],random(1411+side),36)
  for(const j of [-1,1])bed(q,[j*12.616,.012,-4.685],[1.429,.855],random(4091+side+j*12))
}
function portal(w,side){
  const u=new Frame(w,[terminalX(side)+side*29.14,0,3.492],-side*PI/2)
  const r=random(4476+side)
  // The approach disappears into collapsed masonry at the edge of town.
  u.box([0,3.552,-2.141],[18.132,7.332,6.24],M.brick,true,0,.941)
  u.box([0,10.146,-4.564],[16.312,7.079,1.862],M.rubble,true)
  for(let s of [-1,1]){
    const x=s*6.737
    u.box([x,8.783,-1.672],[4.737,10.673,6.144],creamBrick,true)
    u.box([x,13.892,-1.612],[5.126,.451,6.489],M.stone)
    u.box([x,5.587,1.422],[5.11,.394,.931],M.cement)
    u.box([x,8.132,1.469],[4.824,.247,.961],copper)
    u.box([s*8.885,8.132,1.417],[1.246,16.338,1.134],M.brick,true)
    u.box([s*8.885,16.119,1.417],[1.499,.432,1.468],M.stone)
    u.sign('stripe',[s*4.697,8.631,1.429],.557,1.757)
  }
  for(let j=0;j<17;j++){
    const t0=Math.PI*j/17,t1=Math.PI*(j+1)/17
    const p=(t,r)=>[r*Math.cos(t),9.072+r*Math.sin(t),1.323]
    u.face(p(t0,4.655),p(t1,4.655),p(t1,3.696),p(t0,3.696),M.stone)
    u.face(p(t0,3.696),p(t1,3.696),add(p(t1,3.696),Z,-4.885),add(p(t0,3.696),Z,-4.885),M.brick)
    u.face(p(t0,4.654),p(t1,4.654),[4.654*Math.cos(t1),14.1,1.32],[4.654*Math.cos(t0),14.1,1.32],creamBrick)
  }
  u.box([0,14.299,-1.778],[18.764,.425,6.89],M.cement)
  u.box([0,14.032,1.696],[6.783,.833,.339],copper)
  u.sign('elevated',[0,14.026,1.873],6.352,.765)
  u.prop('coast_land_rocks_02',[.35,7.142,-1.191],1.562,[.714,2.318,.903])
  for(let j=0;j<9;j++){
    const x=-3.762+j
    u.beam([x,7.424,-.481],[x+r(-.561,.59),r(10.34,13.282),-1.35],r(.313,.552),.491,j%3?M.boards:steel)
  }
  u.obstacle([0,9.715,1.575],[9.195,4.834,1.393],M.rubble)
  u.box([0,8.371,2.234],[7.017,.441,.298],steel)
  for(let s of [-1,1]){
    u.box([s*2.201,7.974,2.268],[.214,1.201,.28],steel)
    u.box([s*1.045,8.378,2.382],[1.627,.228,.035],cream)
    u.sign('caution',[s*2.456,9.036,2.394],2.184,.658)
  }
  drape(u,[4.227,14.349,1.665],0,6.418,6.259,random(9817))
  drape(u,[-6.527,8.424,1.951],0,4.315,6.261,random(2316))
  u.prop('coastal_cliff_02',[0,4.171,-7.05],.063,[.823,1.26,1.15])
}
export function viaduct(w){
  for(let s of [-1,1]){
    platform(w,s)
    portal(w,s)
  }
}
