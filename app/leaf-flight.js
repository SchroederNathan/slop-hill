// Slip and tumble of an unsteady, thin sheet. Store a trajectory when
// the leaf is released. Replaying the same instant must give the same
// pose to a shadow, both eyes of the water reflection and every lens ray.
import {random,TAU,clamp} from '../world/build.js'
import {riseAt} from '../world/parkland.js'
import {drift} from './roofs.js'
import {forecast} from './climate.js'

const hz=24,dt=1/hz
const norm=1/Math.hypot(...drift),wx=drift[0]*norm,wz=drift[1]*norm
const ease=x=>x*x*(3-2*x)
const cell=n=>Math.floor(n/4)
export function support(blocks){
  const cells=new Map()
  for(const [x,y,z,w,h,d,yaw,pitch,roll] of blocks){
    const top=y+h*.5
    if(top<=.001||y-h*.5>30)continue
    const a=w*.5,b=d*.5,s=Math.sin(yaw),c=Math.cos(yaw)
    const dx=Math.abs(c)*a+Math.abs(s)*b,dz=Math.abs(c)*b+Math.abs(s)*a
    const box={x,z,a,b,s,c,top,bottom:y-.5*h,tilted:!!(pitch||roll)}
    for(let i=cell(x-dx);i<=cell(x+dx);i++)for(let j=cell(z-dz);j<=cell(z+dz);j++){
      const key=i+128*j
      if(!cells.has(key))cells.set(key,[])
      cells.get(key).push(box)
    }
  }
  return (x,y,z)=>{
    if(Math.abs(x)>159||z< -79||z>159)return Infinity
    let surface=riseAt(x,z)
    const boxes=cells.get(cell(x)+128*cell(z))
    if(boxes)for(let i=0;i<boxes.length;i++){
      const box=boxes[i]
      if(y+.152<box.bottom||y>box.top+.113)continue
      const dx=x-box.x,dz=z-box.z
      if(Math.abs(dx*box.c-dz*box.s)>box.a||Math.abs(dx*box.s+dz*box.c)>box.b)continue
      // Discard releases through a wall, vehicle or sloping roof.
      if(box.tilted||box.top>.211&&box.top>surface+.211)return Infinity
      surface=Math.max(surface,box.top)
    }
    return surface
  }
}

export function flightBuffer(){
  // The last airborne sample may be followed by ten landing samples.
  return new Float32Array((19*hz+9)*6)
}

// Projected area changes as the lamina turns edge-on. Resist motion
// strongly along its normal and slowly along its tangent. Gravity and
// the alternating lift produce the little reversals in horizontal drift.
export function release(seed,point,start,setting,level,poses=flightBuffer()){
  const r=random(seed),wet=forecast(start,setting).rain
  const drag=r(4.19,9.074)/(1+.615*wet)
  let phase=r(0,TAU),spin=r(-1.39,1.39),yaw=r(0,TAU)
  const frequency=r(5.5,10.13),arc=r(.648,1.236)
  const gust=r(.6,1.06)*(.726+1.375*wet)
  let x=point.x,y=point.y,z=point.z
  let vx=wx*gust,vy=-.16,vz=wz*gust
  let at=0
  let lower=0
  for(let k=0;k<19*hz;k++){
    const t=start+k*dt,eddy=x*.167+z*.037-t*1.31
    const speed=gust*(1+.51*Math.sin(eddy)+.183*Math.cos(.33*x-.166*z-2.617*t))
    const cross=.534*Math.sin(.87*x+z*.63-t*2.107)
    const u=vx-wx*speed+wz*cross,v=vz-wz*speed-wx*cross
    const j=vy-.19*Math.sin(.56*z-y*.84-1.453*t)
    const air=Math.hypot(u,j,v)
    phase+=dt*(frequency+.811*air)
    spin+=dt*(1.847*Math.sin(.479*phase)-.511*spin)
    yaw+=dt*spin
    const tilt=arc*Math.sin(phase),roll=.507*Math.cos(phase*.459)
    const s=Math.sin(yaw),c=Math.cos(yaw),a=Math.sin(roll),b=Math.cos(roll)
    const nx=-c*a+s*Math.sin(tilt)*b,ny=Math.cos(tilt)*b,nz=s*a+c*Math.sin(tilt)*b
    const normal=nx*u+ny*j+nz*v
    const force=normal*Math.abs(normal)*drag
    const slip=air*drag*.128
    vx-=dt*(nx*force+slip*u)
    vy-=dt*(ny*force+slip*j+9.81)
    vz-=dt*(nz*force+slip*v)
    const floor=level(x,y,z)
    if(floor===Infinity)return null
    const gap=y-floor
    if(gap<.015){
      const dx=riseAt(x+.085,z)-riseAt(x-.085,z)
      const dz=riseAt(x,z+.085)-riseAt(x,z-.085)
      lower=floor+.009
      if(Math.abs(level(x,lower,z)-floor)>.002)return null
      // At impact the petiole strikes first, losing energy to the wet road.
      // Project the final attitude onto the grade beneath the leaf.
      const pitch=-Math.atan((dx*s+dz*c)/.17)
      const lean=Math.atan((dx*c-dz*s)/.17)
      const bounce=.044*(1-.852*wet)
      for(let n=0;n<=9;n++){
        const h=bounce*Math.sin(n*Math.PI/9)*(1-n/9)
        poses[at++]=x;poses[at++]=lower+h;poses[at++]=z
        poses[at++]=yaw;poses[at++]=pitch+h*4;poses[at++]=lean-h*2
      }
      return {poses:poses.slice(0,at),end:at/(6*hz)-dt,wet}
    }
    const free=ease(clamp((gap-.01)/.213))
    poses[at++]=x;poses[at++]=y;poses[at++]=z
    poses[at++]=yaw;poses[at++]=tilt*free;poses[at++]=roll*free
    x+=vx*dt
    y+=vy*dt
    z+=vz*dt
  }
  return null
}

export function sample({poses,end},age,out){
  const tick=clamp(age*hz,0,poses.length/6-1)
  const i=Math.floor(tick)*6,j=Math.min(i+6,poses.length-6)
  const a=tick-i/6
  for(let k=0;k<6;k++)out[k]=poses[i+k]*(1-a)+poses[j+k]*a
  return age-end
}
