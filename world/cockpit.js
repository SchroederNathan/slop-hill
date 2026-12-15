// Everything in this file is seen from inside the airframe. The local Z
// axis now points back towards the mail locker, so the instruments face us.
import {PI,Y,Z,M,mat,add,random} from './build.js'
import {Frame} from './frame.js'
import {loft,trim,rim,cap,turn} from './form.js'
import {alu,ochre,oxide,blue,floor} from './flight.js'
import {rubber,green,red,frame,dirty,cream,mug} from './objects.js'
import {lens} from './receivers.js'
import {cushion} from './upholstery.js'

const housing=mat('plate',0x333633,1.134)
const trimEdge=mat('grime',0x888780,.571)
const black=mat('grime',0x222826,.416)

export function instrument(f,x,y,r,type,angle){
  const p=[x,y,0]
  const rows=[[1.047,0],[1.041,.194],[1.012,.266],[.964,.294],[.919,.276],[.875,.17]]
    .map(([u,v])=>[u*r,v*r])
  turn(f,p,Z,rows,trimEdge,24)
  const front=add(p,Z,.185*r)
  f.tube(p,front,r*.951,rubber,16,r*.94,true)
  f.sign('cockpit'+type,add(front,Z,.001),1.716*r,1.716*r)
  const pivot=add(front,Z,.006)
  f.tube(pivot,add(pivot,Z,.009),r*.104,frame,10,r*.077,true)
  const axis=[Math.sin(angle),Math.cos(angle),0]
  f.beam(add(pivot,axis,-.227*r),add(pivot,axis,.628*r),.052*r,.004,cream)
  for(const a of [-1,1])for(const b of [-1,1]){
    const u=add(p,[a*.763,b*.763,0],r)
    f.tube(u,add(u,Z,.007),.006,alu,6,.005,true)
  }
}

function stick(f,u){
  const a=[u,.853,.616]
  f.tube([u,.793,-.029],[u,.843,.604],.031,alu,12,.026)
  turn(f,a,Z,[[.083,-.053],[.093,.014],[.081,.036],[.044,.058]],rubber,18)
  f.tube(a,add(a,Z,.064),.044,black,14,.04,true)
  for(const s of [-1,1]){
    const stem=[a,add(a,[s*.153,-.069,.014],1),add(a,[s*.217,-.057,.028],1),
      add(a,[s*.227,.001,.035],1)]
    trim(f,stem,.023,black,8)
    const handle=stem.at(-1)
    f.tube(handle,add(handle,Y,.12),.029,rubber,10,.033,true)
    for(let k=0;k<8;k++)f.tube(add(handle,Y,k*.013),add(handle,Y,k*.013+.004),.032,frame,10)
    f.tube(add(handle,Y,.121),add(handle,Y,.146),.022,red,10,.019,true)
  }
  f.tube(add(a,Z,.064),add(a,Z,.069),.027,alu,16,.025,true)
}

function dashboard(f){
  f.box([0,.609,-.175],[1.941,1.177,.347],housing,true)
  f.box([0,.37,-.067],[1.867,.73,.296],black)
  for(const s of [-1,1]){
    f.box([s*.899,.89,.027],[.071,.544,.052],trimEdge)
    for(let i=0;i<7;i++)f.box([s*.901,.665+.075*i,.062],[.031,.013,.019],rubber)
    f.box([s*.381,.371,.047],[.547,.65,.103],rubber)
    f.box([s*.354,.15,.25],[.449,.053,.33],frame)
    for(const a of [-1,1]){
      f.box([s*.352+a*.116,.229,.278],[.146,.134,.087],rubber)
      for(let i=0;i<4;i++)f.box([s*.352+a*.116,.19+i*.028,.326],[.126,.007,.014],trimEdge)
    }
  }
  const pad=rim(1.942,.094,.041,5)
  loft(f,[.072,-.039,-.283,-.418].map(z=>pad.map(([x,y])=>[x,y+1.186-.063*x*x,z])),black,{closed:true})
  cap(f,[0,1.169,.072],pad.map(([x,y])=>[x,y+1.186-.063*x*x,.072]),black,Z)
  f.box([.372,.897,-.001],[.772,.448,.041],rubber)
  const r=random(1934)
  const meters=new Frame(f,[0,0,.021])
  for(const i of [0,1])for(let j=0;j<3;j++)
    instrument(meters,.171+.206*j,1.026-i*.198,.082,(i+j)%2,r(-.647,3.761))
  for(let j=0;j<3;j++)instrument(f,-.226-.215*j,1.027,.077,j%2,r(-1.36,2.74))
  stick(f,.452)
  f.box([0,.623,.319],[.253,.253,.571],frame)
  f.box([0,.374,.389],[.22,.693,.716],housing)
  for(let h=0;h<3;h++){
    const x=(h-1)*.068
    f.box([x,.755,.364],[.026,.024,.293],rubber)
    f.beam([x,.756,.286],[x,.917,.416-.06*h],.019,.024,alu)
    f.tube([x-.029,.911,.42-.06*h],[x+.029,.911,.42-.06*h],.031,[oxide,blue,black][h],11,.031,true)
  }
  const panel=new Frame(f,[-.428,.787,.047])
  panel.box([0,0,0],[.698,.158,.079],housing)
  panel.box([-.103,.019,.045],[.242,.053,.025],black)
  for(let j=0;j<5;j++){
    const p=[-.063+.078*j,-.033,.041]
    panel.tube(p,add(p,Z,.057),.016,trimEdge,9,.016,true)
    panel.box([p[0],-.033,.099],[.018,.003,.003],rubber)
  }
  for(const s of [-1,1])panel.tube([s*.284,0,.031],[s*.284,0,.104],.057,rubber,13,.045,true)
  for(let j=0;j<4;j++)panel.box([.11+j*.037,.023,.047],[.018,.021,.02],j===0?lens():green)
  for(let j=0;j<10;j++){
    const x=.209+.06*j
    f.tube([x,.595,.051],[x,.595,.1],.019,trimEdge,9,.018,true)
    f.tube([x,.595,.101],[x,.627-.066*(j%2),.131],.007,j%3?rubber:oxide,6)
  }
  f.tube([0,1.194,-.225],[0,1.367,-.225],.117,black,16,.107,true)
  f.tube([0,1.367,-.225],[0,1.381,-.225],.069,trimEdge,16,.063,true)
}

function register(f){
  // The open clipboard sits on a folding navigation table.
  const board=new Frame(f,[-.514,.791,.586],-.043)
  board.box([0,0,0],[.689,.041,.912],M.wood,true)
  board.box([0,-.044,.433],[.706,.072,.053],trimEdge)
  const log=new Frame(board,[.056,.022,.103],-.192)
  log.box([0,.016,0],[.345,.034,.456],green)
  for(let i=0;i<9;i++)log.box([0,.033+i*.0019,0],[.318,.0018,.434],i%3?cream:dirty,false,.009*(i%4))
  log.sign('manifest',[0,.056,0],.316,.431,0,'paper',-PI/2)
  log.box([0,.068,-.19],[.134,.021,.033],alu)
  log.box([-.134,.061,-.189],[.021,.016,.033],lens())
  log.signal(30,[0,.104,0])
  const a=[-.264,.034,.311],b=[-.238,.038,.002]
  board.tube(a,b,.01,ochre,6)
  board.tube(b,add(b,Z,-.028),.01,cream,6,.002,true)
  mug(board,[-.221,.021,-.278],cream)
}

function bucket(f){
  const seat=new Frame(f,[.475,0,1.284])
  seat.box([0,.253,.039],[.433,.472,.485],housing,true)
  cushion(seat,[0,.542,.009],[.642,.174,.653],0x574836)
  cushion(seat,[0,.906,.293],[.633,.754,.142],0x746248)
  seat.obstacle([0,.829,.196],[.584,.941,.493],rubber)
  for(const a of [-1,1]){
    const x=a*.294
    const upright=[x,1.289,.342]
    seat.tube([x,.407,.237],upright,.022,alu,8)
    seat.tube([x,.517,-.241],[x,.517,.263],.024,alu,8)
    seat.tube([x,.386,.331],[x,1.27,.394],.021,rubber,8)
    seat.cable([a*.155,1.199,.383],[a*.04,.577,.407],.022,.032,black,7)
    seat.box([a*.047,.601,.421],[.061,.087,.022],trimEdge)
    seat.box([a*.327,.774,.029],[.078,.065,.406],rubber)
  }
}

export function cockpit(w){
  const f=new Frame(w,[0,floor,2.913],PI)
  dashboard(f)
  register(f)
  bucket(f)
  // A small battery light below the glare shield, trained on the log.
  f.box([-.516,1.231,.037],[.329,.047,.064],housing)
  f.box([-.518,1.203,.072],[.264,.021,.047],lens())
  f.light([-.517,1.248,.204],[.226,.126,.046],1.893)
}

