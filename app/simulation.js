import {spindle,radius,bearing,suspension} from '../world/midway.js'
import {register,readPulse,visitorCache} from './encounters.js'
export const start=[4.18,0,85.9,-2.01,.015]
export async function loadGame(world){
  const response=await fetch('/runtime/slop-hill.wasm')
  if(!response.ok)throw Error('Could not load the simulation')
  const {instance}=await WebAssembly.instantiate(await response.arrayBuffer())
  return simulation(instance.exports,world)
}
export function simulation(game,world,actors=world.haunts,shelters=world.shelters||[]){
  game.clear()
  if(actors)register(game,actors,shelters)
  game.wheel(...spindle,bearing,radius,suspension)
  if(world.ground){
    const {x,z,width,depth,spacing,samples}=world.ground
    const ptr=game.heights(x,z,width,depth,spacing)
    new Float32Array(game.memory.buffer,ptr,samples.length).set(samples)
  }
  for(const block of world.blocks)game.obstacle(...block)
  for(const node of world.signals)game.marker(...node)
  for(const p of world.tripods||[])game.tripod(p.id,...p.here,...p.subject,Math.round(p.power*100))
  const visitors=actors&&visitorCache(actors.length)
  function frame(){
    const ptr=game.present()
    const snapshot=new Float32Array(game.memory.buffer,ptr,158)
    const state=new Float64Array(140)
    state.set(snapshot.subarray(0,128))
    state[12]+=snapshot[128]*65536+snapshot[133]*2**32
    state.set(snapshot.subarray(129,133),128)
    state.set(snapshot.subarray(134,142),132)
    const s=snapshot.subarray(142)
    state.panel={id:s[0],choice:s[1],age:s[2],moves:s[3],error:s[4],accepted:s[5],
      attached:s[6],plugs:Array.from(s.subarray(7,10)),position:s[10],
      roll:!!s[11],latch:!!s[12],still:!!s[13],size:s[14],intent:s[15]}
    if(actors)state.pulse=readPulse(game,actors.length,visitors)
    return state
  }
  function spawn(position=start,progress=0,line=[0,0,0,0],life={}){
    if(actors)game.survival(life.health??100,life.grace||0)
    game.conveyor(world.circuit||0,...line)
    game.spawn(...position,progress)
    return frame()
  }
  return {frame,spawn,drive:game.drive,direct:game.direct}
}
