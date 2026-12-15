// Pick a support for the small loose pieces that wash up on streets.
// Keep them out of furnished rooms and above the local kerb, even when
// a tree's leaves have blown across both edges of a pavement.
import {riseAt} from './parkland.js'

export function streetLevel(w){
  const cells=new Map(),cell=v=>Math.floor(v*.25)
  function insert(x,z,a,b,t,top){
    const s=Math.sin(t),c=Math.cos(t)
    const u=Math.abs(a*c)+Math.abs(b*s)
    const v=Math.abs(a*s)+Math.abs(b*c)
    const box={x,z,a,b,s,c,top}
    for(let j=cell(z-v);j<=cell(z+v);j++)for(let i=cell(x-u);i<=cell(x+u);i++){
      const id=i+128*j
      let bucket=cells.get(id)
      if(!bucket){bucket=[];cells.set(id,bucket)}
      bucket.push(box)
    }
  }
  for(const [x,y,z,width,h,depth,angle,tilt,roll] of w.blocks){
    const top=y+h*.5
    if(top<.008||y-h*.5>1.28)continue
    insert(x,z,width*.5,depth*.5,angle,top>.235||tilt||roll?Infinity:top)
  }
  for(const {p:[x,y,z],half:[a,b,d],yaw=0} of w.rooms)if(y-b<1.61)insert(x,z,a,d,yaw,Infinity)
  return (x,z)=>{
    if(Math.abs(x)>158||z< -79||z>158)return Infinity
    let y=riseAt(x,z)
    const boxes=cells.get(cell(x)+128*cell(z))
    if(boxes)for(let k=0;k<boxes.length;k++){
      const q=boxes[k]
      const u=x-q.x,v=z-q.z
      if(Math.abs(u*q.c-v*q.s)>q.a||Math.abs(u*q.s+v*q.c)>q.b)continue
      if(q.top===Infinity)return Infinity
      y=Math.max(y,q.top)
    }
    return y
  }
}
