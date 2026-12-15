// Herring Row. Aisles under the canvas lead up from the tram sheds to Windrow.
import {X,Y,Z,PI,TAU,M,mat,add,mix,steel,tar,random,rot} from './build.js'
import {Frame} from './frame.js'
import {fabric} from './cloth.js'
import {lamp,furniture,litter,sheet,mug,cream,red,green,letter,bottle,dirty,rubber} from './objects.js'
import {bed,turf,tree,drape} from './reclamation.js'
import {scalePan} from './sorting.js'
import {coil,string,twine,net,float,blaze,pacific,vermilion} from './rope.js'
import {scatter} from './fragments.js'
import {drum} from './beacons.js'
import {car} from './motor.js'
import {mound} from './damage.js'
import {countingRail} from './tally.js'
import {skiff} from './skiff.js'
import {pine,shoreTree} from './wood.js'

const teal=mat('plate',0x547b79,1.518)
const girder=mat('rust',0x885b3f,1.527)
const brass=mat('iron',0xbda16d,.737)
const marine=mat('grime',0x254051,1.33)
const boards=mat('boards',0xb7a27e,.952)
const pale=mat('grime',0xefdec1,1.37)
const stone=mat('cement',0xb1a791,1.412)
const apron=mat('cobbles',0xb1b8b1,1.679)
const old=mat('wood',0x9b7b51,1.758)
const raw=mat('bark',0x987652,.928)
const dark=mat('plate',0x404844,.963)
const glint=mat('grime',0xdfbc83,.773)
const gold={...mat('grime',0xe8af3c,.823),layer:50}
const salt=mat('plate',0xadb9b3,.713)
const netting=mat('plate',0x4f614b,.574)
const edge=.117
export const stalls=[
  [-135.776,46.223,.5],[-135.768,51.478,.505],[-135.69,56.762,.502],[-135.662,62.113,.482],
  [-124.394,46.277,-.499],[-124.381,51.581,-.492],[-123.641,57.08,-.475],
]

function gate(w,back){
  const z=back?65.152:42.078
  const f=new Frame(w,[-130,0,z],back?0:PI)
  const h=4.29,span=4.589
  const arc=(i,d=0)=>[span*Math.sin(PI*i/32),h+d+1.819*Math.cos(PI*i/32),0]
  for(let s of [-1,1]){
    const x=s*span
    f.tube([x,0,0],[x,h+.939,0],.136,teal,12,.115,true)
    f.obstacle([x,2.242,0],[.416,4.492,.416],girder)
    f.tube([x,0,0],[x,.671,0],.303,stone,8,.29,true)
    f.tube([x,.593,0],[x,1.183,0],.224,teal,9,.139,true)
    for(let y of [.756,1.183,h-.516,h-.042,h+.864]){
      f.tube([x,y,0],[x,y+.079,0],.192,brass,9,.202,true)
    }
    f.tube([x,5.218,0],[x,5.529,0],.136,girder,9,.037,true)
    f.beam([x,h-.933,0],[x-s*1.001,h+.033,0],.142,.123,teal)
    const centre=[x-s*.353,h-.328,0]
    for(let i=0;i<12;i++){
      const p=j=>add(centre,[Math.sin(TAU*j/12),Math.cos(TAU*j/12),0],.268)
      f.beam(p(i),p(i+1),.037,.057,girder)
    }
    f.sign('stripe',[x,1.329,.154],.217,.864)
    f.box([x,1.334,.12],[.243,.881,.067],teal)
  }
  f.box([0,h+.012,0],[span*2+.611,.162,.245],girder)
  for(let i=-16;i<16;i++){
    f.beam(arc(i),arc(i+1),.189,.192,teal)
    if(i>-16&&i%2===0){
      const a=arc(i)
      f.beam([a[0],h,0],a,.051,.086,brass)
    }
    if(Math.abs(i)>7)f.beam(arc(i),[arc(i+Math.sign(-i))[0],h,0],.039,.049,dark)
  }
  if(!back){
    f.box([0,h+.719,.048],[6.916,1.396,.184],teal)
    for(let s of [-1,1])f.sign('herring',[0,h+.718,.049+s*.104],6.831,1.315,s<0?PI:0)
    for(let j of [-1,0,1]){
      f.beam([2.77*j,5.552,.049],[2.77*j,5.828,.788],.033,.031,steel,X)
      lamp(f,[2.77*j,5.539,.786],.213,.292,j===0?[.49,.388,.262]:null)
    }
    drape(f,[3.71,4.597,.23],0,1.083,1.324,random(581))
    string(f,[-span,4.136,-.132],[span,4.138,-.095],.56,21)
  }else{
    drape(f,[-2.781,4.673,.059],0,3.673,1.249,random(714))
    net(f,[-4.519,4.186,.212],[-2.144,4.211,.279],2.51,1.572,.389,192)
  }
}

function fishBox(w,p,yaw,k=0){
  const f=new Frame(w,p,yaw)
  const m=k%3===1?teal:k%3===2?boards:M.boards
  f.box([0,.037,0],[.793,.068,.545],boards)
  for(let i=0;i<3;i++)for(let s of [-1,1]){
    const y=.069+i*.097
    f.box([0,y,.262*s],[.804,.078,.027],m)
    f.box([s*.389,y,0],[.03,.081,.512],m)
    if(i===0)for(let z of [-.227,.227])f.box([s*.353,.16,z],[.044,.31,.043],raw)
  }
  f.sign('serial'+k%4,[.109,.156,.278],.254,.073,0,'paint')
}
function trap(w,p,yaw){
  const f=new Frame(w,p,yaw)
  const point=(i,z)=>[.39*Math.sin(PI*(i/16-.5)),.107+Math.cos(PI*(i/16-.5))*.413,z]
  f.box([0,.06,0],[.808,.118,1.28],M.boards)
  for(let z of [-.609,0,.609]){
    for(let j=0;j<16;j++)f.tube(point(j,z),point(j+1,z),.021,steel,5)
  }
  for(let i=0;i<=16;i++)f.beam(point(i,-.647),point(i,.647),.051,.037,i%4?boards:raw,Y)
  f.detail(19,()=>{
    for(let i=1;i<16;i++){
      const a=point(i,.601),b=add([0,.259,.391],[a[0],a[1]-.23,0],.286)
      f.tube(a,b,.006,netting,4)
      const v=point(i+1,.601)
      f.tube(b,add([0,.259,.391],[v[0],v[1]-.23,0],.286),.009,twine,4)
    }
  })
  f.obstacle([0,.226,0],[.751,.456,1.273],boards)
}

function timber(f,a,b){
  f.beam(a,b,.122,.117,boards)
  for(let y of [.966,1.912]){
    if(b[1]<y)continue
    const p=mix(a,b,y/b[1])
    f.tube(p,add(p,Y,.037),.095,twine,8)
    f.tube(add(p,Y,.042),add(p,Y,.067),.094,raw,9)
  }
}
function stand(f,i){
  const broken=i===2||i===6
  const r=random(115*i+48),half=2.378
  const colour=[0x982f25,0x1a5154,0x96703c,0x604e45,0x2a4554,0x90412c,0x2e655f][i]
  const cloth={panels:14,tear:i===2?.625:i===6?.359:i===1?.83:0,stripe:0xd0c59b}
  const anchors=[]
  for(const s of [-1,1]){
    const fall=broken&&s===(i===2?1:-1)
    const x=half*s,y=r(2.489,2.86)
    const rear=[x,3.465,-1.831],a=[x,0,1.816]
    const front=fall?[x*.714,.784,2.37]:[x+.073*s,y,1.874]
    anchors.push(rear,front)
    for(const b of [rear,front]){
      const from=b===front?a:[x,0,-1.83]
      timber(f,from,b)
      f.obstacle(mix(from,b,.5),[.144,b[1],.147],boards)
      f.box(add(from,Y,.056),[.29,.109,.29],stone)
    }
    f.beam(rear,front,.124,.117,old,Y)
    if(!fall)f.beam(add(front,Y,-.635),mix(front,rear,.26),.081,.067,boards,X)
    if(fall){
      f.beam(front,[x*.747,.031,1.071],.088,.086,old)
      f.beam(front,[x*.53,.042,.012],.111,.088,boards)
    }
  }
  const [a,c,b,d]=anchors
  f.beam(a,b,.133,.121,boards)
  f.beam(c,d,.119,.132,boards)
  const roof=fabric(f,a,b,c,d,colour,broken?.322:.171,.072,7,cloth)
  for(let k=0;k<42;k++){
    const s=k/42,t=(k+1)/42
    if(cloth.tear&&Math.abs(s-cloth.tear)<.083)continue
    const u=roof(s,1),v=roof(t,1)
    const at=(p,x)=>add(p,[0,-.331+.054*Math.cos(14*PI*x),.039],1)
    f.face(u,v,at(v,t),at(u,s),k%6<3?mat('grime',colour,.661):dirty)
  }
  if(!broken){
    const colour=i%2?0x6a7568:0xb19368
    if(i!==3&&i!==5){
      fabric(f,a,b,[-half,.149,-1.842],[half,.248,-1.834],colour,.121,.057,5)
      f.obstacle([0,1.745,-1.812],[half*2,3.41,.131],boards)
    }else net(f,a,b,4.72,1.907,.339,37*i)
    if(i===0||i===4){
      string(f,add(c,Y,-.167),add(d,Y,-.161),.149,9)
      lamp(f,[-.932,2.076,.723],.204,1.039,i===0?[.687,.326,.147]:[.316,.229,.161])
    }
  }else{
    f.cable(a,[.612,.107,-1.167],.154,.029,twine)
    f.cable(b,[-.614,.04,-1.344],.217,.026,tar)
    f.obstacle([i===2?.91:-.91,.834,.612],[2.937,1.64,2.426],boards)
  }
}
function table(f,i){
  const y=.995
  for(let s of [-1,1])for(let z of [.669,1.431]){
    const x=1.754*s
    f.box([x,.483,z],[.122,.946,.123],teal)
    f.beam([x,.299,z],[x-s*.461,.944,z],.071,.074,boards)
  }
  for(let j=0;j<6;j++)f.box([0,y-.039,.522+j*.213],[4.121,.078,.21],j%3?boards:M.boards)
  f.box([0,.739,1.535],[4.114,.365,.071],teal)
  f.box([0,.897,1.579],[4.18,.093,.05],salt)
  f.box([0,.086,1.237],[3.761,.136,.382],M.boards)
  f.obstacle([0,.517,1.065],[4.074,.983,1.193],boards)
  f.box([1.392,.687,1.609],[.669,.516,.064],dark)
  f.sign('catch'+i%4,[1.392,.685,1.647],.649,.484)
  fishBox(f,[1.345,y,.918],.086,i)
  if(i===0||i===5){
    scalePan(f,[-1.374,y,.972],i===0?.133:-.538,i===0?.566:15.39)
    mug(f,[-.692,y,1.457],cream)
  }else{
    fishBox(f,[-1.369,y,1.108],-.116,i+1)
    f.prop('plastic_crate_01',[-1.186,y+.073,1.083],-.038,1.072)
  }
  if(i===0){
    const p=[.174,y,1.277]
    letter(f,28,p,-.12)
    bottle(f,[.642,y,.821],2,1.42)
    f.prop('binoculars',[-.368,y,1.083],.524,.863)
    furniture(f,'folding_wooden_stool',[-.491,0,-.523],.49,1.365)
    f.prop('lifebuoy',[1.106,1.223,-1.624],.204,1.518)
    f.prop('rubber_boots',[.434,.01,-.368],.316,.883)
    f.sign('lost',[-1.23,1.419,-1.614],.343,.49,0,'paper',0,-.025)
  }else if(i===1||i===4){
    coil(f,[.12,y,1.263],.321,6,i*91)
    furniture(f,'metal_trash_can',[-1.311,0,-1.141],.027,1.034)
    furniture(f,'plastic_crate_01',[.368,0,-.998],.611,1.835)
    f.prop('hand_truck',[1.536,0,-.929],.255,1.143)
    for(let j=0;j<4;j++){
      float(f,[-.414+.31*j,y+.284,.717],.821,j%2?vermilion:blaze)
    }
  }else{
    f.prop('portable_searchlight',[.576,y,.756],.325,1.137)
    sheet(f,'press2',[.118,y,1.067],.061,1.5)
    f.prop('can_rusted',[-.133,y,.898],.71,1.275)
    f.prop('metal_jerrycan',[-1.688,0,.26],-.122,1.173)
    furniture(f,'wooden_crate_02',[1.638,0,-.616],.013,1.064)
    furniture(f,'trashbag',[.766,0,-.212],.311)
  }
  f.prop('plastic_crate_01',[1.219,.004,.716],-.205,1.532)
  f.prop('plastic_crate_01',[1.305,.399,.668],-.015,1.147)
  litter(f,[.663,.004,2.236],[.708,.512],random(681*i),5)
}

function collapse(f,i){
  const side=i===2?-1:1
  const r=random(92*i+215)
  for(let x of [-1.661,1.381]){
    f.beam([x,.987,-1.847],[x*.696,.11,1.583],.111,.092,boards,X)
    f.beam([x,.521,-1.822],[x*.82,.161,1.257],.114,.14,old,X)
  }
  for(let j=0;j<12;j++){
    const z=r(-1.44,1.112),a=r(.039,.639)
    f.beam([-1.947,r(.063,.429),z],[r(.744,2.466),r(.081,.454),z+a],.196,.058,j%3?old:M.boards,Y)
  }
  fishBox(f,[side*.467,.199,.916],.676,2)
  trap(f,[side*1.513,.018,-.878],.21)
  f.prop('lifebuoy',[-.724,.273,.044],.352,.959,0,-1.153)
  f.prop('trashbag',[1.44,.151,1.058],.61,1.129)
  f.prop('plastic_crate_01',[1.329,.376,.68],.144,1.25,.852,-.562)
  f.prop('old_tyre',[-1.365,.148,.962],-.787,1.115,.309,.583)
  bed(f,[side*.836,0,1.289],[1.131,1.298],random(481+i))
}

function aisles(w){
  for(const s of [-1,1]){
    const x=-130+5.972*s
    w.box([x,.037,53.564],[6.326,.16,22.643],apron,true,0,3)
    for(let j=0;j<17;j++){
      const z=42.906+j*1.327
      w.box([x-s*3.158,.057,z],[.228,.132,1.311],j%3?stone:teal)
    }
    w.box([x-s*3.24,.131,53.525],[.07,.008,22.338],gold)
    for(let z of [42.992,64.271]){
      w.tube([x+s*2.683,edge,z],[x+s*2.683,.988,z],.109,teal,11,.124,true)
      w.obstacle([x+s*2.682,.514,z],[.244,.928,.244],teal)
    }
  }
  for(const [i,[x,z,angle]] of stalls.entries()){
    const f=new Frame(w,[x,edge,z],PI*angle)
    stand(f,i)
    if(i!==2&&i!==6)table(f,i)
    else collapse(f,i)
    if(i%2===0)scatter(w,[x,edge,z-.885],[3.117,1.212],115,.123,random(381+i),[8,9,10,6])
  }
  // Separate insulators every few metres. The cables dip over the aisle.
  for(const [x,z,y] of [[-130.23,44.619,3.159],[-130,50.076,3.248],[-130,59.095,3.046]]){
    const a=[x-4.052,y,z],b=[x+4.026,y+.117,z+.316]
    string(w,a,b,.589,14,z<55)
    for(let side of [-1,1]){
      const p=side===-1?a:b
      w.tube([p[0],edge,p[2]],p,.037,tar,8)
      w.obstacle([p[0],1.48,p[2]],[.077,2.851,.079],tar)
    }
  }
  furniture(w,'CoffeeCart_01',[-124.871,edge,62.36],-1.394,1.373)
  furniture(w,'plastic_monobloc_chair_01',[-123.555,edge,62.291],-1.903)
  furniture(w,'metal_trash_can',[-123.116,edge,63.888],.145)
  w.prop('trashbag',[-123.739,edge,64.401],1.128,1.015)
  scatter(w,[-129.581,0,57.948],[2.651,7.156],423,.119,random(1184),[10,4,7,9])
}

function rig(w,x,z,angle){
  const f=new Frame(w,[x,0,z],angle)
  for(const a of [-1,1]){
    const x=a*2.536
    f.tube([x,0,0],[x,3.331,0],.084,old,9,.068,true)
    f.tube([x,.021,0],[x,.584,0],.141,teal,10,.113,true)
    f.obstacle([x,1.544,0],[.173,3.074,.174],old)
    f.beam([x,2.129,0],[x*.672,3.112,0],.089,.096,boards)
  }
  f.box([0,3.11,0],[5.623,.181,.156],boards)
  f.obstacle([0,1.818,.053],[5.124,2.281,.156],boards)
  net(f,[-2.501,3.065,0],[2.576,3.032,0],5.077,1.848,.311,54967)
  for(let j=0;j<3;j++){
    const x=1.615+.329*j,y=1.751+Math.sin(j*5.181)*.437
    f.cable([x,3.149,0],[x,y+.153,.207],.011,.014,twine,6)
    float(f,[x,y,.235],.87,j===1?pacific:blaze)
  }
  coil(f,[-1.357,0,.626],.471,9,197)
  furniture(f,'wooden_crate_02',[1.458,0,.791],1.634,1.21)
  fishBox(f,[1.565,.563,.704],.158,2)
  trap(f,[-.641,0,-1.193],1.321)
}
function landings(w){
  const r=random(6206)
  // Flotsam caught in the timber frames behind the market.
  rig(w,-115.174,46.541,1.541)
  rig(w,-143.746,53.418,-1.409)
  skiff(w,[-114.031,.078,52.065],.487,-.133,0)
  skiff(w,[-145.861,.062,45.533],-2.194,.189,1,true)
  trap(w,[-145.184,0,49.136],1.141)
  trap(w,[-146.772,0,49.173],1.582)
  trap(w,[-146.147,.492,49.098],1.668)
  trap(w,[-111.924,.006,49.609],.526)
  trap(w,[-111.003,.002,49.238],.347)
  fishBox(w,[-115.344,0,50.107],.28,1)
  fishBox(w,[-115.413,.283,50.146],-.036,3)
  coil(w,[-112.863,0,50.061],.321,5,791)
  furniture(w,'industrial_storage_cart',[-116.431,0,59.276],.47,1.28)
  furniture(w,'wooden_crate_02',[-118.721,0,57.911],-1.856,1.113)
  furniture(w,'metal_trash_can',[-119.617,0,59.875],1.173)
  furniture(w,'painted_wooden_bench',[-112.758,0,63.138],.062,1.938)
  drum(w,[-116.972,0,61.924],1.039,.764)
  furniture(w,'folding_wooden_stool',[-116.198,0,62.962],-.374,1.014)
  furniture(w,'plastic_monobloc_chair_01',[-118.476,0,61.828],1.578)
  w.prop('metal_jerrycan',[-118.817,.013,60.625],1.259,1.228)
  w.prop('rubber_boots',[-118.401,.003,62.638],.926,1.047)
  litter(w,[-117.947,.009,62.269],[2.37,1.269],random(1126))
  for(let x of [-141.017,-120.059]){
    for(let j=0;j<6;j++){
      const z=45.922+j*2.453
      const p=[x+r(-.17,.17),.003,z]
      if(j%3===0){
        furniture(w,'barrel_03',p,r(0,TAU))
        w.prop('metal_jerrycan',add(p,Z,.498),r(0,TAU),1.217)
      }else if(j%3===1){
        w.prop('trashbag',p,r(0,TAU),1.131)
        w.prop('trashbag',add(p,Z,.471),r(0,TAU),1.197)
      }else furniture(w,'wooden_crate_02',p,r(-.698,.766))
    }
  }
  car(w,[-133.683,-.025,37.506],-1.366,7,3)
  car(w,[-110.249,-.042,33.821],.642,4,2)
  car(w,[-146.894,-.037,59.873],.574,2,3)
  furniture(w,'covered_car',[-111.253,0,13.736],-.164,1.071)
  furniture(w,'concrete_road_barrier',[-140.498,0,38.173],.134,1.086)
  furniture(w,'concrete_road_barrier',[-142.683,0,37.623],-.569,1.034)
  furniture(w,'metal_trash_can',[-132.108,0,34.927],.021)
  furniture(w,'portable_generator',[-120.453,0,34.786],.153,1.357)
  w.cable([-120.661,.477,34.778],[-120.442,3.54,33.901],.183,.023,tar)
  w.prop('hand_truck',[-137.833,.008,34.51],-.624,1.122)
  furniture(w,'wooden_crate_02',[-139.023,0,34.817],1.438,1.177)
  furniture(w,'cardboard_box_01',[-138.742,.548,34.761],.014,1.172)
  w.prop('trashbag',[-134.629,0,34.681],.316,1.238)
  w.prop('trashbag',[-134.129,0,34.749],.041,1.183)
}

function wash(w){
  const r=random(7278),v=random(1056)
  for(const [x,z,s,i] of [
    [-148.631,35.169,.928,1],[-150.554,46.844,1.272,2],[-146.016,54.627,1.271,2],[-148.842,61.919,.984,0],
    [-140.875,62.718,.711,1],[-140.544,52.534,1.264,2],[-108.591,13.794,.586,1],[-109.847,18.996,1.218,2],
    [-115.189,40.896,.613,1],[-117.208,48.757,1.117,2],[-110.817,56.699,.819,2],[-111.417,60.435,.546,1],
    [-121.179,67.185,1.267,2],[-147.773,22.217,.615,0],[-152.139,15.197,1.047,0],
  ]){
    const a=r(0,TAU),p=[x,-.08,z]
    if(!i)pine(w,p,s,a)
    else if(i===1)tree(w,p,s,a)
    else shoreTree(w,p,s,a,s>1.283?1:0)
    const d=i===2?1.876:3.378
    bed(w,[x,0,z],[d*r(.83,1.108),d*r(.841,1.287)],v,1.277)
    w.prop('root_cluster_01',[x,-.134,z],a,.416*s)
  }
  for(let [x,z,a,b,h] of [[-136.897,40.259,1.683,1.211,.662],[-108.932,30.228,1.812,2.173,.843],
     [-152.417,39.375,3.331,2.371,1.86],[-151.886,54.174,3.716,4.33,2.268],[-109.932,54.063,1.222,1.58,.713]]){
    mound(w,x,z,a,b,h,r)
  }
  for(let [x,z,rx,rz] of [[-121.339,35.487,1.735,1.318],[-141.091,36.214,2.147,1.71],
    [-133.736,37.203,2.753,1.142],[-127.407,42.055,1.351,2.732],[-132.237,56.112,.929,2.652],
    [-125.013,65.889,2.341,.832],[-111.103,32.581,.659,3.105],[-113.07,52.423,2.351,.972],
    [-142.55,50.751,1.418,2.3],[-146.764,60.401,1.225,2.724],[-144.727,46.837,2.407,1.238]]){
    bed(w,[x,0,z],[rx,rz],v)
    scatter(w,[x,.003,z],[rx*1.5,rz*1.5],138,.183,v,[1,3,6,8,10])
  }
  for(let side of [-1,1]){
    for(let i=0;i<21;i++){
      if(i>14&&side===1)continue
      if(v()<.32)continue
      turf(w,[-130+side*2.621,0,43.71+1.017*i],.669,12,v,i%3===1)
    }
    for(let i=0;i<7;i++){
      const p=[-130+side*(4.389+i*1.813),.014,34.376]
      turf(w,p,.472,17,v,true)
      scatter(w,p,[1.272,.768],36,.221,v,[3,4,6,7,8,9])
    }
  }
}
export function market(w){
  w.rooms.push({name:'stalls',p:[-130,1.618,53.474],half:[8.671,3.039,11.299],yaw:0,shelter:.583})
  gate(w,false)
  gate(w,true)
  countingRail(w)
  aisles(w)
  landings(w)
  wash(w)
}
