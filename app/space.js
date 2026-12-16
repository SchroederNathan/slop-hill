import {clamp} from '../world/build.js'

// Distance inside each oriented room. Doorways have a transition band so
// the soundscape and exposure settle gradually while crossing the threshold.
export function roomAt(rooms,p){
  let amount=0,room=null,interior=null
  for(const r of rooms){
    const y=Math.abs(p.y-r.p[1])
    if(y>r.half[1])continue
    const dx=p.x-r.p[0],dz=p.z-r.p[2],c=Math.cos(r.yaw),s=Math.sin(r.yaw)
    const inner=Math.min(r.half[0]-Math.abs(dx*c-dz*s),r.half[2]-Math.abs(dx*s+dz*c))
    // Stay clear of the 36 cm side walls, raised floor and lintel.
    if(r.frontOnly&&inner>.72&&p.y>.5&&p.y<4)interior=r
    const t=clamp((inner+.763)/2.43)*(r.shelter??1)
    if(t>amount){amount=t;room=r.name}
  }
  return {amount:amount*amount*(3-2*amount),name:room,interior}
}

// Largest component along an axis across all four perspective rays.
// Include jitter, lens shift and roll. A linear function on the image
// rectangle reaches its maximum at a corner.
function upperRay(p,x,y,z){
  return (Math.abs(x)+x*p[8])/p[0]+(Math.abs(y)+y*p[9])/p[5]-z
}

// Test a world-space plane through the eye against the whole image.
function toward(p,m,x,y,z){
  return upperRay(p,x*m[0]+y*m[1]+z*m[2],x*m[4]+y*m[5]+z*m[6],x*m[8]+y*m[9]+z*m[10])
}

// Without the sea, only surfaces within 21 mm of street level can read
// the planar reflection. Inside a closed shop bay every ray to that band
// must pass through the front, including its windows and open door.
export function seesStreet(camera,interior){
  const p=camera.projectionMatrix.elements,m=camera.matrixWorld.elements
  if(camera.position.y>.1&&upperRay(p,-m[1],-m[5],-m[9])<-.001)return false
  if(!interior)return true
  const reach=camera.near*(1+(1+Math.abs(p[8]))/p[0]+(1+Math.abs(p[9]))/p[5])
  if(reach>.3)return true
  const x=Math.sin(interior.yaw),z=Math.cos(interior.yaw)
  if(toward(p,m,x,0,z)<-.001)return false
  // In shop coordinates a ray pointing forward by f and sideways by s
  // reaches the front at offset u + s*d/f. Test each edge separately
  // without dividing by f. Expand the opening past the 152 mm floor
  // and both walls to keep grazing views conservative.
  const dx=camera.position.x-interior.p[0],dz=camera.position.z-interior.p[2]
  const u=dx*z-dz*x,d=interior.half[2]-dx*x-dz*z
  const half=interior.half[0]+.015,left=half+u,right=half-u
  const height=camera.position.y-.124
  return toward(p,m,left*x+d*z,0,left*z-d*x)>=-.001&&
    toward(p,m,right*x-d*z,0,right*z+d*x)>=-.001&&
    toward(p,m,height*x,d,height*z)>=-.001
}
