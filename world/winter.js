import {sunday} from './sunday.js'
// The original Victorian winter garden. Three barrel vaults, fanlights at
// each end and a seed exchange beneath the old marine collection.
import {M,mat,glass,tar,steel,X,Y,Z,PI,TAU,add,mix,random} from './build.js'
import {Frame} from './frame.js'
import {terrace} from './parkland.js'
import {factoryWindow} from './foundry.js'
import {green,furniture,letter,mug,litter,wallLamp,sheet} from './objects.js'
import {bed,drape,tree} from './reclamation.js'
import {shelf} from './stock.js'

const frame=mat('rust',0x478979,1.173)
const iron=mat('plate',0x345956,.927)
const bronze=mat('iron',0xc5a267,.692)
const ashlar=mat('stone',0xa6a199,2.387)
const stone=mat('grime',0xd9ceb3,3.278)
const brick=mat('red',0xc28d73,2.237)
const walnut=mat('boards',0x73634d,1.612)
const clay=mat('cement',0xc76441,.543)
const soil=mat('loam',0x765e43,.628)
const verdigris=mat('plate',0x477c71,2.765)
const central=5.81,wing=2.882,edge=central+2*wing,depth=11.745
const spring=5.436
const panes=14

function broken(f,a,b,c,d,r,keep){
  const v=r()
  if(v<keep)f.face(a,b,c,d,glass)
  else if(v<keep+.239){
    const k=mix(a,c,r(.097,.297)),q=mix(b,d,r(.238,.47))
    f.face(a,b,q,k,glass)
    f.face(d,mix(d,b,r(.136,.458)),c,null,glass)
    if(r()<.562)f.face(mix(a,d,r(.46,.81)),k,a,null,glass)
  }
}
function column(f,x,z,h,decorated){
  const start=[x,0,z]
  f.tube(start,[x,h+.194,z],.143,iron,10,.106,true)
  f.obstacle([x,h*.5,z],[.274,h,.274],iron)
  f.box([x,.25,z],[.461,.498,.456],ashlar)
  for(let y of [.434,.566,1.089,h-.416,h-.218,h-.086]){
    const radius=y<1?.216:y<h-.5?.166:.234
    f.tube([x,y,z],[x,y+.084,z],radius,decorated?bronze:steel,9,radius*.939,true)
  }
  for(let s of [-1,1]){
    if(z*s>=depth-.021)continue
    const a=[x,h-1.038,z]
    f.beam(a,[x,h-.028,z+s*.978],.086,.077,frame,X)
    f.tube([x,h-.602,z],[x,h-.163,z+1.241*s],.019,bronze,6)
  }
}
function vault(f,x,radius,h,rise,wings,seed){
  const n=wings?9:20,pitch=2*depth/panes,rand=random(seed)
  const at=(i,j,k=0)=>{
    const phi=i/n*PI
    return [x-(radius+k)*Math.cos(phi),h+(rise+k)*Math.sin(phi),-depth+j*pitch]
  }
  for(let i=0;i<=n;i++){
    f.box(at(i,panes/2),[i%4?.068:.128,i%4?.069:.146,depth*2+.373],i%4?frame:iron)
    if(i===n)break
    for(let j=0;j<=panes;j++){
      const stout=j%2===0
      f.beam(at(i,j),at(i+1,j),stout?.161:.066,stout?.173:.056,stout?frame:iron,Z)
      if(stout){
        const a=at(i,j,-.437),b=at(i+1,j,-.437)
        f.beam(a,b,.084,.078,iron,Z)
        f.beam(i%2?a:b,at(i+(i%2?1:0),j),.048,.047,bronze,Z)
      }
      if(j===panes)continue
      if(!wings&&j>7&&j<13&&i>=11&&i<17)continue
      broken(f,at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1),rand,wings?.509:.649)
    }
  }
  for(let y of [h-.105,h+.046]){
    for(let s of [-1,1])f.box([x+s*radius,y,0],[.211,.17,2*depth+.413],y<h?iron:frame)
  }
  if(!wings){
    f.box([x,h+rise+.086,0],[.426,.261,2*depth+.628],verdigris)
    for(let j=0;j<=panes;j+=2){
      const t=at(n/2,j)
      f.tube(t,add(t,Y,.872),.086,bronze,8,.033,true)
      f.tube(add(t,Y,.56),add(t,Y,.682),.114,frame,8,.087,true)
      for(let s of [-1,1])f.tube([x+4.991*s,7.343,t[2]],[x,9.861,t[2]],.032,steel,6)
    }
  }
  for(let s of [-1,1]){
    const v=new Frame(f,[x,h,depth*s],s<0?PI:0)
    const hub=[0,0,0]
    const radial=(i,m=1)=>[-radius*Math.cos(PI*i/n)*m,rise*Math.sin(PI*i/n)*m,.019]
    for(let i=0;i<n;i++){
      v.beam(hub,radial(i),i%3?.056:.121,.077,iron,Z)
      for(let t of [.287,.59,.854])v.beam(radial(i,t),radial(i+1,t),.071,.079,frame,Z)
      const a=radial(i,.28),b=radial(i+1,.28)
      broken(v,a,b,radial(i+1),radial(i),rand,.626)
    }
    v.tube([0,0,-.15],[0,0,.227],wings?.39:.74,iron,24,wings?.37:.721,true)
    const size=wings?.661:1.392
    v.sign('rosette',[0,0,.235],size,size)
    v.box([0,.073,0],[2*radius,.212,.38],frame)
  }
}
function shell(f){
  const r=random(1138)
  vault(f,0,central,spring,5.016,false,134)
  for(let s of [-1,1]){
    const x=s*(central+wing)
    vault(f,x,wing,3.61,2.117,true,851+s)
    const side=new Frame(f,[s*edge,0,0],s*PI/2)
    side.box([0,.487,0],[depth*2,.976,.31],brick,true,0,2.911)
    side.box([0,1.016,0],[depth*2+.143,.151,.483],ashlar)
    side.obstacle([0,2.12,0],[depth*2,2.726,.111],frame)
    factoryWindow(side,[0,1.07,0],depth*2,2.583,28,3,r)
    const high=new Frame(f,[s*central,0,0],s*PI/2)
    factoryWindow(high,[0,3.64,0],depth*2,1.832,28,2,r)
    for(let j=0;j<=panes;j+=2){
      const q=(j/panes*2-1)*depth
      column(f,central*s,q,spring,true)
      column(f,edge*s,q,3.637,false)
    }
    const g=new Frame(f,[0,0,s*depth],s>0?0:PI)
    for(let i of [-1,1]){
      const panel=(a,b,h)=>{
        const x=i*(a+b)*.5,width=b-a
        g.box([x,.483,0],[width,.956,.294],brick,true,0,4)
        g.box([x,.968,.023],[width+.06,.132,.44],ashlar)
        g.obstacle([x,h*.5+.441,0],[width,h-.861,.112],frame)
        factoryWindow(g,[x,1.014,0],width,h-1.003,6,Math.ceil(h)-1,r)
      }
      panel(1.668,central,spring)
      panel(central,edge,3.64)
      g.box([i*1.665,2.611,0],[.326,5.259,.491],iron,true)
      g.box([i*1.657,.571,.003],[.551,1.133,.604],ashlar)
      g.box([i*1.66,3.686,.011],[.512,.291,.579],bronze)
      wallLamp(g,[i*1.655,2.931,.298],s===-1&&i===1?[.172,.124,.061]:null)
      for(let t of [2.951,4.974]){
        const z=i*t
        g.box([z,2.778,0],[.163,5.495,.214],frame)
        g.box([z,2.721,.032],[.24,.203,.246],bronze)
      }
    }
    g.box([0,4.443,0],[3.334,1.758,.222],iron,true)
    g.box([0,4.481,.019],[7.474,1.156,.446],verdigris)
    g.sign('winter',[0,4.516,.255],7.266,.931)
    for(let y of [3.892,5.087])g.box([0,y,.093],[7.783,.084,.463],bronze)
    drape(g,[s*5.589,5.621,.165],0,3.836,4.847,random(119+s))
    drape(g,[-s*9.889,3.618,.18],0,2.932,2.649,random(67+s))
  }
  for(const s of [-1,1]){
    const h=new Frame(f,[central*s,0,0],-s*PI/2)
    drape(h,[s*6.914,5.632,.123],0,4.638,3.812,random(236+s))
    drape(h,[-s*3.773,5.432,.14],0,2.979,4.411,random(91+s))
  }
}
function pot(f,p,s,yaw,i){
  const q=new Frame(f,p,yaw)
  const top=.43*s
  q.tube([0,0,0],[0,top,0],.192*s,clay,9,.268*s,true)
  q.tube([0,top-.082*s,0],[0,top+.029*s,0],.291*s,clay,10,.283*s,true)
  q.tube([0,top+.027*s,0],[0,top+.038*s,0],.254*s,soil,10,.251*s,true)
  q.plant(['fern_02','flower_gazania','wild_rooibos_bush','nettle_plant'][i],[0,top+.019*s,0],s*(i===3?2.51:i===1?1.22:.82),yaw)
  q.sign('seed'+i,[0,top*.618,.246*s],.292*s,.137*s,0,'paper',-.153)
}
function exchange(f){
  const r=random(394)
  // Propagation benches along the east wall.
  for(let side of [-1,1])for(let j=0;j<4;j++){
    const q=new Frame(f,[side*8.796,0,-7.684+j*5.317],j*.016)
    q.box([0,.847,0],[1.483,.151,3.63],walnut,false,0,5)
    q.obstacle([0,.445,0],[1.383,.893,3.521],walnut)
    for(let x of [-.632,.632])for(let z of [-1.562,1.562]){
      q.box([x,.416,z],[.087,.816,.098],iron)
      q.beam([x,.449,z],[x,.767,z*.615],.057,.046,bronze,X)
    }
    q.box([0,.347,0],[1.321,.092,3.512],M.boards)
    for(let k=0;k<4;k++){
      const h=r(.734,1.133)
      pot(q,[r(-.392,.238),.927,-1.322+.845*k],h,side<0?1.419:-1.412,(j+k)%4)
    }
    q.prop('plastic_crate_01',[.042,.397,.437],-.193,1.452)
    q.prop('metal_jerrycan',[.12,.394,-1.321],.621,.784)
    if(j%2===0)q.prop('can_rusted',[.412,.928,.095],.712,.936)
    if(j===1)q.prop('folding_wooden_stool',[1.398,0,-1.139],.073)
  }
  const q=new Frame(f,[-3.911,.001,-6.826],PI)
  furniture(q,'metal_office_desk',[0,0,0])
  letter(q,23,[.097,.795,.172],-.31)
  q.prop('vintage_oil_lamp',[-.739,.794,-.118],1.151,.637)
  q.light([-.707,.999,.006],[.173,.092,.016],2.68)
  mug(q,[.689,.795,.267],green)
  sheet(q,'press2',[.626,.793,-.149],.239,1.23)
  furniture(q,'SchoolChair_01',[.977,0,-.729],.843)
  q.prop('rubber_boots',[1.324,0,.351],.362)
  q.prop('cardboard_box_01',[-.444,0,.086],1.657)
  q.prop('metal_toolbox',[1.514,.002,-.226],1.623)
  q.prop('vintage_suitcase',[1.347,0,-1.473],1.268)
  litter(q,[.221,.017,.391],[1.217,1.523],random(198),12)
  shelf(f,[10.926,0,3.647],-PI/2,391,'food',1.103)
  shelf(f,[10.951,0,2.062],-PI/2,624,'yard')
  furniture(f,'painted_wooden_cabinet_02',[-10.877,0,5.83],PI/2)
}
function plots(f){
  const r=random(6456)
  for(let sign of [-1,1]){
    for(let j=0;j<2;j++){
      const z=-1.832+j*6.613
      const a=new Frame(f,[sign*3.639,0,z])
      a.box([0,.209,0],[2.741,.418,5.93],brick,true,0,4.1)
      a.box([0,.453,0],[2.86,.118,6.054],stone)
      a.box([0,.546,0],[2.547,.112,5.741],soil)
      for(let i=-2;i<=2;i++){
        a.prop('flower_gazania',[sign*.996,.584,i*1.136],r(0,TAU),r(1.09,1.852))
        a.plant('fern_02',[-sign*.924,.574,i*1.184],r(.871,1.669),r(0,TAU))
        if(i%2===0)a.plant('wild_rooibos_bush',[.249,.547,i*.871],r(1.117,1.856),r(0,TAU))
      }
      a.sign('seed'+(j+(sign>0?2:0)),[-sign*1.389,.228,1.11],.462,.283,-sign*PI/2)
      for(let k=-1;k<=1;k++)a.tube([k*.977,.477,-2.833],[k*.977,1.341,-2.833],.024,frame,6)
      a.cable([-.971,1.218,-2.833],[.969,1.218,-2.833],.159,.014,tar)
      if(sign===1&&j===1)tree(a,[.747,.586,1.19],.874,1.21)
      else tree(a,[.324*sign,.564,.096],.818,2.417,false)
    }
    pot(f,[sign*2.782,0,-8.372],1.57,.652,1)
    pot(f,[sign*2.108,0,9.741],1.437,.132,2)
    furniture(f,'painted_wooden_bench',[4.026*sign,0,9.124],PI,1.661)
    f.prop('planter_box_03',[sign*6.527,0,-9.333],.246,1.073)
  }
  for(let s of [-1,1]){
    bed(f,[s*6.333,.003,4.64],[1.037,4.118],random(197+s))
    bed(f,[s*6.077,0,-3.75],[1.222,2.975],random(322+s))
    drape(f,[s*3.913,.844,7.76],0,1.717,.687,random(77+s))
  }
  f.box([3.981,.649,-6.868],[1.543,1.291,1.423],ashlar,true,0,6)
  f.box([3.981,1.343,-6.868],[1.671,.151,1.727],stone)
  f.prop('bronze_whale_statue',[3.981,1.428,-6.868],.267,1.237)
  f.sign('whalebone',[3.981,.691,-7.594],1.238,.813,PI)
  f.sign('whalebone',[3.193,.691,-6.892],1.226,.807,-PI/2)
}
export function winterGarden(w){
  const f=new Frame(w,[-109,terrace,108])
  shell(f)
  f.detail(104,()=>sunday(f),true)
  plots(f)
  exchange(f)
  w.rooms.push({name:'winter',p:f.at([0,3.042,0]),yaw:0,half:[edge,3.124,depth]})
}
