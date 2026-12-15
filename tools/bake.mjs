import {writeFileSync,readFileSync,mkdirSync,openSync,writeSync,closeSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {build} from '../world/index.js'
import {ATLAS} from '../world/build.js'
import {rose} from '../world/parish.js'
import {grid} from '../world/lighting.js'
import {tracedProps} from './traced-props.mjs'

const [samples=32,probes=18,threads=6,bounces=3]=process.argv.slice(2).map(Number)
const w=build(true)
const shells=await tracedProps(w)
if(!shells.every(Number.isFinite))throw Error('Invalid scan in lighting pass')
const geometry=(w.triangles.length+shells.length)/12
const {instance:{exports:g}}=await WebAssembly.instantiate(readFileSync('public/runtime/the-bell-below.wasm'))
g.spawn(0,0,0,0,0,0)
const ptr=g.present(), frame=new Float32Array(g.memory.buffer,ptr,128)
const out=openSync('.work/bake.bin','w')
const ints=a=>writeSync(out,new Int32Array(a))
const floats=a=>writeSync(out,new Float32Array(a))
ints([ATLAS,geometry,w.charts.length])
floats(frame.slice(20,23))
floats(frame.slice(24,27))
floats([...rose.p,...rose.n,.5/rose.radius])
const pane=execFileSync('.work/py/bin/python',['-c',
  "from PIL import Image;import sys;sys.stdout.buffer.write(Image.open('public/surface/mariners.webp').convert('RGB').resize((256,256)).tobytes())"])
if(pane.length!==256*256*3)throw Error('Invalid Mariners rose')
writeSync(out,pane)
ints(grid.dims);floats(grid.start);floats(grid.spacing)
// The amber receiver lamps change at runtime and must not tint the bake.
const lights=w.lights
ints([lights.length])
for(const l of lights){
  floats([...l.p,...l.colour,l.radius*l.radius])
  ints([l.station])
}
for(const c of w.charts){
  ints([c.x,c.y,c.w,c.h])
  floats([...c.a,...c.u,...c.v,...c.n])
}
floats(w.triangles)
writeSync(out,shells)
closeSync(out)
console.log(w.texels,'surface texels')
const run=(cmd,...args)=>execFileSync(cmd,args,{stdio:'inherit'})
run('clang++','-std=c++20','-O3','-ffast-math','-pthread','tools/tracer.cpp','-o','.work/tracer')
run('.work/tracer',String(samples),String(probes),String(threads),String(bounces))
mkdirSync('public/light',{recursive:true})
run('.work/py/bin/python','tools/pools.py',String(lights.length))
if(!samples)process.exit(0)
const [x,y,z]=grid.dims
// Three upright bands for the atlas and six columns of probe slices.
const rows=Math.max(...w.charts.map(c=>c.y+c.h+2))
if(rows*3>4096)throw Error('Light charts exceed three bands at 4096px')
run('.work/py/bin/python','tools/daylight.py',String(ATLAS),String(rows),String(x),String(y*z))
writeFileSync('public/light/bake.json',JSON.stringify({samples,probes,probeBands:6,bounces,rows,texels:w.texels,charts:w.charts.length,lamps:lights.filter(l=>l.station<0).length,pointShadows:lights.length,triangles:geometry,scans:shells.length/12,grid}))
