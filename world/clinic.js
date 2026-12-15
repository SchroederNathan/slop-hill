import {M,PI,TAU,steel,tar,add,Y,mat,random,rot} from './build.js'
import {Frame} from './frame.js'
import {fabric} from './cloth.js'
import {cot} from './upholstery.js'
import {lens} from './receivers.js'
import {chart,letter,litter,board,furniture,sheet,mug,bottle,dirty,cream,red,grey,label,dark,green,frame,wallLamp} from './objects.js'

const teal=mat('paint',0x87b8aa,2.43)
const steelBlue=mat('grime',0x678f86,1.396)
const apron=mat('grime',0xced7c3,.54)
const baseboard=mat('grime',0x426358,2.117)
const steelTrim=mat('grime',0x878782,.64)
const plaster=mat('stucco',0xc7cfbd,2.7)
const white=mat('grime',0xcad2c9,1.68)
const floor=.152
function curtain(w,x,z,shade,length,drop){
  const y=2.819
  const a=[x,y,z],b=[x,y,z-2.891]
  w.tube(a,b,.022,steelTrim,6)
  for(const p of [a,b])w.tube(p,add(p,Y,1.525),.016,steelTrim,6)
  if(length<.1)return
  const left=[x,2.723,z-2.827],right=[x,2.723,z-2.827+length]
  const foot=[x+.103,.494,z-2.914]
  const edge=fabric(w,left,right,foot,[x-.056,.412+drop,right[2]-.043],shade,.058,.071,7)
  for(let j=0;j<=12;j++){
    const q=[x,y+.031,z-2.827+j*length/12]
    w.tube(q,edge(j/12,.012),.013,steel,5)
  }
}

export function fixture(w,p,a=0,lit=true,colour=[.256,.372,.408]){
  const f=new Frame(w,p,a)
  const m=lit?{...M.grime,layer:62}:dirty
  for(const x of [-.58,.58])f.tube([x,.08,0],[x,4.342-p[1],0],.009,tar,6)
  f.box([0,.059,0],[1.557,.108,.485],steelTrim)
  for(let z of [-.139,0,.139])f.tube([-.71,0,z],[.71,0,z],.044,m,9,.044,true)
  for(const s of [-1,1])f.box([s*.743,-.028,0],[.068,.066,.483],dark)
  if(lit)f.light([0,-.141,0],colour,5.83)
}

function trolley(w,p,yaw){
  const f=new Frame(w,p,yaw)
  const top=.966
  for(let x of [-.417,.417])for(let z of [-.264,.264]){
    f.tube([x,.09,z],[x,1.021,z],.024,steelTrim,6)
    f.tube([x-.032,.078,z],[x+.032,.078,z],.08,dark,10,.08,true)
  }
  for(let y of [.286,.764,top]){
    f.box([0,y,0],[.926,.034,.689],white)
    for(let z of [-.337,.336])f.box([0,y+.035,z],[.919,.068,.024],steelBlue)
  }
  f.obstacle([0,.49,0],[.93,.979,.694],white)
  f.prop('medical_box',[-.127,.985,.003],-.107,1)
  f.prop('plastic_crate_01',[.129,.307,0],.338,.893)
  bottle(f,[.331,.985,.054],0,.872,6)
  bottle(f,[.247,.985,-.139],1,.537,6)
}

function ward(w,depth){
  const r=random(547)
  const back=-depth+.267
  for(const side of [-1,1]){
    const x=side*9.816
    w.box([x,.875,-depth*.5],[.087,1.46,depth-.325],teal)
    w.box([x-.04*side,1.599,-depth*.5],[.088,.126,depth-.281],baseboard)
    w.box([x-.018*side,.229,-depth*.49],[.128,.173,depth-.26],baseboard)
  }
  w.box([0,.825,back],[19.733,1.312,.167],teal)
  w.box([0,1.479,back+.082],[19.668,.103,.064],steelBlue)
  w.box([0,.251,back+.051],[19.651,.182,.171],baseboard)
  for(let i=0;i<5;i++){
    const x=-1.721+2.381*i
    cot(w,[x,floor,back+1.491],i===1?.079:r(-.034,.047),i,r)
    w.box([x,1.602,back+.141],[1.52,.345,.169],white)
    for(let a=0;a<4;a++)w.box([x-.571+a*.347,1.621,back+.236],[.142,.146,.021],a%3===1?green:grey)
    w.box([x,2.466,back+.117],[1.628,.221,.21],steelTrim)
    w.box([x,2.42,back+.239],[1.39,.127,.071],i===3?lens():apron)
    if(i===3)w.light([x,2.37,back+.421],[.34,.173,.058],3.731)
    curtain(w,x-1.211,back+3.167,i%2?0xbbc9bf:0x6db0a8,[1.63,.67,2.48,1.211,2.37][i],i*.077)
    const u=x+.732
    w.tube([u,.159,back+.657],[u,2.386,back+.657],.016,steelTrim,6)
    w.tube([u-.211,2.342,back+.657],[u+.157,2.342,back+.657],.014,steelTrim,6)
    w.box([u-.12,2.146,back+.667],[.132,.24,.063],dirty)
    w.cable([u-.123,2.143,back+.651],[x+.31,.972,back+1.048],.329,.006,cream)
    w.tube([u,.154,back+.657],[u,.205,back+.657],.187,steel,9,.147,true)
    if(i===0||i===2)w.prop('vintage_suitcase',[x-.696,floor,back+1.644],1.321,.929)
    else w.prop('rubber_boots',[x+.491,floor,back+2.661],r(-.39,.29),.896)
  }
  fixture(w,[2.773,3.416,-9.404],0,true,[.66,.78,.787])
  fixture(w,[7.472,3.432,-8.113],PI*.5,false)
  fixture(w,[-1.674,3.211,-8.277],0,false)
  wallLamp(w,[-6.177,2.738,back+.17])
  furniture(w,'drawer_cabinet',[-7.523,floor,back+.576],.017,1.18)
  furniture(w,'drawer_cabinet',[-6.155,floor,back+.576],0,1.16)
  furniture(w,'industrial_storage_cart',[-5.713,floor,-8.273],.417,.81)
  furniture(w,'old_bed_frame',[-8.711,floor,-9.116],1.504,1)
  w.prop('vintage_crutches_01',[-9.421,floor,-10.463],1.361,1.027,-.153)
  chart(w,[-4.644,2.399,back+.116],1.156,1.497,'notice')
  board(w,[-1.714,2.113,-6.112],PI,1.441,1.096)
  trolley(w,[5.456,floor,-7.92],.24)
  litter(w,[-3.39,.153,-8.576],[1.856,1.962],r,23)
}
function station(w,x){
  w.box([x+.012,2.14,-5.868],[8.325,4.267,.234],plaster,true,0,6)
  w.box([x,.886,-5.721],[8.327,1.461,.069],teal)
  w.box([x,1.61,-5.679],[8.337,.085,.114],baseboard)
  w.box([x,2.96,-5.683],[8.322,.14,.18],baseboard)
  chart(w,[x,2.398,-5.632],2.016,.589,'casualty')
  board(w,[x-2.573,2.134,-5.615],.03,1.884,1.181)
  chart(w,[x+2.738,2.345,-5.639],.63,.931,'notice')
  w.prop('wall_clock',[x+1.716,2.13,-5.598],0,1.53)
  w.prop('vintage_crutches_01',[x+1.823,floor,-5.34],.236,1.19,.121,-.12)
  w.prop('medical_box',[x+1.251,.969,-4.453],-.052,.991)
  for(const side of [-1,1]){
    const a=x+side*1.911
    w.box([a,.528,-4.378],[1.877,.754,.837],steelBlue,true)
    w.box([a,.936,-4.378],[1.938,.061,.892],white)
    for(let j=0;j<2;j++){
      const u=a-.457+.914*j
      w.box([u,.508,-3.942],[.882,.716,.052],apron)
      w.box([u+.328,.655,-3.883],[.061,.216,.074],steel)
    }
  }
  w.prop('portable_searchlight',[x-1.868,.967,-4.443],-.49,.75)
  w.prop('can_rusted',[x-.938,.993,-4.647],-.186,.88)
  sheet(w,'press2',[x-1.106,.967,-4.133],.221)
  mug(w,[x+1.727,.968,-4.16],green)
  letter(w,7,[x+2.308,.967,-4.268],-.176)
  fixture(w,[x,3.189,-4.42],0,true,[.552,.682,.693])
  w.light([x,2.289,-3.084],[.313,.413,.423],5.776)
  w.light([x+2.457,1.977,-4.089],[.186,.117,.071],2.794)
  furniture(w,'wheelchair_01',[x-3.745,floor,-3.813],.798,1)
  w.prop('life_jacket',[x-3.63,1.436,-5.483],0,.935)
}

export function clinic({w,door,depth}){
  const r=random(26779)
  ward(w,depth)
  station(w,door)
  w.box([6.023,2.109,-5.874],[7.717,4.218,.234],plaster,true,0,5)
  w.box([6.048,.802,-5.718],[7.675,1.279,.093],teal)
  w.box([6.048,1.438,-5.652],[7.683,.083,.134],baseboard)
  w.box([1.068,3.447,-5.868],[2.34,1.804,.271],steelBlue,true)
  w.sign('rx',[1.058,3.055,-5.687],.699,.699)
  w.sign('triage',[3.414,2.339,-5.679],1.471,.774)
  for(let i=0;i<6;i++){
    const x=4.09+i*.891
    furniture(w,'SchoolChair_01',[x,floor,-5.077],r(-.086,.111))
    if(i%2===0)chart(w,[x+.218,2.395,-5.661],.686,1.024,i===0?'lost':i===2?'notice':'poster')
  }
  w.light([4.877,2.587,-2.444],[.47,.593,.684],6.42)
  furniture(w,'wheelchair_01',[2.947,floor,-3.969],-.728)
  furniture(w,'painted_wooden_bench',[7.723,floor,-1.11],PI,1.556)
  w.prop('vintage_suitcase',[6.233,floor,-1.507],-.69,.965)
  w.prop('cardboard_box_01',[5.481,floor,-1.041],.19,1.349)
  w.prop('trashbag',[4.843,floor,-1.238],.69,.871)
  trolley(w,[-1.753,floor,-1.956],1.067)
  board(w,[9.623,2.373,-2.298],-PI/2)
  w.prop('wall_clock',[9.688,2.23,-4.19],-PI/2,1.36)
  w.prop('korean_public_payphone_01',[-9.601,1.034,-3.436],PI/2,1.05)
  w.prop('metal_trash_can',[-8.959,floor,-1.296],.312,1.05)
  w.sign('evac',[-8.151,1.911,-.261],1.355,.714,PI)
  w.light([-.23,2.684,-1.295],[.464,.531,.592],6.21)
  litter(w,[2.986,floor,-3.672],[2.588,1.741],r,19)
  litter(w,[-4.112,floor,-1.902],[2.119,1.421],r,17)
}
