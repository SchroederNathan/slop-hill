import * as T from 'three'
import {magnification} from './projection.js'

// Group instances of a similar size into spatial cells. A broad view may
// contain the trunks on a distant bank and none of the ground litter there.
// Keep each cell's exact union of bounding spheres for the six plane tests.
export function partition(groups,mobile){
  const byKey=new Map()
  let serial=0
  const point=new T.Vector3(),shell=new T.Sphere()
  for(const {meshes,items,span} of groups){
    const pieces=meshes.length===1
    for(const item of items){
      const {x,y,z}=item
      item.serial=++serial
      const s=item.size=span*item.scale
      const max=s>17?431:pieces?Math.min(77,(8+s*105)*(mobile?.7:1)):Math.min(255,20+s*38)
      const shadow=s>17?431:pieces?max:200
      item.meshes=meshes
      item.limit=max*max
      item.shadow=shadow*shadow
      // Divide the short range litter once more so a few large bricks
      // do not keep a whole patch of fine grit alive at seventy metres.
      const k=pieces?(s<.118?0:s<.39?1:2):s<1.511?3:s<7.793?4:5
      const side=k===0?8:k===5?32:16
      const key=[k,Math.floor(x/side),Math.floor(y/side),Math.floor(z/side)].join('/')
      let bin=byKey.get(key)
      if(!bin){
        bin={items:[],box:new T.Box3(),scans:!pieces,limit:0,shadow:0,margin:0}
        byKey.set(key,bin)
      }
      bin.items.push(item)
      bin.margin=Math.max(bin.margin,s)
      bin.limit=Math.max(bin.limit,max)
      bin.shadow=Math.max(bin.shadow,shadow)
      if(item.hull){
        bin.box.union(item.hull).expandByPoint(point.set(x,y,z))
        continue
      }
      shell.set(point.set(x,y+s*.32,z),s*.96)
      bin.box.expandByPoint(point.set(x-shell.radius,shell.center.y-shell.radius,z-shell.radius))
      bin.box.expandByPoint(point.set(x+shell.radius,shell.center.y+shell.radius,z+shell.radius))
    }
  }
  const bins=Array.from(byKey.values())
  for(const b of bins){
    // Ground fragments fit in a sphere of radius one about their
    // placement origin. Keep the full rotated sphere in light space.
    b.casters=b.scans?b.box:b.box.clone().expandByScalar(b.margin)
    b.box.getBoundingSphere(shell)
    b.center=shell.center.clone()
    b.maxRange2=b.limit*b.limit
    b.limit=(b.limit+shell.radius)**2
    b.shadow=(b.shadow+shell.radius)**2
  }
  return bins
}

// Only planes that cut the cell can reject an individual placement.
// Keep the exact far-corner test on the original box (including wind).
function clipCell({min:a,max:b},planes,out){
  let n=0
  for(let i=0;i<6;i++){
    const plane=planes[i],{x,y,z}=plane.normal,k=plane.constant
    if(x*(x>0?b.x:a.x)+y*(y>0?b.y:a.y)+z*(z>0?b.z:a.z)+k<0)return -1
    if(x*(x>0?a.x:b.x)+y*(y>0?a.y:b.y)+z*(z>0?a.z:b.z)+k<0)out[n++]=plane
  }
  return n
}
function outside(planes,count,{min:a,max:b}){
  for(let i=0;i<count;i++){
    const plane=planes[i],{x,y,z}=plane.normal
    if(x*(x>0?b.x:a.x)+y*(y>0?b.y:a.y)+z*(z>0?b.z:a.z)+plane.constant<0)return true
  }
  return false
}
function beyond(planes,count,x,y,z,radius){
  for(let i=0;i<count;i++){
    const plane=planes[i],n=plane.normal
    if(n.x*x+n.y*y+n.z*z+plane.constant< -radius)return true
  }
  return false
}

export function culler(groups,occlusion,mobile,receivers){
  const bins=partition(groups,mobile)
  const meshes=groups.flatMap(g=>g.meshes.flatMap(m=>m.fireBatch?[m,m.fireBatch]:[m]))
  for(const mesh of meshes){
    mesh.placements=new Uint32Array(mesh.instanceMatrix.count)
    mesh.matrixRange={start:0,count:0}
  }
  const faces=[],cuts=[]
  const frustum=new T.Frustum(),vp=new T.Matrix4()
  return (camera,pass,clip=null,mist=0,reach=Infinity,bias=1,casters=null)=>{
    const sun=pass==='sun',shadow=sun||pass==='torch',mirror=pass==='mirror'
    const p=camera.position
    const zoom=shadow?1:magnification(camera)
    const scale=bias*(mirror?1.953:pass==='torch'?1.81:1)/((mobile?.73:1)*zoom)
    const gain2=zoom*zoom
    const thin=bias>1
    const litter=gain2/(bias*bias)
    if(!sun)frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    const planes=sun?casters?.planes:frustum.planes
    const light=pass==='colour'?receivers?.active:0
    for(const mesh of meshes){
      mesh.count=0
      mesh.fireContact=false
      mesh.firstChange=Infinity
      mesh.afterChange=0
    }
    let visited=0
    for(const bin of bins){
      if(bin.center.distanceToSquared(p)>(shadow?bin.shadow:bin.limit*gain2))continue
      const n=planes?clipCell(sun?bin.casters:bin.box,planes,cuts):0
      if(n<0)continue
      if(!sun){
        // The cell contains every origin and LOD box. If its nearest
        // point is beyond the largest member's range, skip the cell.
        // Leave a margin before squaring the distance again.
        const near=Math.max(0,bin.box.distanceToPoint(p)-1e-6)
        if(near>reach+bin.margin)continue
        if(mirror){
          if(bin.margin<.14&&near*near>10*gain2)continue
          if(near*scale*(1+mist*Math.max(0,near-7)/32)>32+bin.margin*39)continue
        }
        if(thin&&!bin.scans&&near*near>bin.maxRange2*litter)continue
        if(thin&&shadow&&bin.margin<.25&&near*near>36*litter)continue
      }
      if(clip&&bin.scans&&(clip.below?bin.box.min.y>clip.y:bin.box.max.y<clip.y))continue
      const local=!shadow&&bin.items.length>=2?occlusion.candidates(bin.box,faces):null
      visited+=bin.items.length
      for(const item of bin.items){
        const dx=item.x-p.x,dy=item.y-p.y,dz=item.z-p.z
        const d2=dx*dx+dy*dy+dz*dz
        if(d2>(shadow?item.shadow:item.limit*gain2))continue
        const size=item.size
        if(thin&&!bin.scans&&d2>item.limit*litter)continue
        if(thin&&shadow&&size<.25&&d2>36*litter)continue
        if(mirror&&size<.14&&d2>10*gain2)continue
        const hull=item.hull
        if(hull){
          if(n&&outside(cuts,n,hull))continue
          if(clip&&(clip.below?hull.min.y>clip.y:hull.max.y<clip.y))continue
        }else if(sun){
          if(n&&beyond(cuts,n,item.x,item.y,item.z,size))continue
        }else{
          const y=item.y+size*.32
          if(n&&beyond(cuts,n,item.x,y,item.z,size*.96))continue
        }
        // Use the nearest point of a large scan's box for LOD. Keep
        // squared distances numeric through the common small-prop path.
        let distance2=d2
        const bounds=item.bounds
        if(bounds){
          const min=bounds.min,max=bounds.max
          const u=Math.max(0,min.x-p.x,p.x-max.x),v=Math.max(0,min.y-p.y,p.y-max.y),w=Math.max(0,min.z-p.z,p.z-max.z)
          distance2=u*u+v*v+w*w
        }
        const metres=Math.sqrt(distance2)
        if(metres>reach+size)continue
        const d=scale*metres*(1+mist*Math.max(0,metres-7)/32)
        if(mirror&&d>32+size*39)continue
        // Do the wall tests only for instances still in range.
        if(!shadow&&d2>9){
          if(hull?occlusion.box(hull,local):occlusion.hides(item.x,item.y+size*.32,item.z,size,size,size,local))continue
        }
        const tier=item.meshes.length===1||d<Math.min(22,6*size+.85)?0:d<Math.min(58,16*size+6)?1:2
        let mesh=item.meshes[tier]
        if(light&item.fireBits){
          mesh=mesh.fireBatch||mesh
          mesh.fireContact=true
        }
        // Placements never move. If a slot still belongs to the same
        // item it already has the correct Float32 matrix, even when
        // this camera sees only a shorter prefix of the previous list.
        const slot=mesh.count++
        if(mesh.placements[slot]===item.serial)continue
        mesh.placements[slot]=item.serial
        mesh.firstChange=Math.min(mesh.firstChange,slot);mesh.afterChange=slot+1
        const data=mesh.instanceMatrix.array,at=slot*16
        const elements=item.matrix.elements
        for(let k=0;k<16;k++)data[at+k]=elements[k]
      }
    }
    for(const mesh of meshes){
      mesh.visible=mesh.count>0
      if(!mesh.afterChange)continue
      // A camera can cull a batch without submitting it (e.g. wind
      // shadows use a separate layer). Union changes until WebGL has
      // actually consumed the previous range, including a hidden tail.
      const a=mesh.instanceMatrix,range=mesh.matrixRange
      let start=mesh.firstChange*16,end=mesh.afterChange*16
      if(a.updateRanges.length){
        start=Math.min(start,range.start)
        end=Math.max(end,range.start+range.count)
      }
      range.start=start
      range.count=end-start
      a.updateRanges[0]=range
      a.needsUpdate=true
    }
    return visited
  }
}
