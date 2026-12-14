// Two bores carried the High Pass road through the bluffs. One has
// collapsed behind the first fan. The other was used as a night shelter.
import {M,PI,TAU,X,Y,Z,tar,steel,mat,add,random} from './build.js'
import {Frame} from './frame.js'
import {mound} from './damage.js'
import {scatter,slab} from './fragments.js'
import {lens} from './receivers.js'
import {dirty,green,grey,rubber,cream,red,frame,furniture,board,bottle,mug,sheet,litter} from './objects.js'
import {drape,turf} from './reclamation.js'
import {pine,shoreTree} from './wood.js'
import {car} from './motor.js'
import {drum} from './beacons.js'
import {white,gold} from './avenues.js'

export const threshold=141.784
const air=mat('plate',0x627472,1.74)
const ash=mat('stone',0xc9c4b6,3.243)
const lining=mat('cement',0x979590,2.385)
const road=mat('asphalt',0x67757a,3.483)
const face=mat('ruin',0xc7c1af,3.148)
const damp=mat('ruin',0x65686b,4.169)
const verdigris=mat('plate',0x2e5c59,1.671)
const chalk=mat('grime',0xd4d1b6,1.76)
const signal=mat('grime',0xe19b4d,1.053)
const vault=2.884,radius=3.244,span=3.962,depth=13.853

function fan(w,p){
  const f=new Frame(w,p)
  f.tube([0,0,-2.286],[0,0,0],.558,air,18,.53,true)
  for(let j=0;j<4;j++){
    const z=-.752*j
    f.tube([0,0,z-.08],[0,0,z+.065],.574,steel,18,.574,j!==0)
    f.box([0,.571,z],[.557,.187,.082],tar)
    for(let s of [-1,1])f.beam([s*.397,.177,z],[s*.697,1.031,z],.059,.059,tar)
  }
  f.tube([0,0,0],[0,0,.058],.485,rubber,21,.485,true)
  f.tube([0,0,.063],[0,0,.188],.091,steel,9,.082,true)
  for(let j=0;j<10;j++){
    const angle=j*TAU/10
    const point=(a,r,z)=>[r*Math.cos(a),r*Math.sin(a),z]
    f.face(point(angle,.091,.096),point(angle+.256,.444,.081),point(angle+.549,.422,.124),
      point(angle+.442,.09,.142),j%2?air:steel)
    f.tube(point(angle,.021,.169),point(angle,.52,.169),.009,steel,5)
  }
  for(let j of [-.29,-.137,.128,.283]){
    const l=Math.sqrt(.242-j*j)
    f.tube([-l,j,.168],[l,j,.168],.008,tar,4)
  }
  f.sign('stripe',[0,-.558,-.836],.348,.693,0,'paint',PI/2)
}
function bore(w,k){
  const f=new Frame(w,[span*k,0,0])
  const ring=(j,r,z)=>[Math.cos(j*PI/24)*r,vault+Math.sin(j*PI/24)*r,z]
  const r=random(k===1?7119:34382)
  f.box([0,.025,-depth*.5],[radius*2,.129,depth],road,true,0,3.71)
  const head=8.639
  for(let i=0;i<24;i++){
    const a=ring(i,radius,0),b=ring(i+1,radius,0)
    const c=ring(i,span,0),d=ring(i+1,span,0)
    f.face(a,c,d,b,face)
    f.face(c,[c[0],head,0],[d[0],head,0],d,face)
    f.face(a,b,add(b,Z,-depth),add(a,Z,-depth),lining,2.776)
    const j=i+.021,l=i+.976,height=r(.166,.318)
    const width=i===11||i===12?.644:r(.423,.603)
    const p=ring(j,radius-.017,height),q=ring(l,radius-.017,height)
    const u=ring(j,radius+width,height),v=ring(l,radius+width,height)
    const stone=i%4?ash:M.cement
    f.face(p,u,v,q,stone)
    f.face(q,p,ring(j,radius-.017,-.041),ring(l,radius-.017,-.041),ash)
    f.face(u,p,ring(j,radius,-.018),ring(j,radius+width,-.018),lining)
    f.face(q,v,ring(l,radius+width,-.018),ring(l,radius,-.018),lining)
    f.face(v,u,ring(j,radius+width,0),ring(l,radius+width,0),ash)
    for(let z of [-.566,-5.03,-9.583,-13.43])
      f.beam(ring(i,radius-.066,z),ring(i+1,radius-.066,z),.14,.217,air)
  }
  f.box([0,4.311,-depth-.5],[span*2,8.64,1.03],damp,true,0,2.804)
  for(let side of [-1,1]){
    f.box([side*2.712,.123,-depth*.5],[.867,.241,depth],lining,true)
    f.box([side*2.213,.11,-depth*.5],[.134,.233,depth],ash,true)
    f.box([side*1.898,.097,-depth*.5],[.097,.013,depth],white)
    f.tube([side*2.99,.518,-.12],[side*2.99,.511,-13.693],.098,verdigris,8,.098,true)
    for(let j=0;j<4;j++){
      const y=2.362+j*.136
      f.tube([side*3.021,y,-.126],[side*3.021,y,-13.7],.037,j%2?tar:steel,7)
    }
    for(let i=0;i<8;i++){
      const z=-.447-i*1.791
      f.box([side*3.118,2.551,z],[.26,.611,.074],steel)
      f.box([side*3.044,.518,z],[.316,.236,.084],M.rust)
      f.box([side*3.212,1.291,z],[.166,1.078,1.783],i%4===1?lining:face)
      f.box([side*3.111,1.861,z],[.066,.162,1.797],chalk)
      f.box([side*3.097,1.564,z],[.078,.195,1.804],signal)
      if(i%3===1){
        const on=i===1&&side===-k
        f.box([side*2.497,4.498,z],[.691,.211,.27],tar)
        f.box([side*2.497,4.371,z],[.667,.084,.241],on?lens(7):dirty)
        if(on)f.light([side*2.267,4.176,z],[1.417,.957,.556],8.881)
      }
    }
    if(k!==side)continue
    f.box([3.056*side,1.562,-4.828],[.232,.903,.589],red)
    f.box([2.917*side,1.59,-4.811],[.057,.61,.347],cream)
    f.tube([3.056*side,1.902,-4.821],[3.056*side,2.442,-4.821],.037,steel)
    f.sign('notice',[2.872*side,1.58,-4.811],.305,.493,-side*PI/2,'paper')
  }
  for(let j=0;j<4;j++){
    f.box([0,.103,-1.761-j*3.454],[.133,.011,1.534],gold)
    f.box([0,6.023,-1.11-j*3.457],[.571,.158,3.37],tar)
  }
  fan(f,[.427*k,5.11,-1.17])
  fan(f,[-.749*k,5.03,-8.115])
  f.box([0,6.885,.156],[1.94,.671,.349],tar)
  for(let i=0;i<3;i++){
    const x=(i-1)*.592
    f.tube([x,6.873,.272],[x,6.873,.408],.26,steel,12,.241,true)
    f.tube([x,6.873,.408],[x,6.873,.431],.199,i===0&&k<0?lens(7):i===0?red:rubber,12,.195,true)
    f.box([x,7.172,.473],[.558,.049,.327],tar)
  }
  f.obstacle([0,7.69,-depth*.5],[span*2,3.224,depth],lining)
}
function approaches(w){
  const f=new Frame(w,[0,0,threshold],PI)
  for(let x of [-span*2,0,span*2]){
    f.box([x,vault*.5,-depth*.5],[(span-radius)*2,vault,depth],lining,true,0,3.07)
    f.box([x,vault*.5,.128],[1.431,vault,.266],ash,true)
    f.box([x,.382,.197],[1.732,.786,.453],face,true)
    f.box([x,vault-.133,.176],[1.816,.306,.477],ash,true)
    f.sign('stripe',[x,1.41,.273],.851,1.249)
  }
  for(let k of [-1,1]){
    bore(f,k)
    const s=new Frame(f,[k*10.286,0,0])
    s.box([0,4.344,-6.99],[4.465,8.707,13.98],face,true,0,2.7)
    for(let h of [.394,3.275,6.83])s.box([0,h,.221],[4.3,.339,.469],ash)
    for(let i of [-1,1])s.box([i*1.736,4.155,.352],[.721,8.31,.718],lining,true)
    s.box([0,4.766,.103],[3.072,2.302,.162],damp)
    s.sign('evac',[0,4.775,.197],2.72,1.148,0,'paint')
    s.sign('notice',[.913,2.092,.02],.53,.722,0,'paper',0,.099)
    for(let i of [0,1,2,3]){
      s.box([k*(3.232+2.157*i),3.673-i*.725,-6.116],[2.157,7.401-i*1.447,10.13],damp,true)
      s.box([k*(3.232+2.157*i),7.391-i*1.449,-5.888],[2.167,.259,10.782],ash)
    }
  }
  for(let i=0;i<8;i++){
    const x=3.185*(i-3.5)
    f.box([x,8.431,.146],[3.17,.311,.649],ash)
    f.box([x,8.984,-6.781],[3.177,.873,14.414],lining,true)
    f.box([x,9.491,.11],[3.166,.263,.831],ash)
    if(i%2)f.tube([x-1.58,9.611,.217],[x-1.58,11.181,.289],.081,M.rust,8)
    for(let y of [10.13,10.829])f.box([x,y,.217],[3.198,.064,.064],air)
  }
  for(let k of [-1,1]){
    f.box([k*3.472,8.76,.64],[.162,3.68,.116],steel)
    f.beam([k*3.471,10.379,.642],[k*3.471,9.322,-1.187],.107,.104,steel,X)
    f.box([k*3.457,8.419,.563],[.46,.432,.149],tar)
    f.tube([k*3.457,8.426,.652],[k*3.457,8.426,.709],.141,steel,7,.116,true)
  }
  f.box([0,9.41,.732],[7.234,1.973,.169],tar)
  f.sign('hill',[0,9.426,.821],7.066,1.771)
  f.cable([-9.066,8.357,.753],[9.097,8.386,1.092],1.248,.036,tar,18)
  f.cable([-11.129,6.916,.491],[-.274,2.746,1.354],1.48,.019,tar,9)
  const r=random(77182),d=random(37211)
  for(let i=0;i<5;i++){
    const x=-9.34+i*4.619
    f.prop('coast_land_rocks_02',[x,8.951,-4.348],r(-.47,.354),[1.469,r(1.323,2.16),1.089])
    if(i%2===0)pine(f,[x,9.826,-5.903],r(.812,1.71),r(0,TAU),false)
    shoreTree(f,[x-.931,9.141,-2.72],r(.94,1.783),r(0,TAU),i%2,false)
  }
  for(let k of [-1,1]){
    f.prop('coastal_cliff_02',[15.587*k,-.581,-21.449],r(-.18,.188),[.66,2.229,1.169])
    f.prop('coastal_cliff_02',[32.237*k,-.78,-20.631],0,[.853,1.49,1.578])
    for(let i=0;i<5;i++){
      const x=k*(13.084+i*2.574),h=7.574-1.664*i
      f.prop('coast_land_rocks_02',[x,h-.497,-7.833],r(-.24,.345),[.648,1.343,.736])
      pine(f,[x,h-.167,-6.581],r(.738,1.133),r(0,TAU),false)
    }
    for(let j=0;j<3;j++)drape(f,[k*(4.667+j*3.669),9.593,.618],0,d(3.33,5.164),d(3.32,6.782),d)
  }
}


function slide(w){
  const r=random(6183),d=random(7312)
  // Buckled roof lining, service pipes and a fan under the rock fall.
  mound(w,3.987,150.845,2.653,3.167,3.516,r)
  mound(w,5.123,148.433,1.976,2.044,1.117,r)
  for(let j=0;j<8;j++){
    const a=4.02+r(-1.076,.81),z=r(151.624,153.893)
    w.prop('coast_land_rocks_02',[a,r(.085,3.249),z],r(-.471,.657),
      [r(.667,1.107),r(.977,2.244),r(.466,.71)],r(-.341,.261),r(-.581,.312))
  }
  w.obstacle([3.967,2.291,153.178],[6.647,4.761,4.36],M.basalt)
  for(let i=0;i<15;i++){
    const a=[r(1.568,6.13),r(4.428,5.422),r(150.743,154.786)]
    const b=[r(1.87,6.12),r(.987,3.17),r(147.134,151.11)]
    w.beam(a,b,r(.186,.419),r(.055,.367),i%2?M.rust:steel)
    if(i%4===0)w.cable(b,add(a,Z,-5.286),1.979,.032,tar,9)
  }
  w.tube([4.423,2.187,149.034],[4.575,2.378,149.122],.114,lens(7),8,.088,true)
  w.light([4.194,2.447,147.637],[1.227,.197,.082],6.651)
  w.tube([6.89,2.183,144.927],[6.7,1.322,147.426],.12,oldPipe,8)
  w.tube([6.701,1.331,147.428],[4.249,.147,148.224],.124,oldPipe,8,.124,true)
  for(let i=0;i<6;i++)slab(w,[r(4.66,6.246),r(.241,.911),r(144.852,147.02)],1.686,2.013,.31,r(.11,.713),r(-.411,.118),r(.181,.685),lining,r)
  scatter(w,[4.926,.095,146.414],[2.188,3.883],322,.341,d)
  car(w,[3.499,.052,144.815],-.014,3,2)
  w.prop('rusted_wheel_rim_01',[2.019,.095,144.024],1.939,1.28,-.351,1.253)
  w.prop('plastic_crate_01',[5.165,.1,142.61],-.167,1.3)
  w.prop('old_tyre',[5.416,.146,143.16],.454,.993,-.628,.138)
}
const oldPipe=mat('rust',0x8c5833,.83)
function shelter(w){
  const f=new Frame(w,[-span,.089,threshold],PI)
  const r=random(753),d=random(3903)
  f.box([0,1.427,-13.618],[6.413,2.883,.287],air,true,0,3.5)
  for(let i=0;i<20;i++)f.box([-3.063+i*.318,1.427,-13.453],[.081,2.824,.087],oldPipe)
  f.box([0,2.927,-13.363],[6.423,.354,.376],frame)
  board(f,[-.225,1.531,-13.294],0,2.433,1.371)
  f.sign('listening',[-.16,2.952,-13.157],1.667,.93)
  f.light([-.579,2.233,-12.183],[.578,.316,.149],4.832)
  furniture(f,'metal_office_desk',[-.172,0,-12.488],0,.934)
  f.prop('vintage_oil_lamp',[-.882,.789,-12.453],2.77,.696)
  f.tube([-.881,.985,-12.442],[-.881,1.123,-12.442],.054,lens(7),7,.05,true)
  f.light([-.882,1.069,-12.363],[.344,.188,.076],2.914)
  mug(f,[.576,.802,-12.192],dirty)
  sheet(f,'note3',[.34,.806,-12.336],-.097,1.336)
  f.prop('vintage_suitcase',[.083,.805,-12.578],.214,.782)
  furniture(f,'SchoolChair_01',[.72,0,-11.433],2.421,.986)
  for(let j=0;j<2;j++){
    const s=j?-1:1
    for(let k=0;k<(j?2:3);k++){
      const z=-9.897+k*2.386,x=s*1.63
      furniture(f,'old_bed_frame',[x,0,z],j?0:PI,.971)
      f.box([x,.407,z],[.809,.106,1.841],k?lining:chalk)
      f.box([x,.496,z+.637*s],[.624,.142,.372],chalk,false,r(-.11,.087))
      f.box([x,.507,z-.41*s],[.828,.143,.984],k===1?green:grey,false,r(-.052,.013))
      if(k===0)f.prop('vintage_suitcase',[x+.414*s,.56,z-.359],r(.4,1.241),.823)
      f.prop('rubber_boots',[x-.678*s,.002,z-.453],r(-.763,.696),1.024)
      if(j===1)f.sign('lost',[s*2.971,1.836,z],.671,.923,PI/2,'paper',0,r(-.231,.211))
    }
  }
  f.cable([-2.98,2.117,-7.549],[3.1,2.315,-7.819],.233,.013,tar)
  for(let i=0;i<5;i++){
    const t=(i+.5)/5
    const y=2.117+t*.198-.92*t*(1-t)
    f.tube([-2.98+6.08*t,y,-7.549-.27*t],[-2.98+6.08*t,y-.107,-7.549-.27*t],.024,steel)
    f.tube([-2.98+6.08*t,y-.104,-7.549-.27*t],[-2.98+6.08*t,y-.192,-7.549-.27*t],.028,i%3?lens(7):dirty,8,.05,true)
  }
  f.light([-.413,1.698,-7.598],[.484,.275,.113],4.676)
  drum(f,[-1.711,0,-4.621],1.086,2.722)
  f.prop('folding_wooden_stool',[-1.364,.004,-3.496],2.922,.993)
  f.prop('portable_generator',[-1.638,.003,-1.672],.321,1.288)
  f.prop('metal_jerrycan',[-1.135,0,-1.628],.213,.949)
  for(let i=0;i<20;i++){
    const p=[r(-1.96,-1.043),.004,r(-6.348,-4.952)]
    if(i%3)f.prop('can_rusted',p,r(0,TAU),r(.83,1.307))
    else bottle(f,p,i,1.044)
  }
  litter(w,[-3.595,.093,151.447],[.95,3.21],d,11)
  scatter(w,[-4.25,.094,145.152],[1.847,3.49],77,.082,d)
}
function roadblock(w){
  const r=random(681),d=random(5672)
  const g=new Frame(w,[3.231,0,137.097],PI-.124)
  for(let x of [-1.931,1.932]){
    g.tube([x,0,0],[x,4.176,0],.063,steel,8)
    g.obstacle([x,2.02,0],[.124,4.066,.128],steel)
    g.box([x,.187,0],[.499,.374,.536],ash)
  }
  g.box([0,2.841,0],[4.819,2.553,.164],air)
  g.sign('quaypass',[0,2.843,.092],4.748,2.467)
  for(let x of [-2.297,2.297]){
    g.box([x,4.167,.02],[.299,.13,.289],tar)
    g.tube([x,4.206,0],[x,4.511,0],.121,lens(7),10,.121,true)
    g.tube([x,4.486,0],[x,4.561,0],.122,steel,8,.111,true)
  }
  for(let i=0;i<4;i++){
    const x=-2.543+i*1.716
    furniture(g,'concrete_road_barrier',[x,.003,.536],r(-.137,.136),1.055)
    if(i%2===0)g.sign('stripe',[x,.691,.721],1.363,.184,0,'paint')
  }
  for(let i=0;i<4;i++){
    const x=-6.689+i*1.739,z=132.861+(i<2?.33:-.22)
    if(i===2)continue
    furniture(w,'concrete_road_barrier',[x,0,z],r(-.234,.163),1.049)
  }
  furniture(w,'covered_car',[-8.671,0,137.413],.328,1.108)
  car(w,[8.384,-.025,138.891],-2.681,1,2)
  car(w,[3.121,-.043,132.023],.192,2,3)
  car(w,[2.546,-.022,126.648],-.181,4,1)
  car(w,[5.113,-.056,120.022],.073,5,2)
  car(w,[-6.326,-.048,125.667],2.887,0,3)
  furniture(w,'covered_car',[6.143,0,129.362],.262,.992)
  for(let [x,z] of [[-2.415,133.661],[-1.197,136.286],[4.818,133.166],[4.981,134.122],[7.766,129.781]]){
    w.prop('vintage_suitcase',[x,0,z],r(-.253,.707),r(.9,1.127),0,r(-.181,.263))
    w.prop('trashbag',[x+.546,.002,z-.04],r(-.274,2.336),r(.686,1.047))
    w.prop('cardboard_box_01',[x+.29,.005,z+.506],r(0,PI),1.142)
    litter(w,[x,.002,z],[1.537,.691],d,7)
  }
  for(let i=0;i<17;i++){
    const x=d(-8.947,9.031),z=d(116.44,141.213),q=d(.592,1.793)
    scatter(w,[x,0,z],[1.513*q,1.673*q],41,d(.096,.254),d)
    turf(w,[x,.002,z],.452*q,17,d,true)
  }
}
export function closing(w){
  w.rooms.push({name:'tunnel',p:[0,3.186,threshold+7.65],yaw:0,half:[7.864,3.256,8.082]})
  approaches(w)
  slide(w)
  shelter(w)
  roadblock(w)
}

