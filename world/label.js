import {mat,finishes} from './build.js'
import {inserts} from './inserts.js'

const plate=mat('grime',0xad9b64,.515)
export function insert(key,type=0,id=0){
  const [x,y,w,h]=inserts[key]
  const m={...plate,t:[type,id,0],layer:finishes.INSERT}
  const uv=(s,t)=>[(x+.5+s*(w-1))/1024,(y+.5+t*(h-1))/1024]
  return {m,uv}
}
