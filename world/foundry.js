import {PI,TAU,mat,M,X,Y,Z,rot,tar,steel,glass,add,sub,unit,mix,scale,random} from './build.js'
import {Frame,steps} from './frame.js'
import {furniture,letter,mug,board,sheet,wallLamp,lamp,litter,cream,dirty,frame,red,rubber} from './objects.js'
import {scatter} from './fragments.js'
import {bed,drape,turf} from './reclamation.js'
import {shelf,supplyPile} from './stock.js'
import {desk} from './receivers.js'
import {kindling} from './kindling.js'

const skin=mat('red',0xcbac88,2.929)
const hot=mat('grime',0xc95326)
const yellow=mat('iron',0xf4bd48,.853)
const black=mat('plate',0x594f46)
const zinc=mat('roofing',0x65625b,2.23)
const redlead=mat('rust',0xa8755c,1.413)
const oxide=mat('iron',0x334542,1.86)
const soot=mat('grime',0x312d28)
const gutter=mat('grime',0x6f7169)
const base=9.534,depth=14.704,span=23.11

export function factoryWindow(w,p,width,h,nx,ny,r){
  const f=new Frame(w,p)
  const dx=width/nx,dy=h/ny
  for(let i=0;i<=nx;i++)f.box([-width*.5+i*dx,h*.5,.026],[i%3?.049:.118,h,.127],i%3?oxide:redlead)
  for(let i=0;i<=ny;i++)f.box([0,i*dy,.046],[width,.06,.146],oxide)
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
    const x=-width*.5+i*dx,y=j*dy
    const q=r()
    if(q>.53)f.rect([x,y,0],[dx,0,0],[0,dy,0],glass)
    else if(q>.25){
      const a=[x,y,.012],b=[x+dx,y,.012],c=[x+dx,y+dy,.012],d=[x,y+dy,.012]
      f.face(a,b,mix(b,c,r(.17,.871)),null,glass)
      f.face(d,c,mix(c,b,r(.051,.291)),mix(d,a,r(.09,.437)),glass)
    }
  }
}
function longWall(w,side){
  const f=new Frame(w,[0,0,side<0?-depth:0],side<0?PI:0)
  const r=random(side>0?1177:3397),pitch=span/4
  for(let i=0;i<=4;i++){
    const x=-span/2+i*pitch
    f.box([x,base*.5,0],[.67,base+.45,.784],skin,true,0,4)
    f.box([x,.841,.125],[.781,1.691,.826],M.stone)
    f.box([x,base,.099],[.937,.524,.946],M.stone)
    if(i===4)continue
    const centre=x+pitch*.5,len=pitch-.607
    if(i===1){
      f.box([centre,5.084,0],[len,1.063,.431],M.red,true,0,5)
      f.box([centre,4.418,.037],[len+.679,.238,.665],black)
      f.box([centre,3.934,-.083],[len,.74,.219],zinc,true)
      f.box([centre,3.502,-.083],[len,.176,.314],steel)
      f.sign('sector',[centre,5.044,.243],3.589,.827)
      for(const d of [-1,1]){
        const s=centre+d*(len*.5-.079)
        f.box([s,1.893,.067],[.208,3.845,.612],tar,true)
        f.sign('stripe',[s,1.506,.394],.2,2.782)
        f.tube([s-.318*d,0,.807],[s-.318*d,1.023,.807],.101,yellow,10,.1,true)
        f.obstacle([s-.318*d,.511,.807],[.229,1.023,.242],yellow)
      }
    }else{
      f.box([centre,2.802,0],[len,5.604,.48],skin,true,0,5)
      f.box([centre,.773,.216],[len,1.538,.12],M.stone)
      f.box([centre,3.229,.228],[len,.094,.13],redlead)
      if(i===2&&side>0){
        f.box([centre,4.437,.32],[len,.873,.18],black)
        f.sign('foundry',[centre,4.436,.431],5.021,.803)
      }
      if(i===3)f.prop('utility_box_02',[centre,1.061,.518],0,1.161)
    }
    factoryWindow(f,[centre,5.675,0],len,2.925,7,4,r)
    f.box([centre,9.061,0],[len,.899,.426],M.red,true)
    f.box([centre,5.668,.153],[len,.134,.737],M.stone)
  }
  for(const y of [8.64,9.461])f.box([0,y,.073],[span+.35,.154,.637],M.stone)
}
function architecture(w){
  longWall(w,1)
  longWall(w,-1)
  const r=random(29814)
  for(const side of [-1,1]){
    const f=new Frame(w,[side*span*.5,0,-depth*.5],side*PI*.5)
    f.box([0,base*.5,0],[depth,base,.443],M.red,true,0,4)
    for(let j=0;j<4;j++)f.box([-7.1+j*4.75,base*.5,.057],[.692,base+.2,.74],skin,true,0,4)
    f.box([0,.835,.194],[depth,1.72,.183],M.stone)
    f.box([0,base,.026],[depth+.117,.287,.711],M.cement)
    for(let j=0;j<3;j++){
      const x=j*depth/3-depth*.5
      f.face([x,base,.022],[x+3.823,base+2.22,.022],[x+depth/3,base,.022],null,skin)
    }
  }
  for(let i=0;i<3;i++){
    const z=-depth/3*i
    const a=[0,base,z],b=[0,base+2.22,z-3.822],c=[0,base,z-depth/3]
    const dir=sub(b,a)
    for(let j=0;j<6;j++){
      const x=(j/6-.5)*span
      if(i!==1||j===0||j===3||j===4)w.rect(add(a,X,x),[span/6,0,0],dir,zinc,3)
      else{
        for(let k=0;k<3;k++){
          const origin=add(a,X,x+k*span/18)
          const q=r(.091,.84)
          w.face(origin,add(origin,X,1.286),add(add(origin,X,1.286),dir,r(.132,.851)),add(origin,dir,q),zinc)
        }
      }
      w.beam(add(a,X,x),add(b,X,x),.173,.151,steel,X)
    }
    // Broken south-facing sawteeth let low light travel across the floor.
    for(let j=0;j<28;j++){
      const x=(j/28-.5)*span
      w.beam(add(c,X,x),add(b,X,x),.071,.092,oxide,X)
      if(r()>.71)w.rect(add(b,X,x),[span/28,0,0],sub(c,b),glass)
    }
    for(let p of [a,b,c])w.box(p,[span+.39,.173,.184],redlead)
    w.box([0,8.434,z],[span,.19,.21],steel)
    for(let k=0;k<20;k++){
      const x=(k/20-.5)*span
      w.beam([x,k%2?8.414:base,z],[x+span/20,k%2?base:8.414,z],.089,.071,tar)
    }
  }
  for(const x of [-5.633,6.871]){
    for(let j=0;j<=2;j++){
      const z=-.633-6.7*j
      w.box([x,.371,z],[.877,.746,.912],M.cement,true)
      w.box([x,3.713,z],[.36,7.438,.298],oxide,true)
      for(const side of [-1,1])w.box([x,3.831,z+.16*side],[.51,7.124,.109],steel)
      for(const side of [-1,1])if(j+side>=0&&j+side<=2)w.beam([x,5.64,z],[x,7.443,z+1.918*side],.178,.183,redlead,X)
      w.sign('stripe',[x,1.586,z+.229],.423,1.65)
    }
    w.box([x,7.453,-depth*.5],[.49,.463,depth],redlead)
    w.box([x,7.184,-depth*.5],[.66,.126,depth+.063],steel)
  }
  w.prop('overhead_crane',[.646,2.373,-7.061],0,1.032)
  for(const z of [-2.512,-10.754]){
    w.cable([-10.729,8.363,z],[10.923,7.688,z-.617],1.79,.046,rubber)
    w.cable([-10.421,8.516,z],[8.416,7.52,z+1.052],2.148,.032,tar)
  }
}
function loft(w){
  // Narrow rail along the pattern loft, accessible by steel stairs.
  const level=3.662
  w.box([-8.52,level-.127,-11.724],[5.303,.254,4.891],black,true,0,7)
  w.box([-6.876,level-.127,-5.03],[1.989,.254,8.751],black,true,0,6)
  steps(w,-9.203,0,-2.307,1.931,level,20,.351,redlead)
  for(const x of [-10.765,-6.157]){
    for(const z of [-9.586,-13.729])w.box([x,level*.5,z],[.229,level,.227],steel,true)
  }
  const rail=(x,z1,z2)=>{
    const count=Math.ceil((z2-z1)/1.69)
    const pt=(j,y)=>[x,level+y,z1+(z2-z1)*j/count]
    for(const y of [.516,1.083])w.tube(pt(0,y),pt(count,y),.036,yellow,7)
    for(let j=0;j<=count;j++)w.tube(pt(j,0),pt(j,1.081),.043,redlead,6)
    w.obstacle([x,level+.562,(z2+z1)*.5],[.076,1.116,z2-z1],redlead)
  }
  rail(-5.93,-14.185,-.716)
  rail(-7.839,-9.267,-.711)
  for(const z of [-2.317,-5.253,-8.191])
    w.box([-6.115,level*.5,z],[.244,level,.268],steel,true)
  for(const y of [.538,1.096])w.tube([-7.828,level+y,-.717],[-5.919,level+y,-.717],.046,yellow,7)
  w.obstacle([-6.856,level+.531,-.717],[1.947,1.106,.098],steel)
  w.sign('mill',[-5.859,level+.616,-5.809],2.813,.548,PI/2)
  w.box([-5.903,level+.623,-5.809],[.052,.6,2.951],tar)
  board(w,[-8.217,5.367,-14.262],0,2.4,1.337)
  w.prop('wall_clock',[-6.58,5.819,-14.161],0,1.335)
  desk(w,[-8.219,level,-12.724])
  letter(w,13,[-8.552,level+.796,-12.534],-.175)
  w.prop('binoculars',[-7.703,level+.792,-12.621],.27,1.325)
  mug(w,[-8.991,level+.796,-12.869])
  w.prop('SchoolChair_01',[-7.169,level,-11.819],2.745)
  shelf(w,[-10.636,level,-12.287],PI*.5,3142,'yard')
  lamp(w,[-8.237,5.794,-12.341],.341,3.734,[.577,.319,.117])
  wallLamp(w,[-9.304,2.548,-13.992])
}
function machines(w){
  const r=random(3397)
  for(let i=0;i<3;i++){
    const x=-4.543+i*1.963
    w.box([x,.499,-12.596],[1.936,.992,1.386],oxide,true,0,4)
    w.box([x,1.024,-12.596],[1.959,.138,1.476],M.wood)
    w.prop(i===0?'old_drill_press':i===1?'bench_vice_01':'drill_press_01',[x,1.1,-12.286],-.286+i*.21,i===1?1.832:1.257)
    w.prop('rusted_wheel_rim_01',[x+.65,1.099,-12.639],0,.978)
    for(let k=0;k<3;k++){
      w.box([x,.19+k*.282,-11.904],[1.644,.257,.115],k===1?steel:frame)
      w.box([x,.216+k*.282,-11.838],[.274,.045,.043],black)
    }
  }
  w.prop('sledgehammer_01',[-4.77,0,-11.647],-.492,1.113,.092)
  furniture(w,'portable_welding_cart',[-3.211,0,-9.995],.747)
  furniture(w,'old_military_compressor',[-4.431,0,-7.59],-.518,1.194)
  furniture(w,'industrial_storage_cart',[-2.577,0,-5.912],.344,1.182)
  furniture(w,'portable_generator',[-7.11,0,-5.903],-.132,1.128)
  furniture(w,'tool_cart',[6.016,0,-8.561],-.717,1.069)
  for(const x of [-4.063,-2.216,-.246])shelf(w,[x,0,-13.983],0,761+x*37,'yard')
  for(const x of [-.88,1.68,4.17]){
    w.box([x,.261,-2.435],[.742,.539,.947],M.stone,true)
    w.tube([x,.434,-2.435],[x,2.319,-2.435],.17,redlead,9)
    w.box([x,1.18,-2.283],[.764,.087,.692],tar,true)
    w.box([x,2.033,-2.189],[.916,.425,1.093],oxide,true)
    w.prop('bench_vice_01',[x,1.222,-2.221],r(-.22,.22),1.128)
    w.tube([x,1.651,-1.883],[x,1.949,-1.883],.079,frame,8,.111,true)
    w.tube([x+.111,2.044,-1.562],[x+.373,2.147,-1.531],.021,steel,6)
  }
  w.cable([-1.146,2.378,-2.573],[3.873,6.619,-.446],1.815,.047,tar)
  for(let j=0;j<4;j++){
    const z=-2.21-j*2.785
    w.box([9.124,.316,z],[2.352,.642,2.223],M.cement,true,0,3)
    for(const [a,b,r,m,t] of [[.54,1.114,.67,tar,.916],[1.108,4.573,.926,oxide,.926],[4.572,5.301,.937,redlead,.336],[5.283,8.64,.317,tar,.317]])
      w.tube([9.124,a,z],[9.124,b,z],r,m,16,t,true)
    w.obstacle([9.124,2.614,z],[1.872,4.927,1.872],M.plate)
    for(const y of [1.36,2.91,4.223])w.tube([9.124,y,z],[9.124,y+.095,z],1.012,redlead,18,.975,true)
    w.tube([9.124,1.883,z],[7.866,1.883,z],.13,frame,9)
    w.tube([7.847,1.883,z],[7.901,1.883,z],.231,hot,14,.217,true)
    w.box([8.179,3.467,z],[.089,.739,.62],cream)
    w.sign('depth'+(j+1),[8.122,3.483,z],.453,.573,-PI/2)
  }
  for(let i=0;i<4;i++)w.tube([10.689,.956+i*.389,-14.213],[10.689,.956+i*.389,-.411],.112,steel,9)
  for(let i=0;i<8;i++)w.prop('cement_bag',[7.967+(i%2)*.581,.169*Math.floor(i/2),-12.825],r(-.161,.238),1.03)
}
export function foundry(world){
  const w=new Frame(world,[-43.65,0,13.45],PI)
  architecture(w)
  loft(w)
  machines(w)
  const r=random(831)
  w.sign('west',[-2.885,3.889,.206],3.427,.67)
  w.sign('stripe',[-9.441,1.261,.297],.823,1.94)
  wallLamp(w,[-5.335,2.742,.292],[.31,.123,.032])
  w.light([-9.047,4.583,-6.82],[.239,.223,.168],6.982)
  w.light([-2.848,3.643,-11.83],[.419,.264,.102],6.083)
  w.light([4.171,2.962,-5.661],[.183,.311,.344],6.273)
  for(let x of [-3.946,.635,5.266])w.prop('hanging_industrial_lamp',[x,6.941,-4.939],0,1.178)
  kindling(w,[4.765,0,-4.884],1.02,1.78)
  w.fire([4.765,.892,-4.884],.945)
  furniture(w,'barrel_stove',[4.765,0,-4.884],1.78,1.02)
  supplyPile(w,[6.495,0,-2.238],.228,2)
  litter(w,[-9.148,3.664,-10.936],[1.186,.976],r,12)
  if(!world.baking){
    for(const [x,z,u,v] of [[-4.8,-3.683,1.84,1.63],[1.253,-5.84,1.4,.93],[3.612,-11.299,2.19,1.83],[7.784,-5.918,1.18,1.82]]){
      bed(w,[x,.012,z],[u,v],r,.84)
      turf(w,[x,.017,z],u,18,r)
      scatter(world,w.at([x,0,z]),[u*1.578,v*1.39],123,.268,r)
    }
    drape(w,[4.825,8.992,-13.961],0,6.998,4.535,r)
    drape(w,[-2.16,8.487,-4.743],0,5.458,2.561,r)
  }
  return {w,depth,door:-span/8,width:span}
}
