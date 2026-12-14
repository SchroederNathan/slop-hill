import {M,mat,add,X,Y,Z,PI,TAU,steel,tar,random,rot} from './build.js'
import {Frame} from './frame.js'
import {turf,bed,drape,tree} from './reclamation.js'
import {slab,scatter} from './fragments.js'
import {chart,furniture,letter,sheet,litter,mug,wallLamp,cream,green,board,frame,red,dark,dirty} from './objects.js'
import {fixture} from './clinic.js'
import {shelf,cashier,jar,packet,supplyPile} from './stock.js'

const pine=mat('boards',0xa07955,1.43)
const brick=mat('red',0xb5937b,.627)
const white=mat('grime',0xbfcdbb,1.342)
const teal=mat('grime',0x315354,1.417)
const floor=.152

function collapse(world,f){
  const r=random(1734)
  const x=-9.255
  f.box([x,3.744,-6.327],[.534,.183,7.814],M.rust,true)
  for(let z of [-2.497,-10.142]){
    const side=z>-6?-1:1
    for(let j=0;j<33;j++){
      const y=.222+j*.109,length=.134+r(.06,.497)+Math.pow((j-16)/16,4)*.416
      f.box([x,y,z+side*length/2],[.387,.096,length+.212],j%4===0?M.ruin:brick,false,r(-.056,.103))
    }
    for(let i=0;i<28;i++){
      const p=[x+r(-.776,1.412),0,z+side*r(-.082,2.12)]
      p[1]=(p[0]>-9.45?floor:0)+r(.041,.171)
      f.box(p,[.114,.109,.322],i%3?M.red:brick,false,r(-2.6,2.8))
    }
    f.cable([x,3.813,z],[x+r(-.577,.474),.299,z+side*1.413],.597,.022,tar)
    f.beam([x,3.781,z],[x+r(-.715,.093),.165,z+side*.943],.117,.139,M.plate,X)
  }
  for(let i=0;i<48;i++){
    const z=-2.473-i*.161
    f.box([x,3.701,z],[.39,r(.147,.533),.158],i%7?M.ruin:M.brick,false,r(-.029,.028))
  }
  for(const z of [-4.577,-6.898,-8.414]){
    const b=[x+r(-.3,.05),r(2.701,3.424),z+r(-.42,.324)]
    f.tube([x,3.812,z],b,.028,steel,5)
    f.tube(b,add(b,[.09,-.241,.428],1),.023,steel,5)
  }
  for(let i=0;i<25;i++){
    const p=[r(-8.64,-5.71),r(.196,.337),i%2?r(-4.576,-2.614):r(-10.082,-7.891)]
    slab(f,p,r(.226,.818),r(.384,1.13),r(.086,.149),r(-PI,PI),r(-.378,.412),r(-.21,.29),i%3?M.rubble:M.stone,r)
  }
  furniture(f,'root_cluster_01',[-8.315,-.107,-3.817],.526,.655,false)
  f.prop('root_cluster_01',[-10.636,-.312,-4.28],-.678,1.213)
  tree(f,[-10.34,-.066,-3.69],1.69,3.266,false)
  tree(f,[-11.662,-.126,-9.091],1.574,2.79,false)
  if(world.baking)return
  drape(f,[-9.054,3.984,-5.211],PI*.5,4.179,1.813,r)
  drape(f,[-9.546,5.537,-8.248],-PI*.5,3.539,3.28,r)
  for(let [x,z,u,v] of [[-8.042,-4.316,2.12,2.163],[-7.461,-9.11,1.626,1.903],
    [-4.133,-3.931,1.129,.729],[-10.889,-3.791,1.404,3.303],[-11.224,-8.52,1.51,2.186]]){
    const p=[x,x< -9.46?.017:.159,z]
    bed(f,p,[u,v],r,1.39)
    turf(f,p,u,36,r)
    scatter(world,f.at(p),[v*1.3,u*1.4],106,.208,r,[6,7,11,4])
  }
}

function shelves(w){
  for(let i=0;i<4;i++){
    const x=.642+i*2.267
    for(let j=0;j<3;j++)shelf(w,[x,floor,-3.12-j*1.169],PI*.5,4544+i*111+j*986)
    const f=new Frame(w,[x,floor,-4.278])
    f.box([-.246,1.05,0],[.039,2.09,3.389],M.paint)
    f.box([0,1.136,1.744],[.506,1.758,.088],white)
    f.sign(i%2?'notice':'safety',[0,1.312,1.801],.42,.647,0,'paper')
    f.box([0,2.165,1.046],[1.016,.337,.091],teal)
    f.sign(i%2?'pharmacy':'vitamin',[0,2.163,1.106],.955,.264)
  }
  for(let i=0;i<4;i++)shelf(w,[8.702,floor,-2.46-i*1.531],-PI/2,1329+i)
}

export function pharmacy(world,{w,door,depth}){
  collapse(world,w)
  shelves(w)
  const r=random(17837)
  const back=-depth+.259
  w.box([.376,.765,back],[17.04,1.263,.187],teal)
  w.box([.476,1.422,back+.092],[17.198,.085,.079],white)
  for(let j=0;j<6;j++)shelf(w,[-5.477+j*1.143,floor,back+.59],0,4236+j*13)
  for(let j=0;j<3;j++)furniture(w,'drawer_cabinet',[2.831+j*1.27,floor,back+.62],-.012)
  board(w,[7.657,2.522,back+.156])
  w.prop('wall_clock',[1.341,2.297,back+.145],0,1.461)
  const desk=cashier(w,[-2.82,floor,-8.154],0,5.832,teal)
  letter(desk,8,[1.519,.978,.104],.11)
  mug(desk,[.891,.979,-.143])
  for(let i=0;i<12;i++)jar(desk,[r(-1.091,.204),.973,r(-.311,.194)],r(.61,1.087),i%5)
  for(let j=0;j<6;j++)packet(desk,[2.049+j*.119,.975,-.178],r(-.23,.18),j%4,.885)
  desk.prop('medical_box',[-2.61,.976,.087],1.396,.91)
  desk.sign('rx',[-1.604,.5,.476],.529,.529)
  w.box([-2.774,3.169,-8.311],[6.184,.784,.444],green)
  w.sign('prescription',[-2.774,3.172,-8.081],4.074,.673)
  for(const x of [-5.52,-.129])w.tube([x,3.551,-8.296],[x,4.369,-8.296],.024,tar,6)
  w.box([4.844,.69,-8.979],[6.918,1.118,.754],M.boards,true)
  w.box([4.844,1.254,-8.979],[7.025,.099,.826],white)
  for(let j=0;j<6;j++)furniture(w,'cardboard_box_01',[2.341+j*1.016,1.305,-8.887],r(-.571,.597),r(.72,1.226),false)
  furniture(w,'wheelchair_01',[-3.661,floor,-6.263],-.424)
  furniture(w,'vintage_crutches_01',[-5.567,floor,-7.432],.346,1.063,false)
  furniture(w,'hand_truck',[7.816,floor,-7.825],1.918)
  supplyPile(w,[3.87,floor,-1.027],-.163,2)
  w.prop('metal_trash_can',[-.752,floor,-1.426],1.159,.837)
  w.prop('korean_public_payphone_01',[-8.941,1.168,-1.524],PI/2,.991)
  w.prop('can_rusted',[-1.841,floor,-5.61],.636,1.016)
  chart(w,[-8.987,2.123,-11.231],.805,1.24,'poster',PI/2)
  fixture(w,[-2.269,2.697,-7.917],0,true,[.467,.492,.281])
  fixture(w,[3.818,3.587,-3.518],PI*.5,true,[.379,.638,.565])
  w.light([-3.53,2.854,-2.726],[.351,.408,.404],6.742)
  w.light([.394,3.028,-8.879],[.117,.299,.323],6.452)
  w.light([-5.238,2.412,-6.96],[.312,.236,.128],4.722)
  w.light([6.06,2.43,-9.92],[.23,.197,.14],5.597)
  wallLamp(w,[door-.94,2.397,.2],[.189,.313,.223])
  for(let i=0;i<29;i++){
    const a=[r(-.731,5.49),.153,r(-6.79,-2.294)]
    if(i%3)w.prop('can_rusted',a,r(-PI,PI),r(.642,1.09))
    else packet(w,a,r(-PI,PI),i%4)
  }
  litter(w,[-3.471,.153,-5.714],[1.183,2.156],r,14)
  litter(w,[1.614,.153,-6.774],[2.787,1.413],r,28)
}
