// The array layer order is part of the shader interface. Share the artist
// sources with the release packer so every layer keeps its original index.
import {layers} from './build.js'
import pools from './pools.js'
import {maps} from './reflections.js'
import {pages} from './bills.js'

export const castLayers=['tissue','duck','serge','hide','oxide','nacre']
export function streetLayers(silt){
  const day=[...layers,'mariners',...pools]
  const firstReflection=day.length
  day.push(...maps)
  const siltIndex=day.push(silt)-1
  const roomIndex=day.length
  day.push(...Array.from({length:6},(_,i)=>'interior-'+i),'remnants')
  const billIndex=day.length
  day.push(...pages)
  const insertIndex=day.push('inserts')-1
  return {day,firstReflection,siltIndex,roomIndex,billIndex,insertIndex}
}
