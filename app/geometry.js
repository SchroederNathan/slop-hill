import * as T from 'three'

export function makeGeometry(g){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(g.p,3))
  geo.setAttribute('normal',new T.BufferAttribute(g.n,3,true))
  geo.setAttribute('uv',new T.BufferAttribute(g.uv,2))
  geo.setAttribute('chart',new T.BufferAttribute(g.lm,2,true))
  if(g.end)geo.setAttribute('extents',new T.BufferAttribute(g.end,2))
  geo.setAttribute('ink',new T.BufferAttribute(g.ink,4))
  geo.setIndex(new T.BufferAttribute(g.idx,1))
  geo.computeBoundingBox()
  geo.computeBoundingSphere()
  return geo
}

// Only permanent meshes can release CPU data after WebGL consumes it.
// Unseen LODs keep their arrays. Bounds, counts and shared depth attributes
// survive the upload. Losing this context checkpoints and reloads the game.
export function releaseArray(a){
  // Dropping the reference alone leaves several hundred MiB waiting for
  // the next collection. Mesh builders give each large attribute its own
  // store. Depth masks reuse that very attribute. Leave slices intact.
  if(a.byteLength>=8192&&a.byteLength===a.buffer.byteLength)a.buffer.transfer?.(0)
}
function release(){
  releaseArray(this.array)
  this.array=null
}
export function immutable(g){
  if(!g.boundingSphere)g.computeBoundingSphere()
  for(const a of Object.values(g.attributes)){
    const buffer=a.isInterleavedBufferAttribute?a.data:a
    // Cars share a fixed body with a live reflection index per instance.
    if(buffer.usage===T.StaticDrawUsage)buffer.onUpload(release)
  }
  g.index.onUpload(release)
}
