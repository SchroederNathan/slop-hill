// Guide the player with keyboard, mouse and wheel events. The read-only view
// tells the test how far to steer, including if a prop obstructs the route.
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {routes} from './routes.mjs'
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
const errors=[]
mkdirSync('.work/shots',{recursive:true})
try{
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  const shot=name=>page.screenshot({path:'.work/shots/live'+name+'.png'})
  await page.goto(process.env.BASE||'http://127.0.0.1:5173/')
  await page.click('#enter')
  await page.waitForFunction(()=>document.pointerLockElement&&!document.hidden)
  const read=()=>page.evaluate(()=>window.lab.frame)
  const near=(index,value)=>page.waitForFunction(([i,v])=>window.lab.frame[i]===v,[index,value],{timeout:7000})
  async function travel(waypoints){
    if(!waypoints.length)return
    const result=await page.evaluate(async list=>{
      const keys=new Set()
      const set=(code,down)=>{
        if(keys.has(code)===down)return
        if(down)keys.add(code)
        else keys.delete(code)
        window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,cancelable:true}))
      }
      const turn=(horizontal,vertical)=>document.dispatchEvent(new MouseEvent('mousemove',{
        movementX:Math.round(-horizontal/.00226),movementY:Math.round(-vertical/.00226)
      }))
      const next=()=>new Promise(requestAnimationFrame)
      let previous=0
      while(list.length){
        const [x,y,z]=list[0]
        await next()
        const f=window.lab.frame
        if(!previous)previous=f[17]
        const dx=x-f[0],dz=z-f[2],d=Math.hypot(dx,dz)
        if(d<.224&&Math.abs(y-f[16])<.26){
          previous=0
          list.shift()
          continue
        }
        if(f[17]-previous>14||!document.pointerLockElement){
          return {stuck:[f[0],f[16],f[2]],heading:f[3],goal:list[0],locked:!!document.pointerLockElement}
        }
        const a=Math.atan2(-dx,-dz)-f[3]
        turn(Math.atan2(Math.sin(a),Math.cos(a)),.014-f[4])
        set('KeyW',true)
        set('ShiftLeft',d>1.35)
      }
      set('KeyW',false)
      set('ShiftLeft',false)
      return {ok:true}
    },waypoints)
    if(!result.ok){await shot('Blocked');throw Error(JSON.stringify(result))}
    await page.waitForTimeout(212)
  }
  async function use(id){
    const target=await page.evaluate(async id=>{
      const [,x,y,z,,frequency]=window.lab.world.signals.find(s=>s[0]===id)
      const f=window.lab.frame
      const dx=x-f[0],dy=y-f[1],dz=z-f[2]
      const yaw=Math.atan2(-dx,-dz),pitch=Math.atan2(dy,Math.hypot(dx,dz))
      document.dispatchEvent(new MouseEvent('mousemove',{
        movementX:Math.round((f[3]-yaw)/.00226),movementY:Math.round((f[4]-pitch)/.00226)
      }))
      return frequency
    },id)
    await near(13,id)
    await page.waitForTimeout(255)
    await shot('Receiver'+id)
    await page.keyboard.press('e')
    if(target){
      await near(121,id+1)
      await page.waitForSelector('#radio')
      await shot('Dial'+id)
      let f=await read()
      const delta=target-f[122],direction=delta<0?'a':'d'
      await page.keyboard.down(direction)
      await page.waitForTimeout(524)
      await page.keyboard.up(direction)
      f=await read()
      assert(Math.abs(target-f[122])<Math.abs(delta))
      // Each wheel notch advances the same dial as a key tap.
      await page.evaluate(delta=>{
        for(let i=0;i<Math.abs(delta);i++)
          window.dispatchEvent(new WheelEvent('wheel',{deltaY:-Math.sign(delta)}))
      },target-f[122])
      await page.waitForTimeout(478)
      await shot('Tuned'+id)
    }else if(id===4){
      await near(14,68)
      await near(125,0)
      await page.keyboard.press('e')
    }
    await near(14,id)
    const f=await read()
    assert(f[12]&(1<<id))
    console.log('Received',id,'at',f[17].toFixed(1),'s, progress',f[12])
    if(target){
      await page.waitForSelector('#captions')
      await shot('Speech'+id)
    }
  }
  const list=[]
  for(const point of routes.rescue.slice(1)){
    if(Array.isArray(point)){list.push(point);continue}
    await travel(list.splice(0))
    await use(point)
  }
  await page.waitForSelector('#ending',{timeout:26000})
  await shot('Saved')
  await page.click('#ending [data-resume]')
  await page.waitForFunction(()=>document.documentElement.dataset.mode==='play')
  assert.equal((await read())[12]&31,31)
  assert.deepEqual(errors,[])
  console.log('Rescue and free roam passed in Chromium')
}finally{await browser.close()}
