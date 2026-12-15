import fixtures from './shaders/fixtures.glsl?raw'
import lighting from './shaders/lighting.glsl?raw'
import probes from './shaders/probes.glsl?raw'
import meters from './shaders/meter.glsl?raw'
import {inserts} from '../world/inserts.js'
import botany from './shaders/botany.glsl?raw'
import wind from './shaders/shelter.glsl?raw'
import vertex from './shaders/world.vert?raw'
import windows from './shaders/windows.glsl?raw'
import glass from './shaders/glass.glsl?raw'
import shader from './shaders/world.frag?raw'
import {finishes,layers,maxLookouts} from '../world/build.js'
import enamel from './shaders/enamel.glsl?raw'
import edges from './shaders/edges.glsl?raw'
import relief from './shaders/relief.glsl?raw'
import {depths} from '../world/depth.js'
import {lightDefines} from './lights.js'

const field=layers.map(k=>`vec2(${depths[k].join(',')})`).join(',')
const names=Object.entries(finishes).map(([key,n])=>'#define F_'+key+' '+n+'.')
export const worldV=[...names,'#define MAX_LOOKOUTS '+maxLookouts,wind,vertex].join('\n')
const corner=k=>'vec2('+inserts[k].slice(0,2).join(',')+')'
const gauges=['#define BAND_INK '+corner('band'),'#define COIL_INK '+corner('strength'),meters].join('\n')
const detail=[gauges,'#define RELIEF_COUNT '+layers.length,'#define RELIEF_SCALES '+field,relief,edges].join('\n')
export default [...names,...lightDefines(),fixtures,probes,shader.replace('// direct lighting',lighting).replace('// coachwork',enamel).replace('// leaf optics',botany).replace('// sealed rooms',windows+'\n'+detail).replace('// through glass',glass)].join('\n')
