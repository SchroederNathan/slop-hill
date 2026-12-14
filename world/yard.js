// The stevedores put together a high path after the water came in. Two
// flights up, over the crane track and down to the breakwater service road.
import {Frame,steps} from './frame.js'
import {M,mat,PI,TAU,X,Y,steel,tar,add,random} from './build.js'
import {container} from './ship.js'
import {guard} from './wharf.js'
import {furniture,dirty,litter,cream,sheet} from './objects.js'
import {supplyPile} from './stock.js'
import {coil,reel} from './seamanship.js'
import {bed,turf,drape,tree} from './reclamation.js'
import {scatter} from './fragments.js'
import {drum} from './beacons.js'
import {fabric} from './cloth.js'
import {lens} from './receivers.js'

const oxide=mat('rust',0xcc5431,1.546)
const brass=mat('plate',0xbf8936,2.266)
const cedar=mat('boards',0xb9a07b,1.968)
const iron=mat('plate',0x434e4c,1.124)
const paint={...mat('grime',0xdfb26c,1.968),layer:50}
const chalk={...dirty,layer:50}
const h=2.58,d=2.499,l=6.263
function stack(w,x,z,levels,turn=0){
  for(let n=0;n<levels.length;n++){
    container(w,[x,n*h,z],turn,Number(levels[n]))
  }
}
function crossing(w,p,yaw,length,label){
  const f=new Frame(w,p,yaw),w2=1.077
  f.obstacle([0,-.021,0],[2*w2,.189,length],cedar)
  for(const s of [-1,1]){
    const x=w2*s
    f.box([x,-.137,0],[.164,.287,length+.284],steel)
    f.box([x,.018,0],[.122,.196,length],brass)
    for(let y of [.087,-.303])f.box([x,y,0],[.233,.052,length+.287],iron)
    guard(f,[x,0,-length/2],[x,0,length/2])
    if(label){
      f.box([x,.62,0],[.184,.984,4.782],iron)
      f.sign(label,[x+s*.104,.601,0],4.456,.892,s*PI/2)
      for(const a of [-1,1]){
        const z=a*length*.338
        f.box([x,-1.263,z],[.163,2.578,.182],oxide,true)
        f.box([x,-2.461,z],[.472,.307,.517],M.cement)
        f.beam([x,-1.932,z],[x,-.183,z-a*1.935],.186,.124,steel,X)
      }
    }
  }
  const r=random(Math.floor(length*314)),n=Math.floor(length/.268)
  for(let i=0;i<n;i++){
    const z=((i+.5)/n-.5)*length
    f.box([r(-.052,.08),r(-.007,.009),z],[r(2.217,2.466),.133,length/n-r(.005,.028)],i%6?cedar:M.wood,false,r(-.005,.005))
    if(i%4===0)f.box([0,.078,z],[.52,.009,.101],paint)
  }
}
function highPath(w){
  // Northbound along the western spur from the public station.
  for(let i=0;i<4;i++)stack(w,-117.85+d*i,-32,['4','3','2','1'][i])
  steps(w,-117.85,0,-24.41,2.096,h,14,.326,brass)
  guard(w,[-119,h,-29.04],[-119,h,-34.97])
  guard(w,[-119,h,-34.97],[-109.21,h,-34.97])
  guard(w,[-116.756,h,-29.04],[-109.21,h,-29.04])
  w.box([-114.115,2.587,-32],[7.946,.098,1.422],cedar)
  w.sign('yard',[-113.059,1.927,-28.845],2.237,.532)
  w.sign('stripe',[-118.934,1.019,-28.851],.328,1.567)
  w.prop('lifebuoy',[-118.829,2.794,-32.347],PI/2,1.083)
  w.prop('lifebuoy',[-115.222,2.655,-28.935],0,1.059)
  w.prop('metal_toolbox',[-117.961,h,-34.047],-.424)
  // Over the forklift lane, between two spoil racks.
  for(let i=0;i<3;i++)stack(w,-89.1-d*i,-32,['0','2','5'][i])
  crossing(w,[-102.226,h,-32],PI/2,14.389,'yard')
  guard(w,[-95.287,h,-29.04],[-87.96,h,-29.04])
  guard(w,[-87.96,h,-29.04],[-87.96,h,-34.97])
  guard(w,[-95.287,h,-34.97],[-90.176,h,-34.97])
  w.box([-91.391,h+.008,-32],[6.213,.089,1.527],M.boards)
  steps(w,-89.1,h,-35,2.175,h,14,.326,brass)
  for(let x of [-89.1,-89.1+d])stack(w,x,-42.644,x===-89.1?'32':'14')
  for(let s of [-1,1]){
    w.box([-89.1+.991*s,1.72,-38.838],[.136,3.469,.134],tar,true)
    w.beam([-89.1+.991*s,3.261,-38.838],[-89.1+.991*s,2.211,-35.127],.13,.152,steel,X)
  }
  for(let i=0;i<3;i++){
    const x=-89.1+d*i
    stack(w,x,-54.521,['43','30','12'][i])
    stack(w,x,-54.521-l,['04','24','51'][i])
  }
  crossing(w,[-89.1,h*2,-48.586],0,6.121)
  guard(w,[-90.277,h*2,-39.707],[-90.277,h*2,-45.619])
  guard(w,[-87.993,h*2,-39.707],[-85.492,h*2,-39.707])
  guard(w,[-85.492,h*2,-39.707],[-85.492,h*2,-45.619])
  guard(w,[-90.277,h*2,-51.569],[-90.277,h*2,-63.76])
  guard(w,[-87.993,h*2,-51.569],[-83.001,h*2,-51.569])
  guard(w,[-83.001,h*2,-51.569],[-83.001,h*2,-63.76])
  guard(w,[-83.001,h*2,-63.76],[-87.986,h*2,-63.76])
  // Back down past the outer rail on two straight runs.
  const descent=new Frame(w,[-89.1,0,0],PI)
  steps(descent,0,h,68.38,2.1,h,14,.326,brass)
  stack(w,-89.1,-71.427,'0')
  for(const x of [-90.23,-87.97])guard(w,[x,h,-68.471],[x,h,-74.406])
  steps(descent,0,0,79.02,2.1,h,14,.326,brass)
  shelter(new Frame(w,[-85.612,2*h,-57.504],PI/2))
}
function shelter(f){
  // A tiny windbreak, guyed into the corner castings of the containers.
  const r=random(7810)
  f.obstacle([0,1.321,-2.046],[7.5,2.2,.083],M.boards)
  const points=[[-3.861,2.349,-1.991],[3.811,2.556,-1.989],[-3.853,3.12,1.784],[3.794,2.967,1.783]]
  for(let p of points){
    const a=[p[0],0,p[2]]
    f.tube(a,add(p,Y,.117),.056,iron,7,.049,true)
    f.obstacle(add(a,Y,1.343),[.089,2.697,.086],iron)
    f.tube(add(p,Y,.094),add(p,Y,.291),.079,brass,7,.073,true)
  }
  fabric(f,...points,0x876142,.352,.066,6)
  fabric(f,points[0],points[1],[-3.36,.253,-2.067],[3.713,.343,-2.099],0x415a54,.055,.128,9)
  f.cable([-3.831,2.881,1.793],[3.766,2.894,1.787],.366,.016,tar)
  for(let i=-4;i<=4;i++){
    const y=2.427+.326*(i/4)**2
    f.tube([i*.84,y+.171,1.787],[i*.84,y,1.787],.019,iron,6)
    f.tube([i*.84,y,1.787],[i*.84,y-.097,1.787],.052,i===-2?cream:lens(),7,.042,true)
  }
  f.light([-.265,2.172,.984],[.447,.291,.143],5.673)
  furniture(f,'wooden_picnic_table',[-1.937,0,-.076],.088,.883)
  f.prop('boombox',[-2.047,.655,-.501],.248,.891)
  f.prop('can_rusted',[-1.966,.662,.479],.972,.843)
  sheet(f,'note2',[-2.042,.662,-.046],.316,1.219)
  f.prop('binoculars',[-1.869,.664,.183],-.391)
  furniture(f,'plastic_monobloc_chair_01',[.157,0,-.864],.428)
  furniture(f,'metal_tool_chest',[2.641,0,-1.436],-.06,1.044)
  f.prop('vintage_oil_lamp',[2.682,.683,-1.471],1.18,.763)
  furniture(f,'painted_wooden_bench',[3.289,0,.624],-1.673,1.241)
  f.prop('metal_jerrycan',[3.331,.024,-1.411],.635)
  f.prop('rubber_boots',[.569,0,-1.417],-.921)
  drum(f,[1.718,.004,.549],1.086,1.57)
  f.prop('vintage_suitcase',[-3.145,.001,-1.459],1.261)
  litter(f,[.742,.031,.097],[2.658,1.43],r,11)
}
function lanes(w){
  const r=random(442)
  for(let z of [-17.677,-27.518,-38.671,-50.172,-62.419]){
    for(let x of [-144.707,-133.74,-120.413,-111.392,-91.42,-77.23,-65.219]){
      for(let i of [-1,1]){
        w.box([x,.012,z+1.478*i],[6.743,.009,.115],chalk)
        w.box([x+3.299*i,.011,z],[.141,.009,2.921],paint)
      }
    }
  }
  for(let s of [-1,1]){
    const x=-102.276+s*4.362
    w.box([x,.011,-41.27],[.169,.006,60.864],paint)
    for(let i=0;i<17;i++)w.box([x-s*.294,.014,-10.38-i*3.78],[.124,.009,2.123],chalk)
    for(let j=0;j<4;j++){
      const z=-15.734-j*14.331
      w.box([-102.234,.011,z],[1.77,.011,.244],paint,false,s*.753)
    }
  }
  for(const [x,z,s,n] of [
    [-144.6,-19.761,1,['013','2251','4431','02']],[-137.48,-17.677,1,['54','1','522']],
    [-144.804,-35.161,1,['2','13','421']],[-136.67,-36.253,1,['14','5','315']],
    [-123.813,-38.642,0,['143','35','1']],[-130.116,-13.391,1,['0','53']],
    [-122.431,-53.11,1,['22','1']],[-113.67,-53.17,1,['41','23','135']],
    [-115.978,-61.176,0,['1','32','04','542','12']],[-105.548,-54.469,0,['15']],
    [-143.691,-51.73,0,['10','124','24']],[-146.14,-59.497,1,['4','211']],
    [-76.81,-55.61,0,['543','35']],[-69.663,-53.37,0,['103','254','34']],
    [-66.414,-61.255,1,['152','25']],[-64.6,-38.603,1,['003','12','511']],
    [-68.373,-28.43,0,['43','230','2']],[-77.73,-41.073,1,['51','345']],
    [-89.891,-16.381,1,['214','542','153','2']],[-82.264,-18.526,1,['42','1']],
    [-60.267,-19.88,1,['32','04','14']],[-70.053,-11.392,1,['1','35']],
  ]){
    for(const [i,a] of n.entries())stack(w,x+(s?0:i*d),z+(s?i*d:0),a,s?PI/2:0)
  }
  for(let [x,z,yaw,colour] of [[-110.051,-40.324,1.91,3],[-128.51,-23.137,.376,0],[-126.701,-31.722,2.515,4],[-92.434,-59.38,-.236,3],[-74.562,-27.599,1.36,3]])container(w,[x,0,z],yaw,colour)
  for(let [x,z] of [[-130.766,-27.734],[-108.935,-65.928],[-97.379,-45.524],[-59.273,-30.315],[-93.996,-66.183],[-84.517,-21.94],[-122.658,-15.712],[-143.129,-41.726]]){
    const f=new Frame(w,[x,0,z],r(0,TAU))
    supplyPile(f,[0,0,0],0,Math.floor(r(1,4)))
    furniture(f,'barrel_03',[1.017,0,.175],r(0,PI),.977)
    f.prop('plastic_crate_01',[-1.317,0,.153],.648,1.327)
    f.prop('can_rusted',[-.432,.016,.619],.142)
    if(r()<.7)f.prop('trashbag',[.262,0,-.817],r(0,PI),1.371)
    scatter(w,[x,0,z],[3.781,2.49],73,.19,random(Math.floor(x*159+z)),[8,9,10,4,11])
  }
  furniture(w,'industrial_storage_cart',[-114.922,0,-25.742],.324,1.34)
  furniture(w,'covered_car',[-99.137,0,-53.944],-.281)
  furniture(w,'hand_truck',[-88.132,0,-28.17],.643)
  furniture(w,'portable_welding_cart',[-81.58,0,-47.578],-2.158)
  reel(w,[-105.315,0,-22.121],.194,1.32)
  coil(w,[-105.616,.023,-24.884],.02,1.261)
  w.prop('metal_jerrycan',[-104.546,.015,-23.786],1.727)
  w.prop('water_manhole_cover',[-102.609,-.048,-39.11],0,1.104)
  w.prop('old_tyre',[-117.929,.014,-28.862],.385,.995)
  w.prop('modular_industrial_pipes_01',[-88.409,0,-20.377],.74,2.44)
  w.prop('vintage_suitcase',[-118.522,.03,-27.113],.818)
}
function ruins(w){
  const r=random(14534)
  for(let [i,[x,z,s]] of [
    [-97.812,-13.034,.573],[-79.457,-29.498,.428],[-117.981,-47.142,.563],
    [-129.767,-63.139,.707],[-63.318,-48.349,.526],[-143.53,-27.417,.471],
    [-95.827,-50.349,.456],[-123.927,-18.111,.454],[-148.393,-9.143,.662]
  ].entries()){
    tree(w,[x,0,z],s,r(0,TAU))
    bed(w,[x,0,z],[s*6.132,s*5.478],random(73+i))
    scatter(w,[x,0,z],[4.67,4.113],117,.339,random(412+i))
  }
  for(let [x,y,z,yaw,width,length] of [
    [-65.315,7.73,-40.065,PI,4.3,4.46],[-90.69,7.72,-17.677,PI,3.6,3.341],
    [-110.11,5.15,-58.121,0,3.461,3.86],[-90.318,5.146,-57.127,-PI/2,5.531,4.424],
    [-60.313,5.153,-13.763,0,3.524,3.641],[-137.903,7.713,-11.422,0,3.831,2.334]
  ])drape(w,[x,y,z],yaw,width,length,r)
  for(let x of [-105.901,-95.524,-119.061,-74.461,-66.198,-139.269,-86.887]){
    for(let j=0;j<8;j++)turf(w,[x,0,-11.543-j*8.417],1.396,31,r)
  }
}
export function yard(w){
  lanes(w)
  highPath(w)
  ruins(w)
}
