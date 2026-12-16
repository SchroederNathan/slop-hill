import * as T from 'three'
import {districtRange} from './district-buffers.js'

// Split only opaque district faces, after the fire trees and depth masks
// have consumed the original triangle order. Leave the district bounds
// and the choice of detail level shared by both materials.
export function splitSurfaces(mesh,{idx,ink,counts},mapped){
  const starts=new Uint32Array(counts.length)
  let total=0,i=0
  for(let k=0;k<counts.length;k++){
    for(;i<counts[k];i+=3)if(ink[idx[i]*4+3]>=32)total+=3
    starts[k]=total
  }
  if(total===idx.length)return null
  const full=mesh.material
  mesh.material=mapped
  if(!total)return null

  // Place the coarsest faces at the join and grow finer levels outwards.
  // [special 5 ... 0][mapped 0 ... 5] gives each level one contiguous
  // range for the shadow cameras, which use the same shader for both.
  const ordered=new idx.constructor(idx.length)
  let right=total
  i=0
  for(let k=0;k<counts.length;k++){
    let left=starts[k]=total-starts[k]
    for(;i<counts[k];i+=3){
      let pos
      if(ink[idx[i]*4+3]<32){pos=right;right+=3}
      else{pos=left;left+=3}
      ordered[pos]=idx[i]
      ordered[pos+1]=idx[i+1]
      ordered[pos+2]=idx[i+2]
    }
  }
  idx.set(ordered)

  // Independent draw ranges over the very same GPU buffers.
  const src=mesh.geometry,geometry=new T.BufferGeometry()
  geometry.attributes=src.attributes
  geometry.index=src.index
  geometry.boundingBox=src.boundingBox
  geometry.boundingSphere=src.boundingSphere
  const special=new T.Mesh(geometry,full)
  special.matrixAutoUpdate=false
  special.layers.mask=mesh.layers.mask
  special.fireBounds=mesh.fireBounds
  mesh.add(special)
  return {special,starts,join:total}
}

export function setSurfaceRange(mesh,{special,starts,join},level,count,shadow){
  const start=starts[level]
  const extra=shadow?0:join-start
  districtRange(mesh,start+extra,count-extra)
  special.visible=extra>0
  if(extra)districtRange(special,start,extra)
}
