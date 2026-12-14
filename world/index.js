import {District} from './build.js'
import {station} from './terminal.js'
export function build(bake=false){
  const w=new District(bake)
  station(w)
  return w.finish()
}
