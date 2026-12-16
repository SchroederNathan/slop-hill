// Stretch a sheet over a series of cross-sections. Track distance along the
// skin so a scuff can continue over a rolled edge. The last point of a closed
// section is implicit. Split the normals only at the specified folds.
import {X,Y,Z,TAU,unit,plus,sub,scale,add,dot,cross,len} from './build.js'

const tangent=(a,p,b)=>{
  if(!a)return unit(sub(b,p))
  if(!b)return unit(sub(p,a))
  return unit(plus(unit(sub(p,a)),unit(sub(b,p))))
}

export function loft(f,rows,material,{closed=false,fold=[],span=1,wrap=false,uv}={}){
  const count=rows[0].length,n=rows.length,ends=closed?count:count-1
  const cuts=new Set(fold)
  const pos=(i,j)=>rows[wrap?(j+n)%n:j]?.[closed?(i+count)%count:i]
  const regular=typeof material!=='function'
  const perBand=Array.isArray(material)
  let v=0
  const section=j=>{
    const p=rows[j%n],before=j?rows[(j-1)%n]:null
    if(before){
      let distance=0
      for(let i=0;i<count;i++)distance+=len(sub(p[i],before[i]))
      v+=distance/count/span
    }
    let u=0
    const band=[]
    for(let i=0;i<=ends;i++){
      const a=p[i%count],b=pos(i-1,j),c=pos(i+1,j)
      if(i)u+=len(sub(a,b))/span
      let across=tangent(pos(i,j-1),a,pos(i,j+1))
      // At a closed tip of an open strip (the windscreen fairing),
      // consecutive rows can meet at the very same point. Borrow the
      // neighbouring chord so the surviving triangle has a unit normal.
      if(!closed&&(i===0||i===ends)&&dot(across,across)===0){
        const k=i===0?1:i-1
        across=tangent(pos(k,j-1),pos(k,j),pos(k,j+1))
      }
      const n=unit(cross(tangent(b,a,c),across))
      const split=cuts.has(i%count)
      const prev=split&&b?unit(cross(sub(a,b),across)):n
      const next=split&&c?unit(cross(sub(c,a),across)):n
      band.push({a,prev,next,uv:uv?uv(a,i,j):[u,v]})
    }
    return band
  }
  let below=section(0)
  for(let j=1;j<(wrap?n+1:n);j++){
    const above=section(j)
    for(let i=0;i<ends;i++){
      const m=regular?perBand?material[i]:material:material(i,j-1)
      if(!m)continue
      const a=below[i],b=below[i+1],c=above[i+1],d=above[i]
      f.face(a.a,b.a,c.a,d.a,m,0,[a.uv,b.uv,c.uv,d.uv],[a.next,b.prev,c.prev,d.next])
    }
    below=above
  }
}

// Extruded gasket, edging or rolled metal. Project the previous radial axis
// onto each new section to avoid the twist where the path turns vertical.
export function trim(f,points,radius,m,sides=5,closed=false,guide=null,seal=false){
  const n=points.length
  const at=i=>points[closed?(i+n)%n:i]
  let t=guide
  const rows=points.map((p,i)=>{
    const direction=tangent(at(i-1),p,at(i+1))
    if(!t||Math.abs(dot(direction,t))>.998)t=Math.abs(direction[1])<.965?Y:Z
    const b=unit(cross(direction,t))
    t=cross(b,direction)
    const r=typeof radius==='function'?radius(i):radius
    return Array.from({length:sides},(_,k)=>{
      const angle=TAU*k/sides
      return add(add(p,t,r*Math.cos(angle)),b,r*Math.sin(angle))
    })
  })
  loft(f,rows,m,{closed:true,wrap:closed,span:m.span})
  if(seal&&!closed){
    cap(f,points[0],rows[0],m,unit(sub(points[0],points[1])))
    cap(f,points[n-1],rows[n-1],m,unit(sub(points[n-1],points[n-2])))
  }
}

// Rounded rectangle, wound counterclockwise when viewed from +Z. Useful for
// the successive lips of a pressed panel, a window gasket or an instrument.
export function rim(w,h,r,n=4){
  const points=[]
  for(let k=0;k<4;k++){
    const x=(k===0||k===3?1:-1)*(w*.5-r),y=(k<2?1:-1)*(h*.5-r)
    for(let i=0;i<=n;i++){
      const a=(k+i/n)*TAU/4
      points.push([x+Math.cos(a)*r,y+Math.sin(a)*r])
    }
  }
  return points
}

export function cap(f,center,edge,m,normal,span=m.span){
  const s=unit(cross(normal,Math.abs(normal[1])<.93?Y:X)),t=cross(normal,s)
  const uv=a=>[dot(a,s)/span,dot(a,t)/span]
  for(let i=0;i<edge.length;i++){
    const a=edge[i],b=edge[(i+1)%edge.length]
    f.face(center,a,b,null,m,0,[uv(center),uv(a),uv(b)],[normal,normal,normal])
  }
}

// A bezel or turned casting. Profiles are pairs of radius and signed offset.
export function turn(f,origin,axis,profile,m,sides=24){
  const a=unit(cross(axis,Math.abs(axis[1])<.93?Y:Z)),b=cross(axis,a)
  const rays=Array.from({length:sides},(_,i)=>{
    const angle=TAU*i/sides
    return add(scale(a,Math.cos(angle)),b,Math.sin(angle))
  })
  const rings=profile.map(([r,z])=>rays.map(ray=>add(add(origin,axis,z),ray,r)))
  loft(f,rings,m,{closed:true,span:m.span})
  return rings
}
