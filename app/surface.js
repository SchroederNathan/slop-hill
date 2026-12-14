import shader from './shaders/world.frag?raw'
import {finishes} from '../world/build.js'

const names=Object.entries(finishes).map(([key,n])=>'#define F_'+key+' '+n+'.')
export default [...names,shader].join('\n')
