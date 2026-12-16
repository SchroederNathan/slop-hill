import {WebGLRenderer} from 'three'
import {warmStreet,warmEntrance} from './warm-street.js'
import {wardrobe} from './cast/wardrobe.js'
import {Company} from './cast/company.js'
import {loadProps,populate} from './salvage.js'
import {populateStreets} from '../world/haunts.js'
import {build} from '../world/index.js'
import {compactDistricts} from './district-vertices.js'
import {images} from '../world/catalogue.js'
import {View} from './view.js'
import {materials} from './assets.js'
import {loadGame} from './simulation.js'
import {preferences} from './save.js'
import {Harbour} from './routes.js'
import {Journey} from './journey.js'
import SoundWorker from './sound-worker.js?worker&inline'

const $=s=>document.querySelector(s)
const next=()=>new Promise(requestAnimationFrame)
let lost=false
function failure(error,performanceRetry=false){
  lost=true
  document.documentElement.dataset.mode='loading'
  $('#intro').hidden=$('#loading').hidden=false
  $('#hud').hidden=$('#overlay').hidden=$('#title-actions').hidden=true
  $('#load').textContent=error.message
  $('#percent').textContent=''
  $('#retry').hidden=false
  if(performanceRetry)$('#retry').textContent='Retry in Performance mode'
  $('#retry').onclick=()=>{
    if(!performanceRetry)return location.reload()
    const url=new URL(location.href)
    url.searchParams.set('quality','performance')
    location.assign(url)
  }
  if(document.pointerLockElement)document.exitPointerLock()
  console.error(error)
}
function progress(value){
  $('#percent').textContent=Math.floor(value*100)+'%'
  $('#loading i').style.transform=`scaleX(${value})`
}

function lab(j){
  const {view,world,sim}=j
  window.lab={
    view,world,sim,journey:j,
    get frame(){return [...j.frame]},get time(){return j.t},
    freeze(on){
      if(on&&!j.frozen){
        document.documentElement.dataset.mode='lab'
        $('#intro').hidden=$('#hud').hidden=$('#overlay').hidden=true
        view.temporal.stable=0
        view.camera.fov=61
        view.camera.updateProjectionMatrix()
        view.u.lightning.value=0
        if(j.showTitle){view.cast.clear();view.surge=0}
        j.frozen=true
      }else if(!on&&j.frozen){j.frozen=false;j.modeTo(j.mode)}
    },
    draw(){j.draw()},
    shot(x,y,z,yaw,pitch,time=0,progress=0){
      this.freeze(true)
      j.t=time
      view.reelStart=0
      view.crossingAt=0
      j.frame=sim.spawn([x,y,z,yaw,pitch],progress)
      j.draw()
    },
  }
}

// Preparation is optional. A blocked worker or an early start falls
// back to the same generators when each sound is first used.
function prepareSamples(){
  let worker,samples
  try{
    worker=new SoundWorker()
    worker.onmessage=e=>{samples=e.data}
    worker.onerror=e=>e.preventDefault()
  }catch{}
  return ()=>{
    worker?.terminate()
    return samples
  }
}

async function main(){
  const canvas=$('#view')
  const mobile=matchMedia('(pointer:coarse)').matches
  const url=new URL(location.href)
  const performanceStart=url.searchParams.get('quality')==='performance'
  if(performanceStart){
    url.searchParams.delete('quality')
    history.replaceState(history.state,'',url)
  }
  const settings=preferences(mobile,matchMedia('(prefers-reduced-motion:reduce)').matches,performanceStart)
  const reduced=settings.textures==='reduced'
  // Only the final full-screen print reaches the canvas. The scene,
  // mirrors and shadow cameras already own their depth attachments.
  const context=canvas.getContext('webgl2',{antialias:false,alpha:false,depth:false,powerPreference:'high-performance'})
  if(!context)throw Error('WebGL 2 is required. Enable hardware acceleration in your browser.')
  const renderer=new WebGLRenderer({canvas,context,depth:false})
  let journey
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault()
    journey?.checkpoint()
    journey?.audio.pause(true)
    failure(Error('The graphics device was interrupted. Reload to return to the quay.'),true)
  })
  progress(.03)
  await next()
  const samples=prepareSamples()
  const world=build()
  let surfaces=0,props=0,skins=0
  const update=()=>progress(.067+.417*surfaces+.264*props/(2*images)+.161*skins)
  const residents=fetch('/trails.bin').then(r=>r.arrayBuffer()).then(survey=>{
    world.harbour=new Harbour(survey)
    return loadGame(populateStreets(world))
  })
  const loading=Promise.all([residents,
    materials(renderer,world,reduced,n=>{surfaces=n;update()}),
    loadProps(renderer,reduced,()=>{props++;update()}),
    wardrobe(renderer,reduced,n=>{skins=n;update()})])
  // The light charts are already written into the vertices. Reindex
  // while the selected texture and geometry pages are in flight.
  world.charts.length=0
  compactDistricts(world.groups.values())
  const [sim,tex,pack,{dress,geometry}]=await loading
  const frame=sim.spawn()
  const view=new View(renderer,world,tex,frame,mobile,!mobile&&!reduced)
  // Full textures allow switching straight to Native without a reload.
  // Keep its fire programs ready even if the last session turned them off.
  const finishPrograms=warmStreet(view,dress,settings.fireShadows||!!view.preload)
  const propMaterials=populate(view,world,pack)
  view.cast=new Company(view,dress)
  progress(.93)
  await next()
  journey=new Journey(sim,world,view,settings,frame)
  journey.audio.samples=samples()
  finishPrograms(propMaterials)
  if(view.preload)warmEntrance(journey,geometry)
  else journey.draw()
  progress(1)
  await next()
  if(lost)return
  journey.toTitle()
  journey.draw()
  if(import.meta.env.DEV)lab(journey)
  document.documentElement.dataset.ready='1'
  function tick(now){
    if(lost)return
    journey.update(now)
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}
main().catch(failure)
