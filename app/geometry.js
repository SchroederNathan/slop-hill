import {StaticDrawUsage} from 'three'

// Only permanent meshes can release CPU data after WebGL consumes it.
// Unseen LODs keep their arrays. Bounds, counts and shared depth attributes
// survive the upload. Losing this context checkpoints and reloads the game.
function release(){this.array=null}
export function immutable(g){
  if(!g.boundingSphere)g.computeBoundingSphere()
  for(const a of Object.values(g.attributes)){
    const buffer=a.isInterleavedBufferAttribute?a.data:a
    // Cars share a fixed body with a live reflection index per instance.
    if(buffer.usage===StaticDrawUsage)buffer.onUpload(release)
  }
  g.index.onUpload(release)
}
