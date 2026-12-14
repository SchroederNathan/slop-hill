import vertex from './shaders/world.vert?raw'
import shader from './shaders/world.frag?raw'
import {finishes} from '../world/build.js'

const names=Object.entries(finishes).map(([key,n])=>'#define F_'+key+' '+n+'.')
export const worldV=[...names,vertex].join('\n')
export default [...names,shader].join('\n')
