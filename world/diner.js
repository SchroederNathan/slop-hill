import {M,PI,TAU,mat,steel,tar,random,add,scale,sub,X,Y,Z} from './build.js'
import {Frame} from './frame.js'
import {furniture,dirty,cream,frame,dark,grey,green,porcelain,mug,label,red,bottle,letter,litter,sheet,chart,lamp,board} from './objects.js'
const vinyl=mat('grime',0xbe2d1c,1.83)
const nickel=mat('grime',0xc7c9bd,.482)
const chipboard=mat('boards',0x695845,1.367)
const milk=mat('cement',0xf2ebc9,1.214)
const mustard=mat('grime',0xdda43f,.761)
const pad=mat('grime',0x681d15,.662)
const height=.152

function booth(w,x,z,k,r){
  const f=new Frame(w,[x,height,z])
  for(const s of [-1,1]){
    const u=s*1.193
    f.box([u,.428,0],[.181,.837,1.887],chipboard)
    f.box([u,.65,0],[.174,1.184,1.853],pad,true)
    f.box([s*1.09,.794,0],[.173,.765,1.807],vinyl,true)
    f.tube([s*1.105,1.16,-.901],[s*1.105,1.16,.901],.11,vinyl,10,.11,true)
    f.box([s*.891,.208,0],[.556,.414,1.838],dark,true)
    f.box([s*.88,.441,0],[.497,.107,1.777],vinyl)
    f.tube([s*.65,.438,-.885],[s*.65,.438,.885],.059,vinyl,9,.059,true)
    for(const y of [.38,.495,1.196])f.tube([s*(y>1?1.002:.642),y,-.886],[s*(y>1?1.002:.642),y,.886],.012,cream,6)
    for(let j=-3;j<=3;j++)f.box([s*1.003,.818,j*.213],[.022,.69,.012],pad)
    for(let i of [-1,1])f.box([s*1.113,.75,i*.929],[.144,.977,.041],nickel)
  }
  f.box([0,.748,0],[.927,.073,1.681],nickel,true)
  f.box([0,.784,0],[.893,.028,1.639],milk)
  for(const t of [-.43,.43]){
    f.tube([0,.03,t],[0,.746,t],.057,steel)
    f.tube([0,0,t],[0,.064,t],.242,tar,11,.151,true)
  }
  f.detail(32,()=>{
    for(let i=0;i<3;i++) bottle(f,[.043*i-.127,.8,-.66+i*.045],i*2,r(.73,.972))
    f.box([.134,.901,-.643],[.212,.213,.151],nickel)
    f.box([.134,.888,-.553],[.151,.054,.02],dark)
    f.box([.134,.867,-.507],[.122,.068,.071],label)
    mug(f,[.181,.798,.365],k%2?porcelain:green)
    if(k%2===0){
      f.tube([-.147,.798,.017],[-.147,.832,.017],.109,cream,12,.158,true)
      f.tube([-.147,.83,.017],[-.147,.84,.017],.114,chipboard,12,.112,true)
    }else sheet(f,'press0',[-.128,.795,.234],.25,1.49)
  })
  lamp(f,[0,2.286,0],.274,1.907,k===0?[.578,.237,.079]:null)
}
function stool(w,x,z){
  const base=[x,height,z]
  for(const [a,b,r,m] of [[0,.052,.256,tar],[.051,.089,.189,nickel],[.081,.936,.055,frame],
      [.267,.314,.141,steel],[.884,.942,.227,nickel],[.924,1.017,.212,vinyl]]){
    w.tube(add(base,Y,a),add(base,Y,b),r,m,15,r,true)
  }
  w.obstacle(add(base,Y,.48),[.364,.989,.364],M.plate)
}
export function diner({w,door,depth}){
  const r=random(5433)
  // A strip of wall tile and dark wainscot follow the waterline through the cafe.
  for(const s of [-1,1]){
    w.box([s*7.755,.761,-depth*.5],[.09,1.23,depth-.418],chipboard)
    w.box([s*7.685,1.321,-depth*.5],[.089,.104,depth-.429],vinyl)
    w.box([s*7.685,.204,-depth*.5],[.146,.137,depth-.439],dark)
  }
  const back=-depth+.29
  w.box([-2.63,1.72,-7.477],[8.938,3.441,.227],M.paint,true,0,6)
  w.box([-2.37,2.417,-7.227],[8.638,.517,.472],nickel)
  w.box([-2.37,1.697,-7.306],[8.583,1.145,.216],M.tile)
  w.box([-2.37,3.508,-7.291],[8.602,1.567,.307],chipboard)
  w.box([-2.42,3.673,-4.927],[9.344,1.327,.841],M.red)
  w.box([-2.42,3.139,-4.938],[9.518,.164,.973],cream)
  for(let j=0;j<3;j++){
    const x=-5.462+j*2.994
    chart(w,[x,3.702,-4.473],j===1?2.424:2.172,1.001,j===1?'menu':j===0?'cafe':'menu')
    lamp(w,[x,2.672,-4.32],.215,.675,j===2?null:[.681,.347,.124])
  }
  w.box([-2.514,1.092,-4.162],[8.874,.138,.097],nickel)
  w.box([-2.516,.92,-4.156],[8.796,.112,.111],vinyl)
  for(let j=0;j<27;j++)w.box([-6.696+.325*j,.605,-4.152],[.036,.487,.058],frame)
  for(const x of [-6.162,-5.117,-1.584,-.413,.809])stool(w,x,-3.384)
  w.tube([-6.865,.428,-3.954],[1.848,.428,-3.954],.037,steel,9)
  for(let j=0;j<10;j++)w.tube([-6.79+j*.932,.428,-4.236],[-6.79+j*.932,.428,-3.951],.027,steel,7)
  w.box([-2.381,.596,-6.836],[8.504,.918,1.031],steel,true)
  w.box([-2.381,1.129,-6.836],[8.614,.144,1.081],nickel)
  for(let i=0;i<11;i++){
    const x=-6.213+i*.773
    w.box([x,.62,-6.302],[.731,.832,.063],i%3?grey:green)
    w.box([x,.886,-6.238],[.389,.047,.076],dark)
  }
  for(let x of [-6.167,-5.713]){
    w.tube([x,1.201,-6.44],[x,1.944,-6.44],.185,dirty,18,.185,true)
    w.tube([x,1.86,-6.44],[x,1.922,-6.44],.213,dark,18,.213,true)
    w.box([x,1.389,-6.217],[.056,.081,.131],tar)
    w.tube([x,1.309,-6.165],[x,1.517,-6.165],.023,steel)
  }
  for(const x of [1.004,-1.427,-6.174,-4.616]){
    mug(w,[x,1.233,-4.421],porcelain)
    bottle(w,[x+.171,1.233,-4.679],r()<.58?1:4,.892)
  }
  for(let j=0;j<7;j++)w.tube([-.694,1.234+j*.028,-4.802],[-.694,1.252+j*.028,-4.802],.111,porcelain,14,.147,true)
  w.sign('signal',[-3.373,.696,-4.078],1.211,.396,0,'paint')
  w.sign('safe',[1.916,2.996,-7.513],1.262,.398,PI/2,'paint')
  for(let j=0;j<4;j++)booth(w,6.207,-1.679-j*2.525,j,r)
  chart(w,[7.654,2.516,-4.164],2.63,1.54,'cafe',-PI/2)
  chart(w,[7.654,2.348,-7.356],1.248,1.677,'poster',-PI/2)
  furniture(w,'steel_frame_shelves_01',[3.81,.152,back+.428],0,1.25)
  furniture(w,'steel_frame_shelves_01',[2.342,.152,back+.428],0,1.25)
  furniture(w,'sofa_03',[.02,.152,back+.864],-.047)
  furniture(w,'metal_trash_can',[-7.228,.152,-5.847],1.682)
  furniture(w,'vintage_suitcase',[3.966,.152,-3.041],.167)
  board(w,[-3.281,2.06,back+.091])
  for(let j=0;j<17;j++){
    const x=r(-4.217,-1.644)
    bottle(w,[x,1.201,r(-7.169,-6.373)],Math.floor(r(0,6)),r(.741,1.158))
  }
  w.light([-3.282,2.327,-3.251],[.391,.322,.192],5.739)
  w.light([1.627,2.736,-1.179],[.499,.562,.637],7.411)
  w.light([4.704,2.932,-5.788],[.389,.254,.126],6.332)
  w.light([3.518,3.025,-10.827],[.128,.19,.237],5.371)
  w.light([-2.012,2.717,back+1.895],[.172,.114,.051],3.718)
  letter(w,5,[6.197,.95,-1.076],.088)
  w.signal(17,[6.434,height+.798+.115,-1.852])
  const rag=random(41)
  litter(w,[.218,.152,-1.921],[2.252,.879],rag,22)
  litter(w,[3.271,.152,-6.216],[1.271,2.842],rag,11)
}
