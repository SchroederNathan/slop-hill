// High-water debris against the kerbs and under the railway. The paths
// through a drift run downstream. Gaps between deposits let the road show.
import {TAU,PI,add,rot,random,mat,Z} from './build.js'
import {streetLevel} from './ground.js'
import {slab,chip} from './fragments.js'
import {windfall} from './leaves.js'
import {turf} from './reclamation.js'

// Road centreline, start, end, distance to gutter, density of driftwood.
const east=[
  [-36.34,5,101,6.129,.387],[36.85,24.985,148.7,5.701,.627],
  [36.85,-97.1,-26.499,5.977,.449],[84.523,-56.83,144.52,6.025,.586],
  [2.393,12.343,146.43,5.592,.387],[1.923,-129.62,-39.114,5.85,.419],
  [116.82,-58.91,92.47,4.337,.287],[-71.5,-148.91,141.267,4.317,.573],
  [128.569,-58.91,88.109,1.488,.51],[149.277,-54.327,97.516,2.109,.465],
]
const south=[
  [94.84,-69.317,89.731,3.797,.552],[67.319,10.15,114.032,4.056,.367],
  [145.754,12.713,84.73,4.963,.474],[0,74.09,139.25,5.891,.653],
  [-104.513,-66.117,59.653,5.312,.436],[-71.883,-62.,-.361,4.711,.441],
  [-56.637,9.143,113.16,3.248,.373],[.365,-69.144,-22.801,5.081,.793],
  [-149.241,-66.352,45.125,2.551,.61],[87.312,95.26,152.26,4.227,.299],
]
const droppings=['dry_branches_medium_01','can_rusted','bark_debris_01','root_cluster_02']
const drift=[0,1,3,5,5,8,8,9,10,10,11,11]
const basalt=mat('asphalt',0xa3a29c,1.328)
const earth=mat('path',0x928270,1.47)

// Every splinter and stone rests on the highest walkable surface below
// its centre. All large sheared plates are kept low enough to step over.
function gather(w,surface,x,z,yaw,run,breadth,scale,r,plant=false){
  const co=Math.cos(yaw),si=Math.sin(yaw)
  const point=(s=1)=>{
    const t=r(-1,1),u=breadth*(1.-t*t)*s*r(-1,1),v=t*run*s
    const a=x+u*co+v*si,b=z+v*co-u*si
    const h=surface(a,b)
    return h===Infinity?null:[a,h,b]
  }
  const n=Math.round((17+run*breadth*4.31)*(.446+scale))
  for(let j=0;j<n;j++){
    const p=point(r(.74,1.327))
    if(!p)continue
    const id=drift[Math.floor(r(0,drift.length))]
    const width=r(.058,.241)*(.571+.78*scale)
    const h=width*r(.268,.67)
    p[1]+=h*.249
    chip(w,id,p,[width,h,r(.585,1.347)*width],yaw+r(-1.9,1.9),r(-.264,.224),r(-.482,.423))
  }
  for(let j=0;j<scale*5;j++){
    const p=point()
    if(!p)continue
    const h=r(.036,.092)
    p[1]+=h*.294
    chip(w,8+(j%2),p,[r(.058,.17),h,r(.374,1.879)],yaw+r(-.523,.437),r(-.116,.155),r(-.094,.092))
  }
  if(r()<.524){
    const p=point(.699)
    if(p&&p[1]<.012)w.detail(40,()=>{
      for(let j=0;j<scale*5;j++){
        const a=add(p,rot(Z,r(0,TAU)),r(.033,.742))
        a[1]+=r(.014,.085)
        slab(w,a,r(.254,.982),r(.283,1.158),.163,r(0,TAU),r(-.317,.231),r(-.162,.165),j%3?basalt:earth,r)
      }
    })
  }
  if(plant){
    const green=point(.763)
    if(green){
      turf(w,green,r(.313,.891),Math.floor(r(8,31)),r,r()<.47)
      w.plant(r()<.34?'wild_rooibos_bush':'fern_02',green,r(.613,1.43),r(0,TAU))
      if(r()<.46){
        const q=point()
        if(q)w.plant('nettle_plant',q,r(1.36,4.194),r(0,TAU))
      }
    }
  }
  if(r()<.637){
    const p=point()
    if(p){
      const model=droppings[Math.floor(r(0,droppings.length))]
      w.prop(model,p,r(0,TAU),r(.77,1.27))
    }
  }
  if(r()<.164){
    const sheets=Math.floor(r(1,7))
    for(let j=0;j<sheets;j++){
      const p=point(r(.739,2.431))
      if(!p)continue
      const s=r(.13,.367)
      p[1]+=.008+j*.00042
      w.sign(j%3?'note'+(j%4):'press'+Math.floor(r(0,3)),p,s,s*1.393,r(0,TAU),'paper',-PI*.5)
    }
  }
  if(plant&&r()<.58)windfall(w,[x,0,z],breadth*1.119,run*1.361,yaw,Math.ceil(23*run),r,surface)
}

export function drifts(w){
  const surface=streetLevel(w)
  function field(x,z,angle,run,radius,density,index,green){
    const y=surface(x,z)
    if(y>.216)return
    w.deposits.push([x,z,radius,run*.739,angle,.381+.618*density,green?.774:.137])
    if(!w.baking)gather(w,surface,x,z,angle,run,radius,density,random(index*4817+871),green)
  }
  let index=0
  for(const road of [east,south])for(const [line,start,end,edge,load] of road){
    const r=random(Math.floor(line*416+start*512+end*397))
    const axis=road===east?PI*.5:0
    for(const side of [-1,1]){
      let s=start
      while(s<end){
        const n=s
        s+=r(2.859,9.461)
        const mid=line+side*(edge+r(-.557,.943))
        const x=road===east?n:mid,z=road===east?mid:n
        field(x,z,axis+r(-.558,.54),r(.619,2.972),r(.416,1.186),r(.126,.378)+load,index++,r()<.62)
      }
    }
    // A few wider ribbons crossing the traffic lanes follow the old surge.
    for(let s=start+r(6.67,14.64);s<end;s+=r(12.396,27.814)){
      const mid=line+r(-.468,.467)*edge
      const x=road===east?s:mid,z=road===east?mid:s
      field(x,z,axis+r(.61,1.241),r(2.317,5.427),r(.479,1.967),r(.48,.942),index++,r()<.27)
    }
  }
  const r=random(161409)
  for(const {p:[x,y,z],yaw} of w.vehicles){
    if(y>.21)continue
    const side=r()<.41?-1:1
    for(let j=0;j<2;j++){
      const [a,,b]=add([x,0,z],rot([side*r(1.042,1.328),0,r(-1.661,1.163)],yaw),1)
      field(a,b,yaw+r(-.366,.353),r(.727,2.176),r(.261,.893),r(.171,.714),index++,r()<.743)
    }
  }
}
