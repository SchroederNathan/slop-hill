import * as T from 'three'

// A meadow quad is wound from left to right along the soil. Keep both
// upper corners attached to that same root as somebody brushes past.
export function anchorBlades(geometry){
  const {position,ink}=geometry.attributes
  const anchor=new Int8Array(3*position.count),v=position.array
  for(let i=0;i<position.count;i+=4){
    const layer=ink.getW(i)
    if(layer<37||layer>39)continue
    const j=3*i
    for(let d=0;d<3;d++){
      const centre=(v[j+d]+v[j+3+d])*.5
      for(let k=j+d;k<j+12;k+=3)anchor[k]=Math.round(Math.max(-127,Math.min(127,(centre-v[k])*91)))
    }
  }
  geometry.deleteAttribute('chart')
  geometry.setAttribute('bladeRoot',new T.BufferAttribute(anchor,3))
}

// Sample travelled distance, independently of render rate. A plant stays
// pressed under a resting foot. Behind it each contact relaxes in place.
export function footTrail(){
  const points=Array.from({length:7},()=>new T.Vector4(0,0,0,0))
  const dates=points.map(()=>-Infinity)
  let last=-1,prev=-Infinity
  const push=(x,y,z,t)=>{
    last=(last+1)%(points.length-1)
    points[last].set(x,y,z,1)
    dates[last]=t
  }
  return {points,update(frame,t){
    const x=frame[0],y=frame[16],z=frame[2],ground=frame[10]&&frame[126]===0
    const current=points[points.length-1]
    const backward=t<prev
    const warp=Math.hypot(current.x-x,current.z-z)>3.8||Math.abs(y-current.y)>2.2
    if(backward||warp){
      last=-1
      dates.fill(-Infinity)
    }
    if(ground){
      if(last<0||!current.w)push(x,y,z,t)
      const dx=x-points[last].x,dz=z-points[last].z
      const d=Math.hypot(dx,dz)
      if(d>.274){
        const steps=Math.ceil(d/.46)
        const ox=x-dx,oz=z-dz
        for(let i=1;i<=steps;i++)push(ox+dx*i/steps,y,oz+dz*i/steps,t)
      }else dates[last]=t
    }
    current.set(x,y,z,ground?1:0)
    for(let i=0;i<points.length-1;i++){
      const age=Math.min(1,Math.max(0,(t-dates[i])/1.636))
      points[i].w=1-age*age*(3-2*age)
    }
    prev=t
  }}
}
