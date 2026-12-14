import {M,mat,tar,steel,add,sub,len,mix,X,Y,Z,PI,random} from './build.js'
import {Frame,steps} from './frame.js'
import {guard} from './wharf.js'
import {red,dirty,litter,sheet,furniture,wallLamp,lamp} from './objects.js'
import {midway,wheelFoot,hub,bearing} from './midway.js'
import {lens} from './receivers.js'
import {coil} from './seamanship.js'

const slat=mat('boards',0x978d7b,2.986)
const oiled=mat('wood',0x925937,2.75)
const oxide=mat('rust',0xcd623a,1.321)
const rail=mat('plate',0x3d6a6b,1.573)
const zinc=mat('plate',0xaaa492,1.914)
const yellow=mat('grime',0xd5a74a,.738)

function supports(f){
  const rise=hub
  for(const s of [-1,1]){
    // Stays backed by riveted plates and a ballast block on each pile cap.
    const z=4.749*s
    for(let a of [-1,1]){
      const x=11.716*a
      const foot=[x,.926,z],pin=[0,rise,2.323*s]
      f.box([x,.517,z],[2.526,1.041,2.228],M.ruin,true,0,2)
      f.box([x,1.073,z],[2.66,.175,2.363],steel)
      f.box([x,1.199,z],[1.168,.226,1.488],oxide)
      f.beam(foot,pin,.824,.472,rail,Z)
      for(let u of [-1,1]){
        const off=u*.267
        f.beam(add(foot,Z,off),add(pin,Z,off),.94,.108,oxide,Z)
        for(let dx of [-.994,.994])f.tube([x+dx,.94,z+u*.717],[x+dx,1.293,z+u*.717],.101,steel,7,.091,true)
      }
      for(let j=1;j<8;j++){
        const p=mix(foot,pin,j/8)
        f.beam(add(p,[.152*a,-.281,0],1),add(p,[-.152*a,.281,0],1),.991,.773,zinc,Z)
        for(const k of [-1,1])f.tube(add(p,X,.328*k),add(add(p,X,.328*k),Z,s*.454),.079,steel,7,.078,true)
      }
      f.obstacle(mix(foot,pin,.095),[1.12,4.982,.754],steel,0,0,a*.486)
      const q=mix(foot,pin,.317)
      f.beam(q,[a*11.732,1.081,s*6.788],.167,.179,rail,Z)
      f.box([a*11.732,.561,s*6.788],[1.062,1.164,1.27],M.cement,true)
      f.cable(mix(foot,pin,.714),[a*14.17,.218,s*7.211],.168,.036,tar)
    }
    f.tube([0,rise,s*1.83],[0,rise,s*2.769],.871,oxide,24,.917,true)
    f.tube([0,rise,s*2.743],[0,rise,s*2.954],.668,rail,18,.662,true)
    f.sign('rosette',[0,rise,s*2.966],1.313,1.313,s<0?PI:0)
    for(const y of [5.785,14.57,19.184]){
      const t=(y-.926)/(rise-.926)
      const extent=11.716*(1-t),z0=s*(4.749-2.426*t)
      f.box([0,y,z0],[extent*2,.394,.441],rail)
      f.box([0,y+.234,z0],[extent*2,.089,.562],zinc)
      for(let i=-1;i<=1;i+=2)f.beam([i*extent*.964,y,z0],[i*extent*.518,y+extent*.413,z0-.494*s],.212,.329,oxide,Z)
    }
  }
  // The motors were adapted to a launch generator after the grid failed.
  f.box([-5.067,.647,3.01],[3.879,1.33,2.157],rail,true,0,3)
  f.box([-5.057,1.32,3.01],[4.054,.182,2.392],M.plate)
  f.prop('portable_generator',[-4.471,1.419,3.282],-.983,1.56)
  f.prop('metal_toolbox',[-5.236,1.418,3.757],-.16)
  f.sign('stripe',[-6.364,.724,4.099],.384,.672)
  for(let j of [-1,1]){
    const x=-5.4+j*.613
    f.tube([x,.963,2.776],[x,1.843,2.776],.185,steel,9)
    f.tube([x,1.841,2.776],[x,1.841,1.711],.188,steel,9)
    f.tube([x,1.841,1.711],[x,1.841,1.214],.584,tar,21,.582,true)
  }
}
function boarding(f){
  const height=.398
  f.box([0,.187,3.731],[5.813,.422,5.296],slat,true,0,3)
  steps(f,0,0,7.214,5.711,height,2,.428,M.boards,[])
  for(let s of [-1,1]){
    const x=2.865*s
    guard(f,[x,height,1.156],[x,height,6.354])
    guard(f,[.951*s,height,1.142],[x,height,1.142])
    guard(f,[x,0,1.926],[9.599*s,0,1.926])
    guard(f,[9.599*s,0,1.926],[9.599*s,0,-2.306])
    guard(f,[9.599*s,0,-2.306],[0,0,-2.306])
    f.box([x,1.981,6.277],[.162,3.982,.217],oxide,true)
    f.sign('stripe',[x,1.384,6.394],.139,1.194)
    f.box([s*.908,.966,1.25],[.168,1.137,.219],yellow,true)
    f.tube([s*.909,1.51,1.249],[s*.909,1.594,1.249],.106,red,8,.087,true)
    f.prop('metal_jerrycan',[s*2.207,.401,1.611],s,1.013)
  }
  // The chain and the seat share the same pickup point, even looking down.
  f.obstacle([0,.973,1.133],[1.917,1.161,.087],rail)
  f.cable([-.933,1.361,1.254],[.933,1.361,1.254],.289,.027,steel)
  f.signal(21,[0,1.682,1.426])
  f.box([0,3.623,6.279],[6.284,1.317,.234],rail)
  f.sign('strand',[0,3.612,6.414],5.542,1.223)
  f.sign('tideup',[-1.424,1.112,1.191],.643,.648)
  f.box([0,.409,1.743],[5.554,.016,.159],yellow)
  for(let i=-11;i<=11;i++){
    for(let y of [2.919,4.317])f.tube([i*.271,y,6.266],[i*.271,y,6.462],.068,i%8===1?yellow:lens(),7,.062,true)
  }
  f.sign('whitearrow',[0,.417,5.13],1.17,.511,-PI/2,'paint',-PI/2)
  wallLamp(f,[2.864,2.651,6.427])
  f.prop('water_manhole_cover',[1.818,.351,2.793],.167)
  f.prop('vintage_suitcase',[1.752,.403,1.739],.352,1.215)
  litter(f,[-1.578,.402,3.142],[1.121,1.58],random(77),7)
}
function deck(w){
  const {left:a,right:b,edge:z,level:y,gate,opening}=midway
  const r=random(32271),n=9,span=(b-a)/n,length=-80-z
  const slab=length/7
  // The planks are visible individually, collision follows joint-free slabs.
  for(let i=0;i<n;i++)for(let j=0;j<7;j++){
    const x=a+span*(i+.5),back=z+j*slab
    w.obstacle([x,y-.212,back+slab*.5],[span,.424,slab+.011],M.wood)
    w.box([x,y-.294,back+slab*.5],[span,.234,slab],oiled)
    const count=18
    for(let k=0;k<count;k++){
      w.box([x,y-r(.082,.098),back+(k+.5)*slab/count],[span-.017,.179,slab/count-r(.006,.026)],k%7===0?M.wood:slat)
    }
    w.box([x,-.413,back+.066],[span+.188,.45,.346],oiled)
  }
  for(let i=0;i<=n;i++){
    const x=a+span*i
    w.box([x,-.237,z+.5*length],[.319,.317,length],tar)
    for(let j=0;j<=7;j++){
      const q=[x,-5.492,z+j*slab]
      w.tube(q,add(q,Y,5.562),.386,M.bark,10,.275,true)
      for(let h of [-.394,-1.027])w.tube([x,h,q[2]],[x,h+.103,q[2]],.318,steel,9)
      if(j===0||i===0||i===n){
        const axis=j===0?X:Z
        const p=[x,-2.771,q[2]]
        if(j===0?i<n:j<7)w.beam(p,add(add(p,axis,j===0?span:slab),Y,2.436),.247,.222,oiled,j===0?Z:X)
      }
    }
    if(i%2===0)w.prop('lifebuoy',[x+.847,y+.452,z+.297],0,1.018)
  }
  for(let x of [a,b]){
    guard(w,[x,y,z],[x,y,-79.974])
    for(let j=0;j<11;j++){
      const h=z+1.013+j*3.487
      w.prop('old_tyre',[x+(x===a?-.312:.312),-.712,h],PI/2,1.694,.264)
    }
  }
  guard(w,[a,y,z],[b,y,z])
  for(let [x,t] of [[a,gate-opening/2],[gate+opening/2,b]])w.box([(x+t)*.5,y-.041,-80.314],[t-x,.098,.492],oiled)
}
function festoon(w,p,q,sag,n){
  w.cable(p,q,sag,.024,tar,n)
  for(let i=1;i<n;i++){
    const t=i/n
    const h=add(mix(p,q,t),Y,-4*sag*t*(1-t))
    w.tube(h,add(h,Y,-.154),.019,tar,5)
    w.tube(add(h,Y,-.136),add(h,Y,-.267),.084,i%6===2?dirty:lens(),8,.069,true)
  }
}
function midwayLights(w){
  const {edge,level}=midway
  const m=level
  const points=[[100.23,m,-81.542],[100.21,m,-98.821],[100.19,m,edge+.674],[117.847,m,edge+.679],[136.052,m,edge+.689],
    [150.867,m,edge+.869],[150.79,m,-97.21],[150.764,m,-81.381],[140.233,m,-81.464],[130.553,m,-81.487],[115.613,m,-81.553]]
  const r=random(3815)
  const heads=[]
  for(let p of points){
    const head=add(p,Y,r(4.948,5.977))
    w.tube(p,add(head,Y,.243),.112,oxide,8,.091,true)
    w.tube(p,add(p,Y,.392),.206,tar,8,.127,true)
    w.tube(head,add(head,Y,.284),.132,rail,8,.087,true)
    w.obstacle(add(p,Y,2.266),[.206,4.573,.206],steel)
    heads.push(head)
  }
  for(const [i,p] of heads.entries()){
    const q=heads[(i+1)%heads.length]
    festoon(w,p,q,r(.952,1.579),Math.ceil(len(sub(p,q))/.827))
  }
  for(let [x,z,a] of [[103.071,-96.47,PI/2],[113.485,-115.945,0],[124.199,-115.931,.058],[146.675,-82.061,PI],[149.671,-100.363,-PI/2]]){
    furniture(w,'painted_wooden_bench',[x,m,z],a,1.599)
    w.prop('can_rusted',[x+.121,m+.014,z-.792],-.612)
  }
  furniture(w,'CoffeeCart_01',[108.978,m,-83.131],-2.859,1.418)
  furniture(w,'wooden_picnic_table',[114.117,m,-85.059],.314)
  furniture(w,'metal_trash_can',[115.937,m,-82.018],0,1.14)
  w.prop('trashbag',[116.427,m,-82.263],-.338,1.168)
  w.prop('old_tyre',[103.064,m,-101.284],1.318,1.794)
  w.prop('rubber_boots',[122.424,m,-115.919],-.424,1.062)
  coil(w,[120.646,m,-115.554],1.47,1.162)
  w.prop('life_jacket',[119.42,.261,-117.604],.182,1.384)
  furniture(w,'plastic_monobloc_chair_01',[131.111,m,-113.775],-.926)
  w.prop('binoculars',[131.114,m+.444,-113.777],.421)
  for(let p of [[117.461,.159,-84.743],[132.861,.147,-83.386],[105.431,.153,-102.332],[142.824,.149,-98.321]])
    litter(w,p,[3.296,1.491],r,12)
}
function booth(w,p,yaw){
  const f=new Frame(w,p,yaw)
  f.box([0,.499,0],[3.78,.992,2.646],rail,true,0,4)
  f.box([0,1.663,-1.287],[3.794,1.51,.103],oiled)
  f.box([0,1.828,-1.203],[2.866,.143,.194],slat)
  f.box([0,2.22,0],[3.881,.332,2.729],red)
  f.box([0,2.428,.168],[4.638,.147,3.494],slat)
  f.box([0,1.012,1.356],[4.108,.142,.677],M.boards)
  f.box([0,2.873,.097],[3.681,.902,2.219],rail)
  f.sign('pay',[0,2.885,1.222],3.023,.727)
  f.sign('strand',[0,.536,1.342],2.644,.57)
  for(const x of [-1.81,-.789,.792,1.819])for(let z of [-1.224,1.221])f.box([x,1.594,z],[.132,1.364,.112],oxide)
  for(let s of [-1,1]){
    f.box([s*1.786,1.547,0],[.048,1.199,2.361],{...M.grime,pass:'glass'})
    for(let i=0;i<3;i++)f.tube([s*1.778,1.019,i*.431-.414],[s*1.778,2.126,i*.431-.414],.021,tar,6)
    f.tube([s*1.905,2.367,.111],[s*1.905,3.612,.111],.057,zinc,8,.039,true)
    f.face([s*1.905,3.134,.124],[s*1.905,3.624,.124],[s*2.757,3.437,.091],null,s<0?red:yellow)
    wallLamp(f,[s*1.684,.679,1.411],s===1?null:[.121,.084,.037])
  }
  f.prop('CashRegister_01',[1.163,1.081,1.082],.01,.842)
  f.prop('vintage_oil_lamp',[-1.394,1.079,1.281],.79,.818)
  f.prop('wall_clock',[-.812,1.549,-1.141],0,1.468)
  sheet(f,'press0',[.336,1.081,1.414],.34,1.137)
  f.sign('listening',[-.135,1.549,-1.211],1.229,.753,0,'paper')
  lamp(f,[.075,1.869,.334],.161,.311)
  furniture(f,'plastic_monobloc_chair_01',[-2.518,0,.696],1.183)
  f.prop('trashbag',[2.429,.018,.147],1.18,1.354)
}
export function pier(w){
  deck(w)
  midwayLights(w)
  booth(w,[141.819,midway.level,-87.916],-.98)
  const f=new Frame(w,wheelFoot,bearing)
  boarding(f)
  supports(f)
}
