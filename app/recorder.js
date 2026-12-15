import * as T from 'three'
import {District,mat,finishes,clamp} from '../world/build.js'
import {origin,aluminium,spools,needle,keycap,ivoryKey,telltale,meterPin} from '../world/recorder.js'

export const centre=[origin[0],origin[1]+.313,origin[2]+.058]

export function transport(f){
  const mode=f[133],age=f[137]/60,key=f[136]
  const strike=key&&age<.46&&mode!==1
  const press=strike?clamp((.28-age)*8)*clamp(age*34+.27):0
  const energy=key?Math.exp(-age*2.68)*clamp((.71-age)*4)*(.943+.148*Math.sin(age*47.7)):0
  return {key,press,energy,lit:key&&age<(mode===1?.578:.316)?key:0,
    speed:mode===1?.125:mode===3?-.78:mode===4?.092:0}
}

function lens(){
  const w=new District()
  const opal={...mat('grime',0xfdaa2a,.167),layer:finishes.OPAL}
  w.tube([0,0,.003],[0,0,.011],.012,opal,18,.0098,true)
  return w.finish()
}

export function recorder(view,world,geometry,paint){
  const set=new T.Group()
  set.position.fromArray(origin)
  view.scene.add(set)
  const anchor=world.nearest(centre)
  function piece(district,at){
    const part=new T.Group()
    part.position.fromArray(at)
    for(const g of district.groups.values()){
      const printed=g.pass==='letters'
      if(!printed)for(let j=1;j<g.lm.length;j+=2)g.lm[j]=anchor
      const mesh=new T.Mesh(geometry(g),printed?paint:view.solids)
      if(!printed)mesh.layers.enable(2)
      part.add(mesh)
    }
    set.add(part)
    return part
  }
  const reel=piece(aluminium(),spools[0].p)
  const take=reel.clone()
  take.position.fromArray(spools[1].p)
  set.add(take)
  const knobs=[reel,take]
  const keys=[0,1,2].map(i=>piece(keycap(i),ivoryKey(i)))
  const bulbs=keys.map((_,i)=>piece(lens(),telltale(i)))
  const meter=piece(needle(),meterPin)
  let last=-Infinity,rate=0,length=0,level=0,kick=0
  const point=view.deckCentre=new T.Vector3(...centre)
  view.updateRecorder=(f,time,p)=>{
    const dt=clamp(time-last,0,.1)
    last=time
    set.visible=point.distanceToSquared(p)<29*29
    if(!set.visible)return
    const state=transport(f)
    const speed=state.speed
    rate+=(speed-rate)*(-Math.expm1(-dt*(f[133]===3?9:17)))
    length+=rate*dt
    if(!f[133]&&Math.abs(rate)<.00025)rate=0
    for(let i=0;i<2;i++)knobs[i].rotation.z=(i?1.874:-.641)+length/spools[i].r
    // Spring and dashpot in a moving-coil meter. Keep the mechanical
    // return stable on a slow phone and when opening a menu.
    for(let left=dt;left>.000001;left-=1/120){
      const step=Math.min(left,1/120)
      kick+=step*(722*(state.energy-level)-36*kick)
      level+=step*kick
    }
    meter.rotation.z=1.77-3.484*level
    for(let i=0;i<3;i++){
      bulbs[i].visible=state.lit===i+1
      keys[i].position.z=ivoryKey(i)[2]-(state.key===i+1?.022*state.press:0)
    }
    view.deckStamp=f[133]||rate?time:0
  }
}
