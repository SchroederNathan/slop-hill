// The north bank. A dry marine survey hall over a drowned pier.
import {M,mat,X,Y,Z,PI,TAU,add,scale,random,steel,tar} from './build.js'
import {Frame} from './frame.js'
import {deck,nearEdge,spur} from './suspension.js'
import {research} from './research.js'
import {guard} from './wharf.js'
import {coil,mooring} from './seamanship.js'
import {furniture} from './objects.js'
import {turf,bed} from './reclamation.js'
import {echoOrigin} from './north-bank.js'

const stone=mat('stone',0xa29682,3.86)
const green=mat('rust',0x668078,1.285)
const salt=mat('cement',0x99a295,3.446)
const brine=mat('moss',0x87a09a,2.163)
const sides=[-1,1]
const east=17.05,south=16.15
const floor=mat('cement',0xbdab95,2.836)
const pavement=mat('stone',0x8e8673,2.497)
const track=mat('grime',0xcc9333,1.937)

function quay(f){
  const r=random(7195)
  f.box([0,-4.07,0],[east*2,8,south*2],salt)
  f.obstacle([0,-3,0],[east*2,6,south*2],M.cement)
  for(let i=0;i<10;i++)for(let j=0;j<10;j++){
    const x=(i-4.5)*east*.2,z=(j-4.5)*south*.2
    const m=Math.abs(x)>12||Math.abs(z)>10?pavement:floor
    f.box([x,-.064,z],[.2*east-.017,.128,.2*south-.018],m,false,0,3.65)
  }
  const path=spur-echoOrigin[0]
  for(const sign of sides){
    const x=sign*(east-.128)
    guard(f,[x,0,-south+.128],[x,0,south-.128])
    const z=south-.128
    guard(f,[x,0,z],[path+sign*1.627,0,z])
    f.box([x,-.241,0],[.597,.486,2*south],stone)
    f.box([0,-.256,z*sign],[2*east,.512,.535],stone)
    for(let i=0;i<12;i++){
      const a=(i-5.5)*2.82
      f.box([x,-3.769,a],[.931,7.291,.877],salt)
      f.box([x,-3.642,a],[1.016,1.378,.925],brine)
      f.box([a,-3.916,sign*z],[.723,7.47,.813],M.stone)
      f.tube([a,-4.793,sign*(south+.421)],[a,-.605,sign*(south+.421)],.163,M.bark,8,.183,true)
      f.tube([a,-1.146,sign*(south+.421)],[a,-.644,sign*(south+.421)],.191,steel,9)
    }
    f.prop('coastal_cliff_02',[x+sign*1.341,-5.932,-.162],-PI*.5*sign,[.894,.646,.841])
    f.prop('coast_rocks_03',[x,-5.826,11.942],.532*sign,[.776,1.529,.884])
    f.prop('coast_rocks_03',[x,-6.362,-8.596],-.213*sign,[.864,1.26,.733])
    f.prop('coast_line_02',[sign*9.8,-5.171,15.894],.071,[.652,1.144,.793])
    for(let i=0;i<6;i++){
      const z=r(-15.615,15.644)
      f.prop('coast_land_rocks_02',[x+sign*r(.164,2.462),-4.712,z],r(-.315,.41),[1.18,r(1.3,2.694),1.081])
    }
    for(const off of [1.287,3.419]){
      const x=path+sign*off
      for(let i=0;i<8;i++)f.box([x,.006,9.636+i*.815],[.068,.008,.512],{...track,layer:50})
    }
    for(let k=0;k<2;k++){
      const x=path+sign*(.873+.073*k)
      // Stop at the cross member. The old slip rails used to extend
      // past the concrete and hang unsupported over the channel.
      f.box([x,.005,.121],[.047,.013,2*south-.527],k?tar:steel)
    }
  }
  const z=-south+.119
  guard(f,[-east+.128,0,z],[east-.128,0,z])
  for(let i=0;i<10;i++){
    const x=-14.8+i*3.291
    if(x>-8&&x<10)continue
    f.prop('coast_land_rocks_02',[x,-5.122,-south-r(.327,1.437)],PI/2+r(-.121,.124),[1.537,r(1.049,2.655),1.213])
  }
  mooring(f,[-15.389,.016,13.86],.039)
  mooring(f,[14.817,.024,-14.877],-.074)
  coil(f,[13.669,.029,-14.225],1.451,1.238)
  f.prop('lifebuoy',[-16.679,.37,-9.44],PI/2,.97)
  f.prop('lifebuoy',[6.617,.39,15.848],PI,1.11)
}

// Windswept conifers root in the cracked abutment. Keep the branches
// just high enough to see the entrance from the end of the span.
function edge(f){
  const r=random(1127)
  for(const [x,z,s] of [[-15.132,12.77,1.223],[-13.881,11.038,.758],[-16.087,6.542,1.078],
    [-16.023,-5.348,.851],[-15.606,-8.678,.633],[14.721,14.062,.918],[12.415,13.637,.753],
    [16.024,10.162,1.12],[16.056,-3.169,.652]]){
    f.plant('fir_tree_01',[x,-.143,z],s,r(0,TAU))
    f.obstacle([x,2.411,z],[s*.432,4.884,s*.432],M.bark)
    bed(f,[x,0,z],[1.531*s,1.319*s],r,1.24)
    if(f.baking)f.tube([x,0,z],[x,11*s,z],.247*s,M.bark,6,.087*s)
  }
  const v=random(51)
  for(const side of sides){
    const x=16.296*side
    for(let j=0;j<13;j++){
      const z=14.759-j*2.339
      turf(f,[x,.012,z],.792,17,v,true)
      if(j%3)f.plant('nettle_plant',[x,-.214,z],v(1.131,2.614),j+.384)
      if(j%5===3)f.plant('wild_rooibos_bush',[x,-.361,z+.45],v(.817,1.636),j)
    }
  }
}

function gear(f){
  const g=new Frame(f,[-10.316,0,13.3],-.028)
  furniture(g,'portable_generator',[0,.013,0],1.46,1.119)
  g.prop('metal_jerrycan',[.824,.016,-.361],1.024,1.12)
  g.prop('metal_jerrycan',[.971,.016,-.538],1.716,1.05)
  furniture(g,'wooden_crate_02',[1.878,.01,-.4],.191,1.121)
  g.prop('old_tyre',[2.096,.018,.995],1.159,.971)
  g.prop('old_tyre',[2.18,.28,1.141],1.411,.971)
  for(let i=0;i<5;i++)g.prop('barrel_03',[-1.393+(i%2)*.663,.01,-1.608-Math.floor(i/2)*.716],.26*i,1)
  g.obstacle([-.98,.471,-2.438],[1.29,.942,2.113],steel)
  const whaler=new Frame(f,[9.694,0,11.785],-.145)
  furniture(whaler,'wooden_picnic_table',[0,.012,0],0,1.242)
  whaler.prop('plastic_crate_01',[1.933,.013,.24],.41,1.307)
  whaler.prop('lifebuoy',[1.791,.314,.201],.311,.842,0,-1.311)
  f.prop('ocean_buoy',[25.731,-4.891,-3.971],.37,1.073,.246)
  f.prop('ocean_buoy',[-19.248,-5.138,-25.162],1.3,1.182,.096)
  for(let side of sides){
    const z=13.61
    const x=3.205+side*2.734
    const top=[x,5.11,z]
    f.tube([x,0,z],top,.126,M.wood,9,.086,true)
    f.obstacle([x,2.37,z],[.226,4.776,.226],M.wood)
    f.tube([x,.169,z],[x,.516,z],.154,green,9,.145,true)
    f.beam(add(top,Y,-.319),[x+1.639*side,5.31,z-.188],.081,.137,tar,Z)
    for(let i=0;i<3;i++){
      const a=add(top,[side*.574,.174,-.081],i)
      f.tube(a,add(a,Y,.137),.096,green,8,.063,true)
      f.cable(add(a,Y,.127),[x+2.186*side+i*.361,6.559,8.831],.738,.017,tar)
    }
  }
  f.cable([.471,4.781,13.61],[5.939,4.781,13.61],.677,.028,tar)
}
export function echoRock(w){
  const f=new Frame(w,echoOrigin)
  if(echoOrigin[1]!==deck||Math.abs(echoOrigin[2]+south-nearEdge)>.001)throw Error('Course to Echo Rock')
  quay(f)
  edge(f)
  gear(f)
  research(w,f)
}
