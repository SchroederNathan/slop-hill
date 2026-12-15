// Survey the low ground once, in four channels. The high-frequency part
// of a deposit is sampled from the scanned materials, so there are no
// screen-space marks and a reflection can use the same map as the eye.
import {axles} from '../world/coachwork.js'
import {random,rot,add,clamp} from '../world/build.js'

const x0=-164,z0=-88,width=328,depth=256
export const apron=[x0,z0,1/width,1/depth]
export function silt(world,n,field=new Uint8Array(n*n*4)){
  const dx=width/n,dz=depth/n
  const deposit=0,humus=1,shade=2,tyre=3
  // Signed distance to a rotated footprint with a soft outer skirt.
  // Accumulate maxima so crossed strips never double the density.
  function stamp(layer,x,z,a,b,yaw,falloff,power){
    const s=Math.sin(yaw),c=Math.cos(yaw)
    const l=Math.abs(a*c)+Math.abs(b*s)+falloff
    const h=Math.abs(a*s)+Math.abs(b*c)+falloff
    const x1=Math.max(0,Math.floor((x-x0-l)/dx))
    const x2=Math.min(n,Math.ceil((x-x0+l)/dx))
    const z1=Math.max(0,Math.floor((z-z0-h)/dz))
    const z2=Math.min(n,Math.ceil((z-z0+h)/dz))
    const inv=1/falloff,scale=255*power
    for(let j=z1;j<z2;j++){
      const v=z0+(j+.5)*dz-z
      for(let i=x1;i<x2;i++){
        const u=x0+(i+.5)*dx-x
        const ex=Math.max(0,Math.abs(u*c-v*s)-a)
        const ez=Math.max(0,Math.abs(u*s+v*c)-b)
        const t=Math.max(0,1-Math.sqrt(ex*ex+ez*ez)*inv)
        const k=4*(j*n+i)+layer
        field[k]=Math.max(field[k],Math.round(scale*t*t*(3-2*t)))
      }
    }
  }
  // Silt piles up at a wall or a kerb and tapers into the wheel paths.
  for(const [x,y,z,w,h,d,yaw,pitch,roll] of world.blocks){
    const top=y+h*.5
    if(top<.067||y-h*.5>.274||Math.abs(pitch)+Math.abs(roll)>.64)continue
    if(w===1.821||w===1.553)continue
    const a=w*.5,b=d*.5
    const large=Math.max(a,b)>2
    stamp(shade,x,z,a,b,yaw,top>.38?.801:.442,top>.38?.79:.431)
    if(large||a+b>1.3){
      stamp(deposit,x,z,a,b,yaw,large?2.484:1.167,large?.937:.646)
      stamp(humus,x,z,a,b,yaw,1.278,top<.18?.673:.418)
    }
  }
  for(const {id,p:[x,y,z],s} of world.plants){
    if(y>.315||!id.includes('tree'))continue
    const size=typeof s==='number'?s:s[0]
    stamp(humus,x,z,.33*size,.683*size,0,1.2+(id==='jacaranda_tree'?3.71:1.92)*size,1)
    stamp(deposit,x,z,.13,.1,0,1.833*size,.773)
  }
  for(const [x,z,a,b,yaw,intensity,leaves] of world.deposits){
    stamp(deposit,x,z,a*.254,b*.254,yaw,Math.max(a,b),intensity)
    if(leaves)stamp(humus,x,z,a*.27,b*.27,yaw,Math.max(a,b)*.813,leaves)
  }
  // Slurry left by each stranded vehicle is aligned to its rear axle.
  for(const {p,yaw} of world.vehicles){
    const [x,y,z]=p
    if(y>.17)continue
    stamp(deposit,x,z,.664,1.758,yaw,1.465,.738)
    stamp(shade,x,z,.687,1.764,yaw,.629,.903)
    const r=random(Math.floor(177*x+299*z))
    const arc=r(-.127,.143),span=r(4,13)
    for(const side of [-1,1]){
      for(const axle of axles){
        const [a,,b]=add(p,rot([side*.783,0,axle],yaw),1)
        stamp(shade,a,b,.111,.169,yaw,.47,1)
      }
      for(let i=0;i<15;i++){
        const t=i/14,k=span*t
        const [a,,b]=add(p,rot([side*.78+arc*t*k,0,axles[0]-k],yaw),1)
        stamp(tyre,a,b,.034,.051*span,yaw-arc*2*t,.29+dx*.672,.931*clamp(1.28-t*1.316))
      }
    }
  }
  return field
}
