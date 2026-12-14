import {M,mat,add,mix,plus,rot,PI,TAU,tar,steel,X,Y,Z,random} from './build.js'
import {Frame} from './frame.js'
import {chart,letter,sheet,litter,furniture,mug,board,wallLamp,lamp,frame,dirty,green,cream,dark,grey,red,rubber} from './objects.js'
import {fixture} from './clinic.js'
import {lens,desk} from './receivers.js'
import {shelf,supplyPile} from './stock.js'

const gold=mat('iron',0xdda765,.47)
const metal=mat('grime',0x536368,.538)
const teal=mat('paint',0x346562,1.43)
const rust=mat('grime',0x985631,.73)
const pine=mat('boards',0x9c7764,1.22)
const floor=.152
const reply={...M.grime,layer:64}
const phosphor={...M.grime,layer:65}

export function scope(w,p,yaw=0,s=1){
  const f=new Frame(w,p,yaw)
  const x=.39*s,h=.48*s,d=.52*s
  f.box([0,h*.51,.01],[x*2,h,d],metal)
  f.box([0,h*.51,d*.5+.012],[x*1.93,h*.914,.027],dirty)
  f.box([-x*.216,h*.506,d*.5+.03],[x*1.347,h*.854,.06],rubber)
  f.rect([-x*.838,h*.139,d*.5+.061],[x*1.232,0,0],[0,.748*h,0],phosphor,0,[[0,0],[1,0],[1,1],[0,1]])
  for(let k=0;k<3;k++){
    const a=[x*.724,h*(.22+k*.281),d*.5+.016]
    f.tube(a,add(a,Z,.073),.043*s,k===0?gold:dark,12,.047*s,true)
    f.box(add(a,[0,.027,.075],1),[.008,.026,.011],cream)
  }
  for(const side of [-1,1])for(let i=0;i<8;i++)f.box([x*side,h*.53,-d*.3+d*.087*i],[.005,.185*s,.016],rubber)
}

export function equipment(f,x,y,z,n=6,seed=873){
  const rng=random(seed)
  const a=new Frame(f,[x,y,z])
  a.box([0,.315+n*.149,0],[.824,n*.301+.602,.674],frame,true)
  a.box([0,.33+n*.149,.347],[.741,n*.302+.506,.076],rubber)
  for(let j=0;j<n;j++){
    const w=new Frame(a,[0,.224+j*.302,.412])
    w.box([0,0,0],[.727,.277,.087],j%2?metal:green)
    w.detail(23,()=>{
      for(let i=0;i<3;i++){
        let x=-.257+i*.133
        w.tube([x,-.064,.029],[x,-.064,.095],.038,tar,8,.034,true)
        w.box([x,.046,.047],[.119,.074,.029],i%2?dirty:dark)
        if(rng()>.63)w.box([x,.042,.069],[.072,.025,.019],j%3?lens():reply)
      }
      for(let i=0;i<6;i++)w.box([.205,.093-.034*i,.046],[.193,.014,.014],rubber)
    })
  }
  a.prop('vintage_spacecraft_instrument',[0,n*.298+.32,.417],0,1.314)
  for(const side of [-1,1])a.box([.388*side,n*.15+.286,.379],[.056,n*.3+.516,.084],steel)
  for(let j=0;j<3;j++)a.cable([-.28+.21*j,n*.304+.611,-.009],[.469,4.304,-.106-j*.147],.226,.025,tar)
}
function microphone(f,p){
  const w=new Frame(f,p)
  w.tube([0,0,0],[0,.039,0],.139,metal,12,.113,true)
  w.tube([0,.03,0],[0,.312,0],.018,gold)
  w.tube([0,.298,0],[0,.479,.035],.052,frame,10,.076,true)
  w.tube([0,.479,.035],[0,.524,.043],.076,frame,10,.05,true)
  for(let i=0;i<8;i++)w.tube([0,.345+.022*i,.013+i*.003],[0,.35+.022*i,.013+i*.003],.059+.0027*i,dark,10)
  w.cable([0,.019,0],[.35,.022,-.276],.009,.009,rubber)
}
function cabinet(w,door){
  const f=new Frame(w,[door+.141,floor,-6.49])
  f.box([0,.437,0],[4.582,.874,1.136],teal,true,0,6)
  f.box([0,.919,0],[4.694,.099,1.192],pine,true,0,6)
  f.box([0,.148,.587],[4.555,.097,.073],frame)
  for(let i=-2;i<=2;i++){
    f.box([i*.899,.515,.574],[.859,.556,.068],green)
    f.box([i*.899,.689,.623],[.191,.046,.046],dark)
  }
  const key=new Frame(f,[.713,.969,.136])
  key.box([0,.104,0],[.593,.206,.476],metal)
  key.box([-.007,.212,.066],[.309,.057,.336],gold)
  key.tube([0,.242,.078],[0,.483,.181],.029,gold,9,.034,true)
  key.tube([-.163,.493,.184],[.163,.493,.184],.046,red,10,.043,true)
  key.box([.214,.229,.123],[.078,.055,.076],reply)
  key.sign('beacon',[.016,.111,.244],.489,.116)
  key.signal(15,[0,.462,.169])
  key.wirelight([.163,.341,.352],15)
  scope(f,[.046,.967,-.221],.066,.93)
  microphone(f,[-.627,.97,.179])
  f.prop('vintage_radio_transceiver',[-1.298,.968,-.27],.143,.991)
  letter(f,11,[-1.529,.971,.322],-.141)
  f.prop('binoculars',[-1.929,.976,-.268],-.358,1.277)
  mug(f,[-1.961,.971,.244])
  f.prop('vintage_spacecraft_instrument',[.734,.975,-.344],0,1.247)
  f.prop('vintage_radio_transceiver',[1.771,.969,-.117],-.165,1.173)
  sheet(f,'note3',[1.373,.972,.287],-.115)
  f.box([.047,2.098,-.433],[2.162,.387,.133],dark)
  f.sign('mast',[.047,2.094,-.36],1.635,.323)
  for(const x of [-.816,.856])f.tube([x,2.234,-.451],[x,4.206,-.451],.013,tar,6)
  f.light([-.188,1.516,.228],[.043,.247,.171],1.618)
  fixture(w,[door+.113,2.974,-5.698],0,true,[.397,.562,.428])
}
function roof(world,w){
  const a=new Frame(w,[.734,17.568,-5.641])
  const top=14.92
  const at=(j,y)=>rot([0,y,1.129-y*.063],j*TAU/3)
  for(let i=0;i<3;i++){
    a.tube(at(i,0),at(i,top),.089,red,8,.051,true)
    for(let j=0;j<11;j++){
      const y=j*1.312
      a.beam(at(i,y),at(i+1,y+1.312),.067,.055,j%3===2?cream:steel)
      a.beam(at(i,y),at(i+1,y),.043,.039,j%3===2?red:frame)
    }
    a.cable(at(i,9.26),rot([0,.047,5.14],i*TAU/3),.24,.022,steel)
  }
  for(let i=0;i<8;i++)a.tube([-1.236,top-1.192+i*.19,0],[1.236,top-1.192+i*.19,0],.032,steel,6)
  a.tube([0,top-.357,0],[0,top+.558,0],.117,frame,9)
  a.tube([0,top+.54,0],[0,top+1.193,0],.261,reply,10,.106,true)
  world.aerial=w.at(a.at([0,top+.84,0]))
}
export function station(world,{w,door,depth}){
  const r=random(3163),rear=-depth+.301
  cabinet(w,door)
  roof(world,w)
  for(const side of [-1,1]){
    w.box([side*7.676,.964,-5.472],[.118,1.737,10.525],pine,false,0,5)
    w.box([side*7.532,1.738,-5.472],[.207,.091,10.525],green)
  }
  w.box([0,.982,rear],[15.449,1.684,.116],pine,false,0,5)
  w.box([0,1.799,rear+.094],[15.494,.091,.127],frame)
  chart(w,[door,2.457,rear+.139],4.012,2.651,'soundings')
  for(let i=0;i<2;i++)equipment(w,-6.932+i*.939,floor,rear+.499,6,41*i+154)
  equipment(w,-.487,floor,rear+.48,6)
  w.prop('wall_clock',[-.521,3.458,rear+.118],0,1.675)
  w.cable([-6.152,4.323,-10.302],[-4.613,1.174,-6.787],.538,.032,rubber)
  w.cable([-.419,2.632,-10.14],[-1.346,1.264,-6.756],.617,.026,rubber)
  board(w,[-7.547,2.313,-6.223],PI/2)
  for(let i=0;i<2;i++)furniture(w,'SchoolChair_01',[door-1.096+i*2.393,floor,-7.983],i?.48:-.439,.919)
  furniture(w,'painted_wooden_bench',[-7.195,floor,-2.614],PI*.5,1.482)
  w.prop('lifebuoy',[-7.436,2.354,-2.621],PI/2,1.14)
  w.prop('life_jacket',[-6.384,.818,-1.313],.635,.857)
  w.prop('rubber_boots',[-6.339,floor,-2.173],.768,1.146)
  furniture(w,'metal_trash_can',[-1.09,floor,-1.113],2.31)
  furniture(w,'sofa_03',[2.195,floor,-1.031],PI)
  furniture(w,'vintage_suitcase',[4.219,floor,-1.593],-.712,1.2)
  for(let j=0;j<2;j++){
    const x=.793+j*1.046
    w.box([x,2.038,-6.672],[.84,3.76,.235],teal,true,0,5)
  }
  w.box([4.037,3.322,-6.672],[7.254,1.669,.189],teal,true)
  w.box([6.129,1.368,-6.672],[3.042,2.486,.189],M.boards,true)
  w.sign('service',[3.412,2.937,-6.558],2.236,.499)
  w.sign('notice',[6.049,1.794,-6.562],.669,.846,0,'paper')
  equipment(w,1.114,floor,-6.037,6,953)
  equipment(w,1.963,floor,-6.037,6,933)
  for(let i=0;i<3;i++)shelf(w,[7.133,floor,-2.473-i*1.171],-PI/2,7318+i,'yard')
  desk(w,[4.495,floor,-3.844],-.052)
  scope(w,[4.015,.946,-3.993],-.023,1.046)
  w.prop('vintage_spacecraft_instrument',[4.831,.944,-3.826],-.375,1.397)
  w.prop('metal_tool_chest',[5.846,floor,-4.871],-.237,1.162)
  w.prop('SchoolChair_01',[4.713,floor,-2.699],2.715)
  w.prop('old_drill_press',[6.583,.95,rear+.926],-.435)
  desk(w,[6.273,floor,rear+1.079],-.014)
  supplyPile(w,[1.877,floor,-9.632],.088)
  furniture(w,'hand_truck',[4.543,floor,-9.681],-.27)
  w.prop('utility_box_02',[3.452,.969,rear+.16],0,1.138)
  wallLamp(w,[4.186,2.714,rear+.211])
  fixture(w,[4.491,3.178,-3.849],0,true,[.269,.477,.462])
  wallLamp(w,[door-1.211,2.344,.235],[.177,.314,.279])
  lamp(w,[-5.178,2.978,-3.116],.291,1.38,[.346,.235,.122])
  w.light([door,2.775,-9.229],[.491,.303,.156],5.332)
  w.light([4.724,2.466,-8.989],[.168,.231,.217],5.037)
  w.light([-1.611,3.022,-2.637],[.206,.375,.306],5.248)
  litter(w,[-3.361,.158,-3.929],[2.88,1.467],r,19)
  litter(w,[2.278,.156,-4.123],[1.56,1.871],r,10)
}
