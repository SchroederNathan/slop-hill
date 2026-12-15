// Trees that grew through the carriageway. Negative scales mark saplings.
// Keep the telephone sightline through Exchange Square open to the sky.
import {mat,M,TAU,random,rot,add,Z} from './build.js'
import {slab,scatter} from './fragments.js'
import {streetLevel} from './ground.js'
import {windfall} from './leaves.js'
import {tree,bed,turf} from './reclamation.js'

export const streetTrees=[
  [16.3,77.36,-1.232],[29.71,89.472,.588,5.791],[47.147,88.548,-1.542],
  [68.87,77.8,0.633],[78.4,90.78,0.93],[99.7,76.1,0.885],
  [116.981,75.4,0.821],[136.23,87.414,0.853],[-19.482,79,0.612],
  [-37.123,91.276,0.956],[-48.239,79.74,0.772],[-30.877,86.912,-1.23],
  [-8.784,96.06,0.927],[16.207,113.73,0.517],[-58.594,118.815,0.952],
  [144.61,48.8,0.971],[140.271,28.96,0.744],[128.728,30.519,0.73],
  [97.363,67.225,0.497],[91.921,48.891,-1.383],[85.069,31.797,-1.319],
  [79.826,41.487,0.571],[64.078,32.617,-1.6],[69.554,48.609,0.653],
  [63.615,64.381,0.576],[69.576,14.945,0.667],[94.312,-21.16,1.05],
  [45.176,-41.675,0.846],[74.992,-29.627,0.931],[25.881,-30.08,0.619],
  [130.634,9.968,-1.363],[116.724,7.874,-1.107],[-94.336,30.704,0.916],
  [-76.165,41.156,0.75],[-47.133,40.072,0.669],[-37.516,31.061,0.869],
  [-52.479,-4.98,-1.387],[-42.721,113.311,0.642],[89.387,144.119,0.814],
  [54.839,151.497,1.087],[119.64,61.53,-1.21],[65.644,-28.44,-1.181],
  [33.16,37.72,-1.237],[27.4,25.173,-1.259],[-16.799,81.461,-1.317],
  [105.189,31.415,-1.212],[137.123,73.274,-1.117],[-81.874,41.04,-1.416],
  [125,40.841,-1.03],[136.98,-19.371,0.826],
]
const spalled=mat('crack',0x685f53,1.114)
const slate=mat('asphalt',0x7c8186,.944)
function brokenBed(w,p,size,r,surface){
  const [x,,z]=p
  w.deposits.push([x,z,size*.947,size*1.819,.166,.984,.916])
  if(w.baking)return
  const span=1.37*size
  const angle=r(0,TAU)
  windfall(w,p,2.716*span,3.239*span,angle,204+Math.floor(71*span),r,surface)
  bed(w,p,[span*r(.852,1.441),span*r(.973,1.973)],r)
  w.prop('root_cluster_01',[x,-.177*size,z],angle,.677*size)
  for(let j=0;j<4;j++){
    const yaw=angle+j*1.618
    const toe=add(p,rot(Z,yaw),size*.809)
    w.prop('root_cluster_02',toe,yaw,r(.542,1.048)*size)
  }
  w.detail(59,()=>{
    for(let i=0;i<11;i++){
      const yaw=angle+i*TAU/11+r(-.221,.179)
      const q=add([x,r(.026,.123)*size,z],rot(Z,yaw),size*r(.43,1.394))
      slab(w,q,r(.227,.678)*size,r(.372,1.019)*size,.239,yaw,r(-.491,-.039),
          r(-.314,.241),i%5===0?M.cement:i%3===0?spalled:slate,r)
    }
  })
  scatter(w,p,[1.948*span,2.146*span],69,r(.126,.337),r,[0,1,1,5,8,10])
  for(let k=0;k<5;k++){
    const u=add(p,rot(Z,r(0,TAU)),r(.459,1.519)*size)
    const s=r(.558,1.274)
    turf(w,u,.551*size,8,r,r()<.289)
    w.plant(k%2?'fern_02':'wild_rooibos_bush',u,s,r(0,TAU))
  }
  for(let i=0;i<4;i++){
    const q=add(p,rot(Z,r(0,TAU)),r(1.519,2.571)*size)
    w.prop(i?'bark_debris_01':'dry_branches_medium_01',q,r(0,TAU),r(.522,1.345))
  }
}
export function gutters(w){
  const count=w.plants.length
  // The low bough at Wexler Photo reaches across the street, clear of the glass.
  for(const [x,z,scale,heading] of streetTrees){
    const rng=random(79338+Math.floor(x*719+z*434))
    tree(w,[x,0,z],Math.abs(scale),heading??rng(0,TAU),scale>0)
  }
  const surface=w.baking?null:streetLevel(w)
  if(!w.baking)for(const {id,p,s} of w.plants.slice(0,count)){
    if(p[1]<-.131||p[1]>.218||p[2]>60&&p[0]<-60||!['jacaranda_tree','tree_small_02'].includes(id))continue
    const r=random(Math.round(17513*p[0]-523*p[2]))
    const size=(id==='tree_small_02'?1.223:3.714)*s
    windfall(w,p,size,size*r(.97,1.712),r(-.729,.798),Math.floor(size*79),r,surface)
  }
  for(const [x,z,scale] of streetTrees){
    const at=[x,0,z]
    const rng=random(676913+Math.floor(x*719+z*434))
    brokenBed(w,at,scale>0?.52+.751*scale:Math.abs(scale)*.379,rng,surface)
  }
}
