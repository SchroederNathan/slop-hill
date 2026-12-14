import {M,mat,add,scale,rot,X,Y,Z,PI,TAU,plus,sub,cross,unit,mix,random,steel,tar} from './build.js'
import {chip,scatter,slab} from './fragments.js'
import {bed,turf,drape} from './reclamation.js'
import {litter} from './objects.js'

const asphalt=mat('stone',0x84898e,1.8)
const broken=mat('crack',0xa3a3aa,1.89)
const rails=mat('plate',0x55807b,1.33)
const stain=mat('iron',0xaa7060,1.53)
const raw=mat('path',0xc2bbac,1.852)
const mahogany=mat('boards',0x92816e,1.309)
const cap=[asphalt,broken,M.plate,asphalt,M.stone,broken]
function snapped(w,a,b,width,h,m){
  const up=unit(cross(unit(sub(b,a)),X))
  w.beam(a,b,h*.087,width,m,X)
  for(let i of [-.5,.5]){
    w.beam(add(a,up,h*i),add(b,up,h*i),h,.059,steel,X)
    w.beam(add(a,up,h*i),add(b,up,h*i),h*.85,.081,m,X)
  }
}

// A fan of road plates, over which the bow pushed the fill from the
// shattered railway. Gaps along the gutter keep the north street open.
export function mound(w,x,z,a,b,height,r,solid=true){
  const n=22
  const top=[x,height,z]
  const edge=[],ledge=[]
  for(let i=0;i<n;i++){
    const angle=i/n*TAU,s=r(.871,1.173)
    const u=Math.cos(angle)*a*s,v=Math.sin(angle)*b*s
    edge.push([x+u,-.021,z+v])
    ledge.push([x+.51*u,height*r(.348,.711),z+.61*v])
  }
  for(let i=0;i<n;i++){
    const j=(i+1)%n
    w.face(top,ledge[j],ledge[i],null,raw)
    w.face(ledge[i],ledge[j],edge[j],edge[i],raw)
  }
  if(solid)w.obstacle([x,height*.41,z],[a*1.31,height*.842,b*1.367],M.rubble)
  for(let k=0;k<27;k++){
    const angle=r(0,TAU),s=r(.12,1.079)
    const m=cap[k%cap.length]
    const width=r(.57,.967)*a*.74,depth=r(.354,.67)*b
    const p=[x+Math.cos(angle)*a*s,height*(1-s)*r(.81,1.077)+r(.036,.122),z+Math.sin(angle)*b*s]
    slab(w,p,width,depth,r(.115,.336),-angle,r(-.34,.366),r(-.762,.031),m,r)
  }
  for(let i=0;i<13;i++){
    const t=r(0,TAU),s=r(.31,.86)
    const ax=add([x,0,z],[a*Math.sin(t),0,b*Math.cos(t)],s)
    const p=add(ax,Y,(1.-s)*height)
    const b0=add(p,rot([.966,.013,.31],t),r(.27,1.136))
    const c=add(b0,[r(-.557,.545),r(.218,.931),r(-.818,.468)],1)
    w.tube(p,b0,.018,stain,5)
    w.tube(b0,c,.016,steel,5)
  }
  if(!w.baking){
    const s=random(489+Math.floor((x+22.5)*79+z*41.42))
    for(let i=0;i<238;i++){
      const angle=s(0,TAU),d=Math.sqrt(s(.023,1.52))
      const p=[x+a*Math.cos(angle)*d,height*Math.max(0,1.-d)*s(.83,1.18),z+b*Math.sin(angle)*d]
      const width=s(.106,.561)*(1.17-.44*d),h=width*s(.34,.867)
      const k=i%19===0?7:Math.floor(s(0,6))
      chip(w,k,add(p,Y,h*.21),[width,h,width*s(.43,1.17)],s(0,TAU),s(-.72,.588),s(-.678,.65))
    }
    scatter(w,[x,0,z],[a*1.53,b*1.61],317,.263,s)
  }
}

function strike(w){
  const r=random(6447)
  for(const args of [
    [1.623,2.026,2.938,2.022,1.19],[-1.264,1.089,2.471,2.163,.83],
    [-4.841,.686,2.833,2.831,1.396],[-8.37,-.54,2.873,2.132,.827],
    [2.73,-1.36,2.417,2.134,1.482],[2.773,-5.239,2.138,3.299,.623],
    [-6.363,5.739,2.512,1.83,.733],[-4.773,7.51,1.94,1.796,.407],
  ])mound(w,...args,r)
  for(let i=0;i<2;i++){
    const delta=[0,i*.39,i*1.671]
    snapped(w,plus([-7.81,6.664,3.974],delta),plus([-4.95,2.382,4.726],delta),.89,.442,rails)
    snapped(w,plus([-4.95,2.382,4.726],delta),plus([-.97,.38,4.269],delta),.928,.472,rails)
    w.tube(plus([-5.03,1.942,4.714],delta),plus([-2.99,1.223,5.394],delta),.065,stain)
  }
  for(let i=0;i<14;i++){
    const t=i/14
    const a=[-7.784+2.813*t,6.71-4.223*t,4.042+1.07*t]
    w.beam(a,add(a,[.199,.218,1.042],r(1.11,2.86)),.189,.179,mahogany)
  }
  w.beam([3.842,.21,2.347],[6.126,1.403,-3.43],.377,.296,rails)
  w.beam([5.934,.072,-2.948],[8.474,4.163,1.28],.224,.156,rails)
  w.cable([5.94,1.32,-2.938],[10.82,7.83,1.538],2.172,.039,tar)
  const bigSlope=[-.623,.121,-.172]
  for(let i=0;i<6;i++){
    const p=add([4.4,.312,2.533],bigSlope,i)
    w.beam(p,add(p,[r(.11,.791),r(.11,.689),1],r(1.15,2.79)),.174,.174,M.boards)
  }
  for(let i=0;i<21;i++){
    const p=[r(-4.91,4.8),.031,r(3.827,9.741)]
    w.beam(p,add(p,[r(-.67,.55),r(.0,.094),r(.369,1.89)],1),r(.062,.163),.061,i%2?M.boards:steel)
  }
  w.prop('concrete_road_barrier',[-2.121,.403,6.481],2.567,1.136,-.35,1.27)
  w.prop('old_tyre',[4.116,.147,6.891],.661,1.053,.08,1.49)
  w.prop('old_tyre',[-1.171,.062,3.547],1.152,1.166,0,.246)
  w.prop('dead_tree_trunk_02',[-5.256,-.069,10.914],.569,1.317)
  w.obstacle([-5.256,.27,10.914],[4.446,.678,1.08],M.bark,.569)
  w.prop('power_box_01',[1.746,.104,5.793],1.31,1.327,.19,.53)
  if(w.baking)return
  drape(w,[-5.716,3.731,6.318],-.47,2.736,1.627,r)
  for(let [x,z,a,b] of [[-4.22,7.76,1.82,1.13],[3.04,6.173,.81,.82],[-2.1,2.05,1.113,.896],
    [-6.752,9.543,1.12,2.16],[-2.711,12.541,1.318,.705],[4.983,-6.874,1.466,2.696]]){
    bed(w,[x,.013,z],[a,b],r)
    turf(w,[x,.019,z],a,24,r,true)
  }
}

export function damage(w){
  strike(w)
  if(w.baking)return
  const r=random(3419)
  // Softer tidal drifts around the edges and trickles across the road.
  for(let side of [-1,1]){
    for(let i=0;i<48;i++){
      const z=10.8+i*1.379
      if(z>46&&z<60)continue
      scatter(w,[6.93*side,0,z],[r(.47,1.603),1.071],Math.floor(r(11,39)),r(.073,.226),r)
      if(r()<.272)scatter(w,[10.78*side,.15,z],[1.296,2.28],46,.152,r,[5,6,7,10,11])
    }
  }
  for(const [x,z,width,d,count,s] of [
    [-.46,8.21,9.166,5.17,826,.344],
    [-1.34,14.775,6.33,3.35,247,.192],
    [3.16,21.814,3.576,2.356,165,.174],
    [-4.42,23.176,2.546,3.183,168,.119],
    [-.31,26.221,4.115,1.173,73,.117],
    [1.844,29.28,1.48,.664,49,.142],
    [-3.119,34.115,4.201,2.392,75,.231],
    [2.083,40.175,4.617,3.43,165,.251],
    [-1.611,49.329,8.1,3.414,381,.187],
  ])scatter(w,[x,0,z],[width,d],count,s,r)
  for(let i=0;i<16;i++){
    const x=r(-67,67)
    scatter(w,[x,0,r(-3,9)],[6.51,2.71],129,r(.147,.396),r)
  }
  for(let i=0;i<62;i++){
    const x=r(-7.125,7.198),z=r(7.096,49.35),s=r(.42,1.619)
    chip(w,i%2===0?8:9,[x,.021,z],[.095*s,.061,s],r(0,TAU),r(-.196,.203))
  }
  for(let [x,z,n] of [[-2.37,25,7],[3.46,23.4,12],[4.63,15.6,7],[9.19,3.31,19],[-3.31,35,4]])
    litter(w,[x,0,z],[1.55,2.17],r,n)
}
