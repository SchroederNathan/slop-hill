export const start=[3.7,1.44,15.6,.266,-.113]
export async function loadGame(world){
  const response=await fetch('/runtime/low-water.wasm')
  if(!response.ok)throw Error('Could not load the simulation')
  const {instance}=await WebAssembly.instantiate(await response.arrayBuffer())
  return simulation(instance.exports,world)
}
export function simulation(game,world){
  game.clear()
  for(const block of world.blocks)game.obstacle(...block)
  for(const node of world.signals)game.marker(...node)
  function frame(){
    const ptr=game.present()
    return new Float32Array(game.memory.buffer,ptr,128).slice()
  }
  function spawn(position=start,progress=0){
    game.spawn(...position,progress)
    return frame()
  }
  return {frame,spawn,drive:game.drive}
}
