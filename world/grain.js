// North Grain. An open delivery lane under eight hoppers and the old
// bagging floor beneath a row of broken north-facing clerestories.
import {M,PI,TAU,X,Z,mat,steel,tar,random} from './build.js'
import {Frame,steps} from './frame.js'
import {pane,drainpipe} from './architecture.js'
import {factoryWindow} from './foundry.js'
import {dirty,green,furniture,letter,board,sheet,lamp,litter} from './objects.js'
import {supplyPile,shelf} from './stock.js'
import {guard} from './wharf.js'
import {drum} from './beacons.js'
import {bed,drape,turf,tree} from './reclamation.js'
import {scatter} from './fragments.js'
import {lens} from './receivers.js'

const grain=mat('stucco',0xb9ad8b,5.37)
const grain2=mat('cement',0xc2bda7,4.996)
const foot=mat('ruin',0x958f82,3.318)
const umber=mat('rust',0x735541,1.421)
const lead=mat('plate',0x47606b,1.451)
const blue=mat('roofing',0x37616e,3.32)
const scale=mat('iron',0xb5a580,1.296)
const canopy=mat('roofing',0xbfa897,2.925)
const gold=mat('rust',0xe6ad4a,.842)
const brick=mat('red',0xc5aa8d,2.914)
const worn=mat('boards',0x917962,1.785)
const r=4.067,span=r*2
function bin(w,x,z,k){
  const f=new Frame(w,[x,0,z])
  const m=k%4===1?grain2:grain
  const form=(y,h,r0,r1,c)=>f.tube([0,y,0],[0,h,0],r0,c,32,r1,true)
  form(3.813,4.382,.584,.586,lead)
  form(4.381,7.163,.647,r,scale)
  form(7.164,9.386,r,r,foot)
  form(9.386,22.841,r,r,m)
  form(22.84,24.728,r+.009,r+.009,k%4===1?umber:lead)
  form(24.728,28.149,r,r,m)
  form(28.149,29.978,r,.763,canopy)
  form(29.978,30.372,.759,.618,steel)
  for(let y of [7.33,7.83,9.223,14.107,19.077,24.824,28.137])form(y,y+.109,r+.049,r+.049,steel)
  f.box([0,3.789,0],[1.487,.216,1.422],umber)
  f.box([0,3.51,0],[.769,.383,.968],blue)
  for(let s of [-1,1]){
    f.tube([.641*s,3.79,-1.15],[.641*s,3.79,1.152],.088,scale,7,.085,true)
    f.tube([.644*s,3.778,1.008],[.644*s,5.722,1.011],.054,tar,6)
    f.beam([0,3.636,0],[s*1.756,5.574,1.31*s],.171,.172,steel,Z)
  }
  const out=Math.sign(z)
  f.tube([0,4.296,out*(r+.03)],[0,28.485,out*(r+.03)],.079,steel,7)
  for(let h of [11.57,15.83,20.619,26.798])f.box([0,h,out*r],[.389,.084,.417],lead)
  if(k%3===0){
    for(let s of [-1,1])f.box([s*.496,17.675,out*(r+.494)],[.073,22.791,.077],umber)
    for(let i=0;i<56;i++)f.box([0,6.643+i*.397,out*(r+.494)],[1.029,.067,.097],steel)
    for(let j=0;j<9;j++)for(let s of [-1,1])f.box([s*.482,6.782+j*2.667,out*(r+.208)],[.079,.074,.644],lead)
  }
}
function bins(f){
  for(let i=0;i<4;i++)for(let j=0;j<2;j++)bin(f,(i-.5)*span,(j-.5)*span,2*i+j)
  f.box([span,7.152,0],[span*4+.61,.59,2*span+.529],grain2,false,0,1.68)
  for(let j=-1;j<=1;j++)for(let i=-1;i<=3;i++){
    const x=i*span,z=j*span
    f.box([x,3.492,z],[.987,7.054,1.031],foot,true,0,2.3)
    f.box([x,.657,z],[1.352,1.366,1.399],M.cement,true)
    f.box([x,6.134,z],[1.276,1.194,1.383],lead)
    f.box([x,6.682,z],[2.036,.324,1.974],steel)
    if(i!==3)f.box([x+r,6.535,z],[span-.2,.663,.916],grain2)
    if(j!==1)f.box([x,6.557,z+r],[.694,.567,span-.3],umber)
    if(j!==0){
      f.sign('stripe',[x,1.89,z+j*.527],.615,1.013,j>0?0:PI)
      f.prop('utility_box_02',[x+.472,.738,z-.29*j],PI/2,.656)
    }
  }
  for(const j of [-1,1]){
    const z=j*(span+.37)
    f.box([span,6.47,z],[4*span+.713,1.343,.192],lead)
    f.sign('grain',[span,6.48,z+j*.109],7.267,1.034,j<0?PI:0,'paint')
    for(let x of [-r,r,3*r,5*r]){
      f.box([x,5.643,z],[1.466,.148,.248],tar)
      f.box([x,5.554,z],[1.334,.044,.199],x===r?dirty:lens())
      if(x!==r)f.light([x,5.481,z],[.413,.391,.313],7.493)
      for(let side of [-1,1])f.box([x+side*1.279,.012,j*6.946],[.104,.018,9.269],{...gold,layer:50})
    }
    f.box([span,29.641,j*r],[4*span,.966,1.976],lead)
    f.box([span,30.537,j*r],[4*span,.937,1.692],canopy)
    f.box([span,31.149,j*r],[4*span,.293,2.157],steel)
    for(let n=0;n<14;n++){
      const p=-span+.7+n*2.393
      f.box([p,30.612,j*r],[.219,1.283,2.036],umber)
      f.box([p,30.001,j*r],[.344,1.687,2.413],tar)
    }
  }
  f.box([span,30.753,0],[3.711,1.832,9.736],grain2)
  f.box([span,31.737,0],[4.045,.239,10.359],blue)
  for(let k=0;k<2;k++){
    const s=k?1:-1
    f.tube([-8.78,3.567,2*s],[24.799,3.567,2*s],.139,umber,9)
    f.tube([24.788,3.562,2*s],[24.788,.123,2*s],.141,steel,9)
    f.tube([24.788,3.338,2*s],[24.788,3.481,2*s],.199,green,9,.199,true)
    for(let i=0;i<7;i++){
      const x=-7.114+i*4.772
      f.tube([x,3.581,2*s],[x,6.984,2*s],.046,tar,6)
      f.tube([x-.137,3.561,2*s],[x+.139,3.561,2*s],.179,steel,9)
    }
  }
}
function headhouse(f){
  const h=38.792
  f.box([0,.757,0],[10.272,1.536,16.402],foot,true)
  f.box([0,19.781,0],[9.546,37.883,15.915],grain2,true,0,1.54)
  f.box([0,h,0],[10.342,.386,16.931],foot)
  f.box([1.566,h+1.196,1.917],[5.632,2.43,6.111],blue)
  f.box([1.52,h+2.422,1.959],[5.933,.231,6.374],lead)
  for(let x of [-3.698,-2.561]){
    f.tube([x,h,-4.16],[x,h+3.957,-4.16],.398,steel,12,.341,true)
    f.tube([x,h+3.558,-4.16],[x,h+3.657,-4.16],.463,umber,12,.46,true)
  }
  for(let a=0;a<4;a++){
    const g=new Frame(f,[0,0,0],PI*.5*a)
    const d=a%2?4.773:7.958,half=a%2?7.957:4.772
    for(let x of [-half,0,half])g.box([x,h/2,d],[.316,h,.398],foot)
    g.box([0,h-2.589,d],[half*2,.282,.528],lead)
    g.box([0,h-4.637,d],[half*2,.327,.479],foot)
    for(let n=0;n<(a%2?8:5);n++){
      const count=a%2?8:5
      const x=((n+.5)/count*2-1)*half
      pane(g,x,h-3.511,d+.226,1.618,1.53,n*27,43)
      g.box([x,h-3.501,d+.266],[.077,1.576,.098],steel)
    }
    if(a===1)continue
    g.box([0,31.111,d+.127],[half*1.961,4.01,.318],lead)
    g.sign('grain',[0,31.167,d+.308],half*1.868,half*.37,0,'paint')
    g.sign('rosette',[0,24.709,d+.244],5.867,5.867,0,'paint')
    for(let x of [-half*.734,half*.734]){
      drainpipe(new Frame(g,[0,0,d]),x,h-5.151,.247)
      for(let y=6.756;y<19.6;y+=3.762){
        pane(g,x+.648,y,d+.189,.923,2.541,Math.floor(y*2),43)
        g.box([x+.652,y-1.35,d+.171],[1.262,.154,.428],steel)
      }
    }
    g.box([-.147,2.189,d+.249],[4.476,4.361,.364],lead)
    g.prop('rollershutter_door',[-.148,.035,d+.52],0,[3.87,1.742,.981])
    g.box([-.164,4.583,d+.59],[4.893,.373,1.466],blue)
    g.sign('caution',[2.623,1.626,d+.216],.526,.681)
  }
}
function belt(w){
  // A gallery connects the bagging shed and the top of the elevator.
  const start=[111.641,26.776,-48.817],end=[130.753,10.853,-30.901]
  const a=Math.atan2(end[0]-start[0],end[2]-start[2])
  const f=new Frame(w,start,a),length=Math.hypot(end[2]-start[2],end[0]-start[0])
  const point=(t,h=0,x=0)=>[x,(end[1]-start[1])*t+h,t*length]
  for(let s of [-1,1]){
    const x=s*1.261
    for(const y of [0,2.863])f.beam(point(0,y,x),point(1,y,x),.206,.253,lead,X)
    for(let i=0;i<10;i++){
      const j=(i+1)/10,p=i/10
      f.box(point(p,1.374,x),[.189,3.125,.178],steel)
      f.beam(point(p,0,x),point(j,2.896,x),.131,.123,umber,X)
      f.beam(point(p,2.839,x),point(j,0,x),.119,.091,lead,X)
    }
  }
  f.beam(point(0),point(1),.376,2.55,blue,X)
  f.beam(point(0,2.981),point(1,2.981),.184,2.97,canopy,X)
  f.beam(point(0,.916),point(1,.916),.312,1.494,tar,X)
  for(let j=0;j<15;j++)f.box(point(j/15,.648),[2.473,.189,.242],steel)
}
export function grainMill(w){
  const f=new Frame(w,[123,0,-56.653])
  bins(f)
  headhouse(new Frame(f,[-13.394,0,0]))
  belt(w)
  bagging(w)
  sidings(w)
}

const shed=[132.237,0,-29.069],loft=3.229
const eave=8.221,half=13.2,end=9.194
function northLight(f){
  const rand=random(7814),peak=10.884
  // Lofty sawtooth roof with holes in the north-facing clerestories.
  for(let j=0;j<3;j++){
    const a=-end+2*end*j/3,b=a+2*end/3
    factoryWindow(new Frame(f,[0,0,a],PI),[0,eave,0],half*2,peak-eave,32,3,rand)
    for(let side of [-1,1]){
      const x=side*half
      f.face([x,eave,a],[x,eave,b],[x,peak,a],null,brick)
      f.beam([x,peak,a],[x,eave,b],.223,.298,umber,X)
    }
    f.box([0,peak,a],[26.813,.274,.284],lead)
    f.box([0,eave,a],[26.624,.436,.443],umber)
    for(let i=0;i<16;i++){
      const x=(i-8)*1.65
      if(i%2===0){
        f.box([x,8.036,(a+b)/2],[.193,.307,b-a],lead)
        f.beam([x,eave,a],[x,peak,a],.136,.124,lead,X)
        f.beam([x,peak,a],[x,eave,b],.167,.197,lead,X)
        f.beam([x,peak,a],[x,eave,(a+b)/2],.127,.126,umber,X)
        f.beam([x,9.389,(a+b)/2],[x,eave,a],.099,.087,steel,X)
      }
      if((j===1&&i>=2&&i<=4)||rand()<.147)continue
      f.rect([x,peak+.067,a],[1.634,0,0],[0,eave-peak,b-a+.219],rand()<.244?blue:canopy)
    }
  }
  f.box([-1.483,11.899,-1.927],[4.751,3.977,4.57],blue)
  f.box([-1.483,13.953,-1.927],[5.071,.193,4.871],lead)
  for(let s of [-1,1]){
    const x=-1.483+s*1.173
    f.tube([x,11,-2.477],[x,14.373,-2.477],.414,steel,11,.418,true)
    f.tube([x,14.286,-2.477],[x,14.64,-2.477],.517,tar,11,.183,true)
  }
  for(let k=0;k<4;k++){
    const z=-end+k*end*2/3
    if(k===3)f.box([0,8.147,z],[26.886,.447,.474],lead)
    for(let i=-4;i<4;i++){
      const x=i*half/4
      f.beam([x,8.236,z],[x+1.65,7.163,z],.132,.117,lead)
      f.beam([x+1.65,7.163,z],[x+3.3,8.236,z],.132,.117,lead)
    }
    f.box([0,7.138,z],[26.762,.146,.173],steel)
  }
}
function bagging(w){
  const f=new Frame(w,shed)
  const rng=random(3915)
  w.rooms.push({name:'grain',p:f.at([0,eave/2,0]),yaw:0,half:[half,eave/2,end]})
  northLight(f)
  for(let s of [-1,1]){
    const front=new Frame(f,[0,0,end*s],s>0?0:PI)
    const side=new Frame(f,[half*s,0,0],s*PI/2)
    for(let i=-2;i<=2;i++){
      const x=i*half/2
      front.box([x,eave/2,0],[.627,eave,.632],brick,true,0,2.16)
      front.box([x,.953,.036],[.813,1.926,.832],foot)
      front.box([x,7.891,.089],[.807,.626,.842],lead)
      if(i===2)break
      const c=x+3.3
      front.box([c,4.976,0],[6.134,.885,.529],brick,true,0,2.46)
      if(i===-2||i===1){
        front.box([c,2.282,0],[6.145,4.58,.495],brick,true,0,2.774)
        front.box([c,2.199,.252],[4.419,4.393,.14],tar)
        front.prop('rollershutter_door',[c,.008,.328],0,[3.924,1.772,.945])
        front.box([c,4.416,.332],[4.661,.264,.424],lead)
        front.sign('fuse',[c-2.567,1.634,.268],.474,.674,0,'paper')
      }else{
        front.box([c,4.294,.035],[6.037,.537,.481],blue)
        for(let u of [-1,1])front.sign('stripe',[c+u*2.899,1.789,.36],.334,2.361)
        if(s>0&&i===-1)front.sign('millgate',[c,4.864,.356],3.197,.737)
        if(i===0)front.sign('rations',[c,4.974,.346],4.746,.729,0,'paint')
      }
      factoryWindow(front,[c,5.36,0],5.997,2.581,7,3,rng)
      front.box([c,5.414,.143],[6.361,.192,.414],M.stone)
      front.box([c,7.863,.134],[6.248,.173,.322],tar)
    }
    for(let i=0;i<3;i++){
      const x=end*2*((i+.5)/3-.5)
      side.box([x,2.368,0],[6.18,4.752,.454],brick,true,0,3.114)
      factoryWindow(side,[x,4.731,.055],5.696,3.503,7,4,rng)
      side.obstacle([x,6.444,0],[6.174,3.604,.189],steel)
      side.box([x,4.697,.11],[6.231,.196,.422],steel)
      side.box([x-3.033,eave/2,0],[.448,eave,.682],foot,true)
      if(i===0||i===2)drainpipe(side,x-.657,eave,.417)
    }
    for(let z of [-3.093,3.094]){
      const x=s*9.852
      f.box([x,4.041,z],[.255,8.091,.243],lead,true)
      f.box([x,.521,z],[.531,1.087,.539],foot)
      for(let a of [-1,1])f.beam([x,5.472,z],[x+a*2.139,7.943,z],.149,.178,lead,Z)
    }
  }
  countingBox(f)
  contents(f)
}
function countingBox(f){
  f.box([-7.714,loft-.131,-3.924],[10.867,.262,5.344],M.boards,true,0,4.537)
  for(let x of [-11.874,-7.142,-2.563]){
    for(let z of [-6.266,-1.482]){
      f.box([x,1.541,z],[.229,3.088,.244],lead,true)
      f.box([x,.221,z],[.447,.481,.477],foot)
    }
    f.box([x,2.983,-3.893],[.189,.227,5.491],steel)
  }
  for(let z of [-6.513,-1.321]){
    f.box([-7.758,3.074,z],[10.984,.341,.176],lead)
    guard(f,[-13.079,loft,z],[z<-4?-2.331:-4.509,loft,z])
  }
  guard(f,[-2.327,loft,-6.548],[-2.327,loft,-1.319])
  steps(f,-3.434,0,4.591,2.139,loft,18,.326,gold)
  f.sign('tideup',[-4.47,1.056,4.613],.497,.531)
  f.prop('old_tyre',[-5.328,0,3.697],.492,1.526)
  f.box([-9.482,6.269,-3.914],[7.421,.221,5.347],lead)
  for(let z of [-1.427,-6.391]){
    f.box([-9.589,loft+.487,z],[7.158,.929,.112],green)
    factoryWindow(f,[-9.558,loft+.963,z],7.239,2.073,7,2,random(z< -2?82:34))
    f.obstacle([-9.553,loft+1.535,z],[7.239,3.066,.096],steel)
    for(let x of [-12.754,-9.163,-6.011])f.box([x,loft+1.553,z],[.119,3.147,.144],tar)
  }
  for(let z of [-5.827,-2.291])f.box([-6.051,loft+1.41,z],[.136,2.891,1.677],green,true,0,4)
  furniture(f,'metal_office_desk',[-9.485,loft,-4.987],0)
  letter(f,22,[-9.31,loft+.789,-4.783],.175)
  f.prop('vintage_suitcase',[-10.248,loft+.789,-5.057],.237,.584)
  f.prop('can_rusted',[-8.923,loft+.789,-5.158],-.123)
  sheet(f,'press1',[-9.748,loft+.789,-4.816],.13,1.341)
  furniture(f,'SchoolChair_01',[-10.652,loft,-4.278],-.772)
  shelf(f,[-12.521,loft,-2.627],PI/2,148,'yard')
  furniture(f,'painted_wooden_cabinet_02',[-12.391,loft,-5.687],1.138,.933)
  f.prop('wall_clock',[-6.191,loft+2.175,-2.569],-PI/2,1.437)
  board(f,[-12.827,loft+1.561,-4.043],PI/2,1.587,1.337)
  lamp(f,[-9.458,loft+2.102,-4.678],.396,.965,[.239,.137,.058])
  litter(f,[-9.238,loft+.009,-3.464],[2.271,.994],random(7474),14)
}

function contents(f){
  const randomBag=random(19872)
  for(let [x,z,a,n] of [[9.11,6.493,.146,4],[5.071,5.377,-.497,5],[8.981,-5.72,.079,6],[-9.463,6.76,-.163,3],[-7.304,3.397,.63,5],[-9.622,-5.322,.508,6]]){
    const f2=new Frame(f,[x,0,z],a)
    for(let i=-1;i<=1;i++)f2.box([i*.773,.107,0],[.156,.201,1.261],worn)
    for(let j=-3;j<=3;j++)f2.box([0,.244,j*.184],[1.983,.094,.147],M.boards)
    f2.obstacle([0,.144+n*.086,0],[1.973,.287+n*.173,1.263],M.wood)
    for(let i=0;i<n;i++)for(let j=0;j<3;j++){
      f2.prop('cement_bag',[(j-1)*.567+randomBag(-.083,.086),.286+i*.173,randomBag(-.122,.12)],randomBag(-.156,.179),[1.261,1.084,1.319])
    }
    f2.sign('flour',[0,.658,.612],.382,.543,0,'paper',0,.046)
  }
  furniture(f,'industrial_storage_cart',[4.671,0,1.887],.812)
  furniture(f,'hand_truck',[5.824,0,2.767],-.217)
  f.prop('metal_toolbox',[4.071,.019,.448],.41)
  furniture(f,'old_military_compressor',[10.763,.003,.728],.257,1.419)
  f.prop('overhead_crane',[.124,3.036,.216],0,1.016)
  supplyPile(f,[6.926,0,-2.716],-.083,4)
  supplyPile(f,[5.181,0,-5.311],-.448,2)
  for(let u of [-1,1]){
    const x=u*11.867
    shelf(f,[x,0,2.762],-PI/2*u,147+u,'yard',1.187)
    f.prop('utility_box_02',[12.766*u,1.15,1.267],-PI*u/2)
    f.tube([x,3.171,-8.993],[x,3.171,8.847],.173,steel,8)
  }
  lamp(f,[5.674,5.669,-3.18],.436,1.419,[.237,.236,.203])
  drum(f,[3.716,0,-2.939],1.166,.356)
  f.prop('metal_jerrycan',[4.311,.012,-3.316],-.547,1.311)
  furniture(f,'plastic_monobloc_chair_01',[4.51,0,-4.416],-.817,1.091)
  f.prop('hand_truck',[-11.762,0,-4.79],.33)
  f.prop('trashbag',[-5.169,.003,-1.826],-.12,1.224)
  f.prop('metal_trash_can',[-6.611,.003,-2.083],.217)
  litter(f,[4.157,.007,-3.11],[2.131,2.387],random(5738),21)
  drape(f,[-8.31,8.19,3.171],0,4.328,3.796,random(261))
  drape(f,[5.772,8.231,end+.268],0,5.884,5.473,random(143))
}
function sidings(w){
  const rng=random(48237)
  w.rooms.push({name:'bins',p:[131,3.504,-56.63],yaw:0,half:[16.61,3.524,8.628]})
  for(const [i,[x,z,s]] of [[103.1,-32.6,.819],[116.899,-16.398,.577],[116.623,-39.76,.724],[145.588,-42.941,.497],
    [105.609,-70.227,.391],[145.853,-15.811,.765],[151.066,-61.478,.419]].entries()){
    tree(w,[x,0,z],s,rng(0,TAU))
    bed(w,[x,0,z],[3.617,3.131],random(6231+i))
    scatter(w,[x,0,z],[5.637,4.143],137,.414,random(522+i))
    w.prop('root_cluster_01',[x,.017,z],rng(0,TAU),s*.59)
  }
  for(let [x,z] of [[107.733,-41.772],[124.284,-46.33],[140.758,-45.49],[108.926,-12.658],[142.044,-66.344],[122.942,-66.536],[142.88,-17.58]]){
    supplyPile(w,[x,0,z],rng(-PI,PI),2)
    w.prop('barrel_03',[x+1.243,0,z+.531],.991)
    w.prop('wooden_crate_02',[x-.476,0,z+1.047],-.668)
    w.prop('can_rusted',[x+1.141,.929,z+.59],.94)
  }
  for(let x of [110.018,122.738,139.581,147.1]){
    for(let z of [-67,-61,-48,-42,-22,-13])turf(w,[x,0,z],1.718,36,rng)
  }
  for(let i=0;i<5;i++)drape(w,[114.87+i*8.129,7.542,-48.158],0,rng(2.332,4.942),rng(1.671,4.993),rng)
  furniture(w,'covered_car',[112.962,0,-32.551],-.542)
  furniture(w,'concrete_road_barrier',[111.422,0,-28.761],-.23,1.219)
  furniture(w,'concrete_road_barrier',[109.173,0,-28.437],-.078,1.239)
  w.prop('street_lamp_01',[105.691,0,-30.139],.729,1.613)
  w.prop('water_manhole_cover',[128.165,-.053,-42.928],-.283,1.19)
  drum(w,[127.418,0,-55.09],1.167)
  furniture(w,'industrial_storage_cart',[128.479,0,-53.426],.184)
  w.prop('barrel_03',[128.674,.013,-55.857],.528)
  w.prop('metal_toolbox',[127.036,0,-56.544],.847,1.163)
  w.prop('metal_jerrycan',[126.112,0,-55.831],1.23)
  for(let z of [-56.601,-60.361]){
    for(let s of [-1,1])w.box([119.063+.79*s,.061,z],[.124,.131,3.703],steel)
  }
}
