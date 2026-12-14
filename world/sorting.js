// The last Gull Line trains emptied into a disused cold store. The auction
// desk still has its scales. The clerks took the tickets off the string.
import {M,PI,TAU,X,Y,Z,mat,add,mix,steel,tar,random,finishes} from './build.js'
import {Frame} from './frame.js'
import {centre,shorePoint} from './depot.js'
import {bed,drape} from './reclamation.js'
import {furniture,sheet,litter,mug,lamp,wallLamp,board,red,green,cream,dirty,rubber,bottle} from './objects.js'
import {scatter} from './fragments.js'

const enamel=mat('grime',0x337464,.416)
const anthracite=mat('iron',0x50443e,.827)
const varnish=mat('boards',0x7a5d42,1.238)
const cast=mat('plate',0x5c6258,.762)
const gilt={...mat('iron',0xbda166,.274),layer:finishes.BRASS}
const brass=mat('grime',0xba9652,.739)
const verdigris=mat('plate',0x569085,1.316)
const rim=mat('plate',0xd6d4c5,.471)
const lead=mat('pitch',0x868c86,.665)
const concrete=mat('cement',0x97988d,2.93)
const yellow={...mat('grime',0xebaa39,.628),layer:50}
const pad=mat('pave',0xc4c1b3,2.69)
const tile=[0x4c786d,0x617c71,0x508876,0x43715f,0x517d72].map(col=>mat('grime',col,.628))

// The brass needle stands proud of the dial and casts a shadow on its face.
export function scalePan(w,p,yaw,weight=0){
  const f=new Frame(w,p,yaw)
  const y=.395,z=.184
  f.box([0,.049,-.002],[.401,.082,.433],anthracite)
  f.box([0,.103,.001],[.344,.072,.375],enamel)
  f.tube([0,.127,0],[0,y,.007],.179,enamel,14,.083)
  f.tube([0,y,-.168],[0,y,z],.189,enamel,28,.21,true)
  f.tube([0,y,z-.034],[0,y,z+.006],.228,brass,28,.221,true)
  f.sign('spring',[0,y,z+.009],.423,.423)
  f.tube([0,y,z+.009],[0,y,z+.026],.025,gilt,14,.019,true)
  const a=weight*TAU/20,at=d=>[Math.sin(a)*d,y+Math.cos(a)*d,z+.017]
  f.beam(at(-.05),at(.179),.014,.007,red)
  f.tube(at(-.052),add(at(-.052),Z,.006),.017,red,9,.017,true)
  f.tube([0,.546,0],[0,.663,0],.069,cast,12)
  f.tube([0,.659,0],[0,.686,0],.199,rim,24,.242,true)
  f.tube([0,.681,0],[0,.774,0],.231,dirty,24,.313)
  f.tube([0,.77,0],[0,.784,0],.316,rim,24,.317)
  for(const x of [-.13,.13]){
    f.tube([x,.592,0],[x,.67,0],.021,gilt,8)
    for(const z of [-.163,.163])f.tube([x,0,z],[x,.046,z],.036,rubber,9)
  }
}

export function ticket(f,p,yaw,roll=0){
  f.sign('ticket'+(Math.floor(Math.abs(p[0]*51))%6),add(p,Y,.003),.127,.063,yaw,'paper',-PI/2,roll)
}
function till(f){
  // Bent tiles continue around the radiused ends of the counter.
  const r=random(953),run=2.41,rad=.764,h=1.063,n=14
  f.box([0,h*.5,0],[run*2,h,rad*2],concrete,true)
  f.box([0,.074,0],[run*2,.148,1.586],cast)
  for(const s of [-1,1]){
    const x=run*s
    f.tube([x,.007,0],[x,h,0],rad,concrete,n*2,rad,true)
    f.obstacle([x+s*.289,h*.5,0],[.632,h,1.216],concrete)
    const pt=(i,d)=>[x+s*d*Math.sin(PI*i/n),0,d*Math.cos(PI*i/n)]
    for(let i=0;i<n;i++){
      const a=pt(i,rad+.011),b=pt(i+1,rad+.011)
      for(let j=0;j<5;j++){
        const y=.123+.174*j
        f.face(add(mix(a,b,.023),Y,y),add(mix(a,b,.977),Y,y),
               add(mix(a,b,.977),Y,y+.167),add(mix(a,b,.023),Y,y+.167),tile[Math.floor(r(0,5))])
      }
    }
    for(let j=0;j<27;j++){
      const u=(j-13)*run*2/27
      for(let k=0;k<5;k++){
        if(r()<.021)continue
        f.box([u,.205+.174*k,s*(rad+.002)],[.173,.168,.019],tile[Math.floor(r(0,5))])
      }
    }
    f.box([0,1.016,s*(rad+.008)],[run*2,.086,.052],brass)
    for(const [y,t,d,m] of [[.071,.142,.029,cast],[1.016,.086,.031,brass],[1.083,.103,.069,varnish],[1.142,.023,.048,dirty]]){
      f.tube([x,y-t*.5,0],[x,y+t*.5,0],rad+d,m,n*2,rad+d,true)
    }
  }
  f.box([0,1.083,0],[run*2,.103,1.666],varnish)
  f.box([0,1.142,0],[run*2,.023,1.619],dirty)
  f.box([0,.588,.794],[2.563,.525,.047],anthracite)
  f.sign('claim',[0,.588,.822],2.519,.489)
  const desk=1.154
  scalePan(f,[-2.164,desk,.116],.268,3.6)
  f.prop('rubber_boots',[-2.168,1.844,.139],-.248,.874)
  f.prop('CashRegister_01',[1.326,desk,-.12],PI+.043,.832)
  f.prop('metal_toolbox',[2.494,desk,-.159],-.328,.948)
  f.prop('vintage_suitcase',[.297,desk,-.142],-.241,1.275)
  sheet(f,'note1',[.951,desk,.393],-.371,1.16)
  sheet(f,'note3',[1.054,desk+.003,.49],-.078,1.22)
  mug(f,[-.494,desk,.341],cream)
  bottle(f,[-.739,desk,.284],3,1.01)
  for(let i=0;i<7;i++)ticket(f,[r(-1.637,-.937),desk+i*.0009,r(.1,.679)],r(-1.51,1.27))
  f.box([-.8,desk+.058,-.33],[.344,.116,.369],cast)
  f.box([-.815,desk+.131,-.327],[.328,.036,.332],M.boards)
  sheet(f,'note2',[-.815,desk+.152,-.328],-.185,.974)
  // Unclaimed hooks beside the spring scale.
  for(const x of [-1.64,-.411]){
    f.tube([x,desk,-.601],[x,2.145,-.601],.026,gilt,9)
    f.tube([x,desk,-.601],[x,desk+.03,-.601],.075,gilt,13,.062,true)
  }
  f.tube([-1.687,2.14,-.601],[-.367,2.14,-.601],.021,cast,9,.021,true)
  for(let i=0;i<8;i++){
    const x=-1.524+i*.149
    f.tube([x,2.143,-.6],[x,2.017,-.59],.009,gilt,6)
    if(i===2||i===6)continue
    f.sign('ticket'+(i<2?i:i===7?5:i-1),[x,1.99,-.583],.139,.074,0,'paper',0,r(-.251,.212))
    f.tube([x,2.018,-.596],[x,2.018,-.576],.012,gilt,8,.011,true)
  }
  for(const x of [-1.464,1.753])lamp(f,[x,2.79,.091],.317,5.138,x<0?[1.085,.571,.193]:null)
  f.cable([-1.464,7.931,.091],[1.753,7.931,.091],.693,.023,tar)
  f.box([.107,7.954,.091],[5.126,.147,.15],cast)
  furniture(f,'SchoolChair_01',[1.136,0,-1.748],-.351)
  litter(f,[1.877,.006,1.114],[1.356,.73],random(512),21)
  f.detail(13,()=>{
    for(let i=0;i<17;i++)ticket(f,[r(-1.625,3.189),.006+.0008*i,r(1.031,2.114)],r(-PI,PI))
  })
}

function rack(w,x,index){
  const q=new Frame(w,[x,.053,-8.299])
  const r=random(1127+index*546),depth=1.227
  q.obstacle([0,1.511,0],[3.042,3.014,depth],cast)
  for(let s of [-1,1]){
    const u=s*1.526
    for(let v of [-1,1]){
      q.box([u,1.627,v*.598],[.117,3.254,.107],index%2?cast:verdigris)
      q.box([u,.087,v*.598],[.217,.174,.189],anthracite)
    }
    q.beam([u,.224,-.616],[u,2.978,.616],.066,.05,steel,X)
    q.beam([u,.224,.616],[u,2.978,-.616],.065,.053,steel,X)
  }
  for(let j=0;j<4;j++){
    const y=.226+.882*j
    q.box([0,y-.037,0],[3.094,.074,depth],M.boards)
    q.box([0,y-.031,.616],[3.228,.104,.06],cast)
    q.box([-.916,y-.032,.659],[.306,.088,.027],cream)
    q.sign('serial'+(index+j)%4,[-.916,y-.033,.676],.29,.079)
    if(j===3)break
    let d=-1.414
    while(d<1.065){
      const choice=r()
      const b=choice<.47?'vintage_suitcase':choice<.76?'cardboard_box_01':'plastic_crate_01'
      const scale=r(.853,1.242)
      const width=scale*(choice<.47?.739:choice<.76?.426:.356)
      if(d+width>1.49)break
      if(r()>.143){
        const u=d+width*.5
        const z=r(.014,.213),a=r(-.165,.146)
        q.prop(b,[u,y,z],a,scale)
        if(choice>=.47&&scale<1.14&&r()<.43)q.prop(b,[u,y+scale*(choice<.76?.342:.264),z],a+.05,scale*.935)
      }
      d+=width+r(.038,.211)
    }
  }
  q.sign('depth'+(index+1),[0,3.131,.687],.328,.296,0,'paint')
  q.box([0,3.122,.61],[.634,.417,.128],index%2?red:green)
}

function pipes(f){
  const h=3.388
  for(let j=0;j<3;j++){
    const y=h-j*.293,x=15.317
    f.tube([x,y,-8.863],[x,y,-.596],.118,j===0?verdigris:steel,12)
    for(let z of [-8.411,-6.999,-4.987,-3.047,-1.28]){
      f.tube([x,y,z],[x,y,z+.107],.151,cast,11,.154,true)
      f.tube([x,y,z+.043],[x+.36,y,z+.043],.054,tar,7)
    }
    f.tube([x,y,-.596],[14.795-j*.283,y,-.596],.116,steel,12)
    f.tube([14.795-j*.283,y,-.596],[14.795-j*.283,.047,-.596],.117,verdigris,12)
  }
  for(let i=0;i<2;i++){
    const z=-2.382-i*2.921
    furniture(f,'old_military_compressor',[14.475,.053,z],-.1,1.301)
    f.tube([14.521,1.318,z],[14.521,3.113,z],.098,cast,11)
    f.tube([14.521,3.113,z],[15.336,3.113,z],.097,cast,11)
  }
  f.obstacle([14.531,1.285,-.618],[1.003,2.564,.325],cast)
  for(let j=0;j<=3;j++){
    const x=9.6+j*1.389
    f.prop('exterior_aircon_unit',[x,1.531,-9.93],0,1.496)
    f.tube([x,3.233,-9.931],[x,.197,-9.931],.082,steel,9)
  }
  board(f,[12.443,1.816,10.396],PI,2.831,1.612)
  wallLamp(new Frame(f,[9.621,2.717,10.338],PI),[0,0,0],[.563,.313,.162])
  furniture(f,'drawer_cabinet',[14.711,.053,9.519],-.638)
  furniture(f,'industrial_storage_cart',[9.12,.053,7.035],-.468,1.312)
  furniture(f,'industrial_storage_cart',[12.185,.053,7.486],-1.196,1.18)
  furniture(f,'hand_truck',[10.38,.053,9.3],-2.412,1.178)
  furniture(f,'wooden_crate_02',[7.633,.053,8.469],.875,1.213)
  f.prop('plastic_crate_01',[7.633,.611,8.469],.02,1.117)
  furniture(f,'barrel_03',[13.661,.053,5.265],0,1.128)
  furniture(f,'metal_trash_can',[14.495,.053,4.928],.754,1.006)
  f.prop('trashbag',[14.269,.053,5.612],0,1.056)
}

function breeze(f){
  const s=random(417)
  for(const [x,z,rx,rz] of [[-10.22,-1.313,1.51,1.724],[-3.886,9.875,1.126,.465],[-11.14,5.235,.842,1.073],[6.587,-4.358,.683,.548]]){
    bed(f,[x,0,z],[rx,rz],s)
  }
  drape(f,[-10.114,11.498,-3.507],0,3.374,3.684,s)
  drape(f,[-9.855,11.714,3.311],PI,2.126,4.214,s)
  for(const [x,z,a] of [[-8.357,-2.836,.775],[-5.217,-5.994,-.062],[-10.364,4.171,2.98],[-5.219,6.817,1.642],[8.063,-2.494,-.41]]){
    furniture(f,'wooden_crate_02',[x,.021,z],a,1.149)
    f.prop('vintage_suitcase',[x,.55,z],a+1.604,1.179)
  }
  furniture(f,'painted_wooden_bench',[-6.662,0,5.77],PI+.125,1.628)
  furniture(f,'painted_wooden_bench',[-8.776,0,5.474],PI+.013,1.628)
  f.prop('vintage_suitcase',[-6.841,.008,4.813],-.13,1.186)
  f.prop('trashbag',[-9.194,.009,6.039],-.323,1.023)
  f.prop('vintage_crutches_01',[-7.758,.004,5.813],PI,.985,-.129)
  furniture(f,'wheelchair_01',[-3.534,.008,6.091],-.598)
  furniture(f,'tool_cart',[-8.482,.006,1.971],.51,1.127)
  f.prop('vintage_spacecraft_instrument',[-8.562,1.095,2.118],.61,1.139)
  litter(f,[-5.697,.005,5.303],[1.188,1.26],random(71))
  litter(f,[5.861,.005,4.119],[1.925,1.759],random(123))
}

function loadingBays(f){
  // Keep the water between the raised bays at street level. Bars across
  // the return trenches break up the long reflected lines of the windows.
  for(const [x,z,w,d] of [[0,-8.355,30.853,3.779],[13.393,-3.257,4.255,6.393],[11.189,7.137,8.709,6.236]]){
    f.box([x,.0235,z],[w,.059,d],pad,true,0,3)
    f.box([x-w*.5+.082,.056,z],[.078,.006,d],yellow)
    f.box([x,.057,z+d*.5-.093],[w,.006,.087],yellow)
  }
  for(const x of [-7.845,6.189]){
    const u=x<0?-1:1
    f.box([x,.013,.437],[.318,.025,13.732],lead)
    for(let s of [-1,1])f.box([x+s*.158,.016,.432],[.032,.031,13.731],cast)
    f.detail(18,()=>{
      for(let i=0;i<165;i++){
        const z=-6.328+i*.0827
        f.box([x,.028,z],[.301,.022,.028],i%9===0?anthracite:rim)
      }
    })
    for(let i=0;i<17;i++)f.box([x+u*.384,.011,-5.981+.839*i],[.094,.008,.414],yellow)
  }
}

export function sorting(w){
  const f=new Frame(w,centre)
  loadingBays(f)
  till(new Frame(f,[-.663,0,-.991]))
  for(const [j,x] of [-11.635,-7.458,-3.449,.41,4.337,8.304].entries())rack(f,x,j)
  pipes(f)
  breeze(f)
  const r=random(7825)
  for(const [x,z,s] of [[-11,-1,1.13],[-10,4.55,.577],[-1.113,5.599,.39],[6.968,-3.784,.79],[12.294,3.081,.895],[-9.344,-5.985,.718]]){
    scatter(w,shorePoint([x,.006,z]),[3.13*s,2.273*s],103,s*.234,r,[0,5,6,7,8,10,11])
  }
}
