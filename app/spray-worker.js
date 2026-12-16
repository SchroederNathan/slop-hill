import {crossingSpray} from '../world/spindrift.js'

self.onmessage=({data:{start,small}})=>{
  const spray=crossingSpray(start,small)
  self.postMessage(spray,Object.values(spray).map(a=>a.buffer))
  self.close()
}
