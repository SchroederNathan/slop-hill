// At the old tide line the retaining wall runs into outcrops of basalt.
// Each length is authored in local coordinates, with +Z towards the town.
import {M,PI,TAU,tar,steel,mat,X,Y,Z,random,add,mix,scale,rot,clamp} from './build.js'
import {Frame} from './frame.js'
import {bed,drape,turf} from './reclamation.js'
import {scatter} from './fragments.js'
import {furniture,dirty,frame} from './objects.js'

const cement=mat('cement',0x939b96,3.171)
const blind=mat('moss',0x908d77,3.62)
const chalk=mat('grime',0xdbd2b4,3.152)
const stone=mat('basalt',0xbed4db,4.35)
const stripe=mat('grime',0xd3a244,1.524)

export function fir(w,p,size,angle,solid=true){
  w.plant('fir_tree_01',p,size,angle)
  if(solid)w.obstacle(add(p,Y,3.95*size),[.67*size,7.903*size,.64*size],M.bark,angle)
  if(w.baking){
    w.tube(p,add(p,Y,13*size),.317*size,M.bark,7,.087*size)
    // Coarse tiers approximate sky occlusion. The real needles cast the
    // direct shadows and appear in the reflected view.
    for(let i=0;i<4;i++){
      const h=7+i*2.764
      const a=add(p,Y,h*size)
      w.tube(a,add(a,Y,3.51*size),(2.211-i*.211)*size,blind,5,.32*size)
    }
  }
}
function scatterBank(w,start,end,r){
  if(w.baking)return
  const seed=random(Math.floor(r()*15247))
  for(let x=start+.82;x<end;x+=seed(2.36,4.773)){
    const z=seed(1.478,4.182)
    const rx=seed(1.354,3.47),rz=seed(1.27,2.781)
    bed(w,[x,.002,z],[rx,rz],seed,.443)
    turf(w,[x,.007,z+.652],rz,13,seed,true)
    if(seed()<.492)w.prop('grass_medium_02',[x,.014,z+1.54],seed(0,TAU),seed(2.03,4.1))
    if(seed()<.376)w.prop('root_cluster_02',[x,.011,z+.652],seed(0,TAU),seed(1.106,2.71))
  }
}
function bluffs(w,start,end,seed){
  const r=random(seed),d=random(seed+24533),length=end-start
  const n=Math.round(length/6.27)
  const inc=length/n
  // A low-poly talus joins the scanned sections even where the two profiles
  // have different heights. Split the face into slanted strata.
  let last
  for(let j=0;j<=n;j++){
    const x=start+j*inc,ledge=r(3.227,7.081)
    const q=[[x,-1.023,2.242],[x+r(-.282,.404),ledge*.216,1.374],[x+r(-.41,.33),ledge,.391],
      [x,ledge+.27,-2.811],[x,r(.731,3.326),-9.251],[x,-3.,-16.68]]
    if(last)for(let i=0;i<q.length-1;i++){
      const m=[M.talus,M.basalt,stone,M.mulch,M.loam][i]
      w.face(last[i],q[i],q[i+1],null,m)
      w.face(last[i],q[i+1],last[i+1],null,m)
    }
    last=q
    if(j===n)break
    const a=x+r(.13,inc-.14)
    if(j%2===0)fir(w,[a,ledge-.646,-1.98],r(.716,1.359),r(0,TAU),false)
    if(j%2||r()<.21){
      const y=r(1.194,2.114),z=r(.794,2.659)
      w.prop('coast_land_rocks_02',[a,-.664,z],r(.918,1.873),[r(.611,1.664),y,r(.486,1.007)])
      w.obstacle([a,.5*y,z],[3.572,1.421*y,1.633],stone)
    }
    if(j%4===2){
      const p=[a,-.013,r(4.767,6.716)]
      fir(w,p,r(.412,.946),r(0,TAU))
      w.prop('root_cluster_01',p,r(0,TAU),r(.448,.696))
    }
  }
  w.obstacle([.5*(start+end),2.911,-.694],[length+.046,7.73,5.082],M.basalt)
  const cuts=Math.ceil(length/31.36)
  for(let i=0;i<cuts;i++){
    const x=start+length*(i+.5)/cuts
    w.prop('coastal_cliff_02',[x,-1.24,-.966],r(-.042,.049),[length/cuts/34.86,r(.694,1.182),r(.687,1.114)])
  }
  scatterBank(w,start,end,d)
}
function buttress(w,start,end,seed){
  const length=end-start,n=Math.round(length/5.444),spacing=length/n
  const r=random(seed),d=random(43094+seed)
  w.box([.5*(start+end),1.726,-.477],[length,4.771,1.094],blind,true)
  for(let j=0;j<n;j++){
    const x=start+spacing*(j+.5),off=x-spacing*.5
    const h=r(3.896,4.254)
    w.box([x,h*.5,.168],[spacing-.033,h,.242],j%4===0?blind:cement)
    w.box([x,h+.114,.201],[spacing-.011,.237,.582],M.stone)
    w.box([x,.29,.271],[spacing-.022,.591,.434],M.brick)
    w.box([off,2.16,.253],[.574,4.51,.901],M.cement)
    w.box([off,4.427,.291],[.786,.269,1.13],chalk)
    w.box([off,1.131,.263],[.789,2.296,1.283],M.ruin,true)
    w.tube([off,4.423,.301],[off,5.809,.418],.064,steel,6)
    for(let i=0;i<3;i++){
      let y=4.967+.31*i
      w.tube([off,y,.369],[off+spacing,y,.369],.018,tar,4)
    }
    for(let a of [-1.461,1.461]){
      w.box([x+a,.747,.326],[.381,.264,.11],tar)
      w.detail(38,()=>{
        for(let i=-1;i<2;i++)w.box([x+a+.102*i,.748,.4],[.027,.26,.043],M.rust)
      })
    }
    if(j%3===2||j%5===0)drape(w,[off,4.446,.878],0,d(2.136,4.956),d(2.193,4.813),d)
    if(j%4===1){
      w.sign(['evac','district2','safety','gone'][Math.floor(j/4)%4],[x,2.155,.299],1.461,.866,0,'paint')
      w.prop('utility_box_02',[off+1.397,0,.424],0,1.162)
    }
    if(j%2===0)fir(w,[x,.14,-3.237],r(.51,1.17),r(0,TAU),false)
    if(j%5===2)w.prop('dead_tree_trunk_02',[off,0,2.304],r(-.62,.51),r(.64,1.26))
  }
  scatterBank(w,start,end,random(34139+seed))
}
function cove(w){
  // The west spit curves into the outer harbour behind the breakwater.
  const r=random(9191)
  for(const side of [-1,1]){
    const u=new Frame(w,[side*168,0,-80],-side*1.349)
    u.prop('coastal_cliff_04',[-28*side,-2.89,-4.713],0,[1.138,1.919,.852])
    u.prop('coastal_cliff_02',[-32*side,-1.641,3.085],.039,[1.534,1.172,1.466])
    u.prop('coast_line_02',[-19*side,-1.871,9.143],-.125,[1.19,1.384,.791])
    for(let i=0;i<11;i++){
      const x=-(12.964+i*6.941)*side
      u.prop('coast_rocks_03',[x,-3.376,r(7.45,14.314)],r(-.57,.78),[r(.65,1.114),r(.621,1.152),r(.471,1.233)])
      u.prop('coast_land_rocks_02',[x,-1.903,r(19.76,25.311)],r(-1.898,1.793),r(.8,1.761))
    }
    for(let i=0;i<8;i++)u.prop('coast_land_rocks_02',[-r(10,100)*side,-2.28,r(26,36)],r(0,TAU),[r(.62,1.114),r(.694,1.783),r(.81,1.49)])
  }
}
export function bluff(w){
  const west=new Frame(w,[-158,0,0],PI/2)
  const east=new Frame(w,[158,0,0],-PI/2)
  const south=new Frame(w,[0,0,158],PI)
  bluffs(west,-160,-41,81384)
  buttress(west,-41,47,42053)
  bluffs(west,47,80,8194)
  bluffs(east,-80,-34,81763)
  buttress(east,-34,69,3516)
  bluffs(east,69,160,76046)
  bluffs(south,-160,-61,71059)
  buttress(south,-61,47,24077)
  bluffs(south,47,160,76113)
  cove(w)
}
