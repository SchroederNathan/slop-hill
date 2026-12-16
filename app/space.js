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

// Without the sea, only surfaces within 21 mm of street level can read
// the planar reflection. Inside a closed shop bay every ray to that band
// crosses the floor or an opaque wall unless it points toward the front.
export function seesStreet(camera,interior){
  const p=camera.projectionMatrix.elements,m=camera.matrixWorld.elements
  if(camera.position.y>.1&&upperRay(p,-m[1],-m[5],-m[9])<-.001)return false
  if(!interior)return true
  const reach=camera.near*(1+(1+Math.abs(p[8]))/p[0]+(1+Math.abs(p[9]))/p[5])
  if(reach>.3)return true
  const x=Math.sin(interior.yaw),z=Math.cos(interior.yaw)
  return upperRay(p,x*m[0]+z*m[2],x*m[4]+z*m[6],x*m[8]+z*m[10])>=-.001
}
