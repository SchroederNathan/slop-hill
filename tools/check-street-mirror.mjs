// A dry street reflection may be hidden by a shop floor, but looking out
// through a door must bring it back on the very first visible frame.
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three'
import {random} from '../world/build.js'
import {roomAt,seesStreet} from '../app/space.js'
import {driver,launchRenderer} from './render-driver.mjs'

const r=random(42388),camera=new PerspectiveCamera()
const front=new Vector3(),ray=new Vector3()
let skipped=0
for(let i=0;i<8000;i++){
  camera.near=.05
  camera.fov=r(26,108)
  camera.aspect=r(.4,4.3)
  camera.rotation.set(r(-1.31,1.31),r(-3.14,3.14),r(-.92,.92),'YXZ')
  camera.updateProjectionMatrix()
  const p=camera.projectionMatrix.elements
  p[8]=r(-.45,.45)
  p[9]=r(-.45,.45)
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  camera.position.set(17,r(.2,6),-11)
  camera.updateMatrixWorld()
  const yaw=r(-3.14,3.14)
  const room={name:'shop',frontOnly:!!(i%2),yaw,p:[17,2.23,-11],half:[8,2.26,6]}
  const {interior}=roomAt([room],camera.position)
  if(seesStreet(camera,interior))continue
  skipped++
  front.set(Math.sin(yaw),0,Math.cos(yaw))
  for(const x of [-1,1])for(const y of [-1,1]){
    ray.set(x,y,0).unproject(camera).sub(camera.position)
    assert(ray.y>0||interior&&ray.dot(front)<0,'Visible ground was rejected')
  }
}
assert(skipped>900)
console.log('Checked all corner rays on',skipped,'culled views')

const browser=await launchRenderer()
try{
  const page=await browser.newPage({viewport:{width:1120,height:700}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))})
  await page.goto('http://127.0.0.1:5174/')
  await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready,null,{timeout:85000})
  const results=await page.evaluate(async large=>{
    lab.freeze(true)
    const {view:v,world}=lab,{r,u}=v
    const gl=r.getContext()
    const names=world.rooms.filter(m=>m.frontOnly).map(m=>m.name).sort()
    const draw=r.render.bind(r),prepare=v.prepare.bind(v),reflection=v.reflection.bind(v)
    let mirrored=false,skips=0,verified=0,pixels=0,changed=0,expected=false
    const read=()=>{
      const data=new (v.fp?Uint16Array:Uint8Array)(v.width*v.height*4)
      r.readRenderTargetPixels(v.image,0,0,v.width,v.height,data)
      return data
    }
    v.reflection=dir=>{mirrored=true;return reflection(dir)}
    v.prepare=(camera,pass)=>{
      if(pass==='colour'&&expected&&!mirrored){
        if(v.mirrorTime!==-Infinity||u.waterImage.value!==v.dummy)throw Error('Cached a skipped mirror')
        skips++
        // Supply the original full reflection for a second rendering
        // of this exact pose, before any motion or fog can advance.
        reflection(camera.getWorldDirection(camera.position.clone()))
      }
      return prepare(camera,pass)
    }
    r.render=(scene,camera)=>{
      if(!expected||mirrored||camera!==v.camera||r.getRenderTarget()!==v.image)return draw(scene,camera)
      draw(scene,camera)
      const reference=read()
      u.waterImage.value=v.dummy
      v.updateGlass(u.time.value,u.rain.value)
      r.setRenderTarget(v.image)
      draw(scene,camera)
      const image=read()
      for(let i=0;i<image.length;i+=4){
        if(image[i]!==reference[i]||image[i+1]!==reference[i+1]||
          image[i+2]!==reference[i+2]||image[i+3]!==reference[i+3])changed++
      }
      pixels+=image.length/4
      verified++
    }
    let views=0
    const visit=(hidden,x,y,z,yaw,pitch)=>{
      mirrored=false
      expected=hidden
      lab.shot(x,y,z,yaw,pitch,12.2+views++*.633)
      if(hidden===mirrored)throw Error('Wrong reflection decision at '+[x,y,z,yaw,pitch])
      if(!hidden&&u.waterImage.value===v.dummy)throw Error('Missing mirror')
    }
    for(const room of world.rooms.filter(s=>s.frontOnly||s.name==='pharmacy')){
      const {p:[x,,z],yaw}=room
      v.resize(1120,700,'native',1)
      v.options.rain=.84
      visit(!!room.frontOnly,x,.152,z,yaw,-.23)
      visit(false,x,.152,z,yaw+Math.PI,-.19)
      v.resize(590,841,'high',1)
      v.options.rain=0
      visit(!!room.frontOnly,x,.152,z,yaw+.43,-.11)
      visit(false,x,.152,z,yaw+1.53,-.24)
    }
    for(const [w,h] of large?[[3024,1964],[3840,2160]]:[[1341,767]]){
      v.resize(w,h,'native',1)
      v.options.rain=.91
      visit(true,14.05,.152,15.86,-1.55,-.12)
      visit(false,13.18,.152,15.65,1.36,-.125)
      visit(true,-5.43,0,30.15,-.65,1.17)
      visit(false,-5.43,0,30.15,-.65,-.14)
      visit(false,-134.25,2.59,-158,3,1.17)
    }
    return {names,skips,pixels,changed,verified,views,error:gl.getError()}
  },!!process.env.LARGE)
  console.log(driver,JSON.stringify(results))
  assert.deepEqual(results.names,['bakery','cinema','diner','hospital','radio'])
  assert(results.skips>=12&&results.skips===results.verified)
  assert.equal(results.changed,0)
  assert.equal(results.error,0)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
