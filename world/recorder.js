// Bench M-4. Spools and keys use the same datum and dimensions as the
// capstans. The two different pack radii set their angular velocities.
import {District,finishes,M,mat,add,Y,Z,PI,TAU,tar,steel,random} from './build.js'
import {Frame} from './frame.js'
import {turn,cap,rim,loft,trim} from './form.js'
import {exhibits,atExhibit,reelDeck} from './north-bank.js'
import {lamp,cream,sheet,mug,dark} from './objects.js'
import {lettering} from './lettering.js'
import {worktop} from './collection.js'
import {coil} from './seamanship.js'
import {lens} from './receivers.js'
import {brass} from './postal.js'

const coat=(tint,finish=finishes.TIN)=>({...mat('plate',tint,.258),layer:finish})
const metal=coat(0xb1b4ab,finishes.NICKEL)
const chrome=coat(0xdfdbcc,finishes.NICKEL)
const plastic=coat(0x211d1c,finishes.BAKELITE)
const evergreen=coat(0x344d49)
const bronze=coat(0xa67b41,finishes.BRASS)
const ivory=coat(0xf8ecd6)
const ruby=coat(0xac291f)
const walnut=mat('wood',0x915237,.965)
const oxide=mat('grime',0x673729,.315)
const cable=mat('plate',0x1c2023,.293)
const sides=[-1,1]
const keyCount=3
export const origin=atExhibit(reelDeck,[0,.92,.049])
export const spools=sides.map((s,i)=>({p:[.208*s,.43,.068],r:i?.083:.127}))
export const meterPin=[-.324,.118,.069]
export const ivoryKey=i=>[(i-1)*.133,.074,.076]
export const telltale=i=>[(i-1)*.133,.137,.064]

function capstan(f,x,y,r=.016,h=.063){
  const p=[x,y,.019]
  turn(f,p,Z,[[1.056,0],[1.14,.011],[1.167,.022],[.919,.026],[.941,h-.012],[1.11,h-.009],[1.071,h]].map(([v,d])=>[v*r,d]),chrome,18)
  f.tube(add(p,Z,h-.002),add(p,Z,h+.003),r,metal,21,r,true)
  f.tube(add(p,Z,h),add(p,Z,h+.005),r*.439,bronze,9,r*.372,true)
}
function screw(f,x,y,z,angle){
  const p=[x,y,z],s=Math.sin(angle),c=Math.cos(angle)
  f.tube(p,add(p,Z,.004),.0052,metal,11,.0047,true)
  f.cuboid(add(p,Z,.00409),[[c,s,0],[-s,c,0],Z],[.0072,.00126,.0003],cable)
}
function plate(f,p,w,h,d,round,m){
  const rows=[[0,0],[0,d-.005],[.002,d-.002],[.006,d]].map(([edge,z])=>
    rim(w-2*edge,h-2*edge,round-edge*.87,5).map(([x,y])=>[x+p[0],y+p[1],z+p[2]]))
  loft(f,rows,m,{closed:true,span:.253})
  cap(f,add(p,Z,d),rows.at(-1),m,Z)
}
function arch(f,r0,r1,t0,t1,z0,z1,n,m){
  const pts=[]
  for(let i=0;i<=n;i++){
    const a=t0+(t1-t0)*i/n,x=Math.cos(a),y=Math.sin(a)
    pts.push([[r0*x,r0*y,z1],[r0*x,r0*y,z0],[r1*x,r1*y,z0],[r1*x,r1*y,z1]])
  }
  loft(f,pts,m,{closed:true,fold:[0,1,2,3],span:.264})
  for(const i of [0,n])f.face(...(i?pts[i].slice().reverse():pts[i]),m)
}

export function aluminium(){
  // Large rounded windows between the radial webs reveal the oxide pack.
  const f=new District(),p=[0,0,0]
  turn(f,p,Z,[[.138,-.004],[.156,-.004],[.16,-.002],[.161,.002],[.16,.005],[.158,.006],
    [.155,.005],[.142,.004],[.139,.002],[.138,-.004]],(i,j)=>j===4?chrome:metal,84)
  turn(f,p,Z,[[.024,-.004],[.062,-.004],[.065,-.002],[.065,.002],[.061,.004],[.02,.004],[.02,-.004]],metal,48)
  for(let j=0;j<3;j++){
    const t=TAU*j/3
    arch(f,.059,.143,t-.344,t+.344,-.0038,.004,11,metal)
    const pt=(a,r,z)=>[Math.cos(a)*r,Math.sin(a)*r,z]
    const a=t+.344,b=t+TAU/3-.344
    const path=[pt(a,.075,.0041),pt(a,.128,.0041),pt(a+.022,.134,.0041),pt(a+.051,.137,.0041)]
    for(let i=1;i<10;i++)path.push(pt(a+.051+(b-a-.102)*i/10,.137,.0041))
    path.push(pt(b-.051,.137,.0041),pt(b-.022,.134,.0041),pt(b,.128,.0041),pt(b,.074,.0041),pt(b-.048,.068,.0041))
    for(let k=0;k<=9;k++)path.push(pt(b-.145-(b-a-.29)*k/9,.064,.0041))
    path.push(pt(a+.044,.067,.0041))
    trim(f,path,.0024,chrome,5,true,Z)
    const p=pt(t,.041,.004)
    screw(f,p[0],p[1],p[2],t+.7)
    if(j===1)arch(f,.081,.136,t-.071,t+.071,.0043,.0048,5,ruby)
    else for(let i=0;i<12;i++){
      const r=.082+i*.00427
      const axis=[Math.cos(t),Math.sin(t),0],side=[-Math.sin(t),Math.cos(t),0]
      f.cuboid(pt(t,r,.00428),[axis,side,Z],[.00092,i%4?.011:.024,.00044],cable)
    }
  }
  f.tube([0,0,-.002],[0,0,.009],.027,plastic,24,.026,true)
  f.tube([0,0,.008],[0,0,.02],.0151,chrome,16,.0138,true)
  f.box([0,0,.022],[.042,.009,.013],plastic)
  return f.finish()
}

export function needle(){
  const w=new District()
  w.box([0,.018,0],[.0023,.074,.00163],cable)
  w.box([0,.048,.001],[.0021,.016,.001],ruby)
  w.tube([0,0,-.003],[0,0,.004],.008,brass,14,.006,true)
  return w.finish()
}
export function keycap(id){
  const f=new District()
  plate(f,[0,0,-.03],.117,.065,.044,.009,brass)
  f.sign('echoKey'+id,[0,0,.01471],.101,.0386)
  lettering(f)
  return f.finish()
}

function housing(f){
  f.box([0,.307,-.141],[.923,.607,.297],tar)
  f.obstacle([0,.319,-.124],[.979,.64,.364],steel)
  f.box([0,.624,-.126],[.919,.044,.307],walnut)
  for(let side of sides){
    f.box([side*.469,.323,-.137],[.068,.642,.365],walnut)
    f.box([side*.474,.321,.042],[.05,.61,.016],M.wood)
    f.box([side*.364,.013,-.098],[.217,.026,.231],plastic)
    f.box([side*.468,.042,-.136],[.081,.079,.392],evergreen)
    f.box([side*.468,.609,-.136],[.082,.074,.392],evergreen)
  }
  plate(f,[0,.321,.001],.867,.6,.019,.024,evergreen)
  plate(f,[0,.429,.02],.839,.361,.009,.018,plastic)
  plate(f,[0,.111,.02],.833,.166,.012,.014,metal)
  plate(f,[0,.107,.032],.413,.144,.016,.011,plastic)
  for(let k=0;k<keyCount;k++){
    const p=telltale(k)
    f.tube(add(p,Z,-.021),p,.0163,brass,18,.0157,true)
    f.tube(p,add(p,Z,.003),.0113,plastic,14,.0116,true)
  }
  const [x,y,z]=meterPin
  const centre=[x,y,.032]
  turn(f,centre,Z,[[.082,0],[.085,.009],[.084,.027],[.079,.031],[.075,.034],[.068,.032],[.066,.027],[.066,.019]],plastic,48)
  turn(f,centre,Z,[[.078,.032],[.077,.035],[.073,.035],[.072,.032]],brass,48)
  f.sign('echoDial',[x,y,z-.015],.14,.14)
  f.sign('echoReel',[.317,.143,.038],.181,.056,0,'paper',0,-.038)
  f.sign('echoLine',[0,.242,.046],.297,.0395)
  plate(f,[0,.242,.022],.324,.061,.021,.009,brass)
  for(let j=0;j<18;j++)f.box([.241+j*.0089,.072,.034],[.0044,.034,.005],plastic)
  for(const x of [-.422,.422])for(const h of [.038,.191,.371,.599])screw(f,x,h,.02,3.76*x+h*2)
}

function transport(f){
  for(const [j,{p:[x,y],r}] of spools.entries()){
    f.tube([x,y,.029],[x,y,.038],.158,metal,52,.158,true)
    f.tube([x,y,.038],[x,y,.061],r,oxide,54,r,true)
    for(let i=0;i<9;i++){
      const k=r-.0063*i
      turn(f,[x,y,.061],Z,[[k,.00031],[k-.00067,.00028]],i%3?cable:bronze,42)
    }
    const m=j===0?-1:1
    const a=[x+r*m*.842,y-r*.536,.05]
    const b=[m*.302,.211,.05]
    const c=[m*.216,.195,.05]
    const d=[m*.179,.209,.05]
    for(const [s,t] of [[a,b],[b,c],[c,d],[d,[0,.188,.05]]])f.beam(s,t,.0021,.016,oxide,Z)
    capstan(f,.289*m,.221,.016)
    capstan(f,.218*m,.211,.012)
    capstan(f,.182*m,.192,.018)
    f.tube([.383*m,.213,.029],[.383*m,.213,.072],.027,plastic,21,.025,true)
    f.tube([.383*m,.213,.071],[.383*m,.213,.074],.0175,chrome,21,.016,true)
    for(let i=0;i<14;i++){
      const a=i*.277-1.81,s=Math.sin(a),c=Math.cos(a)
      f.cuboid([.383*m+s*.036,.213+c*.036,.031],[[c,-s,0],[s,c,0],Z],[.0016,.009,.003],cream)
    }
  }
  f.box([0,.194,.059],[.253,.043,.059],plastic)
  for(let i=-1;i<=1;i++){
    f.box([i*.076,.195,.089],[.062,.035,.017],bronze)
    f.box([i*.076,.195,.097],[.053,.025,.007],cable)
    f.box([i*.076,.195,.102],[.006,.023,.003],metal)
    screw(f,i*.076+.022,.194,.101,1.17+i*.23)
  }
}

export function recordingPost(hall){
  const {origin,yaw,book}=exhibits[reelDeck]
  const a=new Frame(hall,origin,yaw)
  worktop(a,3.118,.92,1.29,evergreen)
  const f=new Frame(a,[0,.92,.049])
  a.signal(reelDeck,book)
  housing(f)
  f.detail(29,()=>transport(f),true)
  a.prop('binoculars',[.692,.921,.239],.473,1.07)
  a.prop('vintage_spacecraft_instrument',[1.166,.921,-.163],-.149,1.214)
  a.prop('rubber_boots',[1.099,.013,.066],-.749,1.044)
  coil(a,[-1.18,.925,-.182],-.35,.607,4)
  const rng=random(691)
  for(let i=0;i<4;i++)sheet(a,'echoForm'+i,[-.72,.922+i*.004,.232],rng(-.13,.36))
  mug(a,[-1.216,.92,.294])
  a.sign('echoTape',[.053,.925,.417],.547,.235,-.045,'paper',-PI/2)
  a.cable([-1.367,.958,-.463],[-.432,1.069,-.19],.06,.013,cable)
  const arm=new Frame(a,[-1.302,0,-.483])
  arm.tube([0,.82,0],[0,2.57,0],.046,evergreen,11)
  arm.tube([0,2.553,0],[1.107,2.553,.779],.032,steel,9)
  arm.beam([0,2.114,0],[.611,2.56,.434],.071,.042,tar)
  arm.tube([0,.921,0],[0,1.046,0],.076,brass,12,.065,true)
  lamp(arm,[1.107,2.121,.779],.221,.432,[.241,.166,.088])
  a.box([-1.288,1.449,-.471],[.113,.232,.116],dark)
  a.box([-1.288,1.449,-.404],[.053,.124,.031],lens())
  a.prop('plastic_crate_01',[-.728,.018,-.078],.388,1.029)
}
