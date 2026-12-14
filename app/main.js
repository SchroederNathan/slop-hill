import * as T from 'three'
import {loadProps,populate} from './salvage.js'
import {build} from '../world/index.js'
import {View} from './view.js'
import {materials} from './assets.js'
import {loadGame} from './simulation.js'

async function main(){
  const canvas=document.querySelector('#view')
  const loading=document.querySelector('#load')
  const mobile=matchMedia('(pointer:coarse)').matches
  const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'})
  const world=build()
  const [sim,tex,pack]=await Promise.all([loadGame(world),
    materials(mobile,n=>loading.innerText='Morrow Quay     '+Math.round(n*100)+'%'),
    loadProps(mobile,()=>{})])
  let frame=sim.spawn()
  const view=new View(renderer,world,tex,frame,mobile)
  populate(view,world,pack)
  const camera=view.camera
  const resize=()=>view.resize(innerWidth,innerHeight,mobile?'eco':'high')
  resize()
  addEventListener('resize',resize)
  let mouseX=0,mouseY=0,buttons=0,active=false,lock=false
  const keys=new Set()
  addEventListener('keydown',e=>{
    keys.add(e.code)
    if(e.repeat)return
    if(e.code==='KeyG')view.options.bounce=!view.options.bounce
    if(e.code==='KeyF')buttons|=8
    if(e.code==='KeyE')buttons|=4
    if(e.code==='Space')buttons|=2
  })
  addEventListener('keyup',e=>keys.delete(e.code))
  addEventListener('blur',()=>keys.clear())
  canvas.addEventListener('click',()=>{active=true;canvas.requestPointerLock?.()})
  document.addEventListener('pointerlockchange',()=>{lock=!!document.pointerLockElement;active=lock;keys.clear()})
  document.addEventListener('mousemove',e=>{if(lock||e.buttons){mouseX-=e.movementX*.0023;mouseY-=e.movementY*.0023}})
  let t=0,previous=performance.now(),accum=0
  function draw(){
    camera.position.fromArray(frame)
    camera.rotation.set(frame[4],frame[3],0,'YXZ')
    view.render(frame,t)
  }
  let frozen=false
  if(import.meta.env.DEV){
    window.lab={view,sim,world,get frame(){return [...frame]},get time(){return t},freeze(a){frozen=a},draw,
      shot(x,y,z,yaw,pitch,time=0){
        frozen=true;t=time
        frame=sim.spawn([x,y,z,yaw,pitch])
        draw()
      }}
  }
  function update(now){
    const dt=Math.min(.08,(now-previous)/1000)
    previous=now
    if(!frozen){
      t+=dt
      const down=k=>+keys.has(k)
      if(active||keys.size||buttons){
        accum+=dt
        while(accum>=1/60){
          sim.drive(down('KeyD')-down('KeyA'),down('KeyW')-down('KeyS'),
            mouseX+(down('ArrowLeft')-down('ArrowRight'))*.03,mouseY+(down('ArrowUp')-down('ArrowDown'))*.026,
            buttons|down('ShiftLeft')|down('KeyC')*16)
          mouseX=mouseY=buttons=0
          accum-=1/60
        }
        frame=sim.frame()
      }
      draw()
    }
    requestAnimationFrame(update)
  }
  draw()
  loading.hidden=true
  document.documentElement.dataset.ready='1'
  requestAnimationFrame(update)
}
main().catch(e=>{document.querySelector('#load').innerText=e.message;console.error(e)})
