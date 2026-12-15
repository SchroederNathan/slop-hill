import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  const page=await browser.newPage({viewport:{width:+process.env.W||1600,height:+process.env.H||900}})
  page.on('console',m=>{if(m.type()==='error')console.error(m.text())})
  await page.goto('http://127.0.0.1:5174/')
  await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready)
  if(process.env.EVAL)await page.evaluate(process.env.EVAL)
  const result=await page.evaluate(async params=>{
    const {lab}=window
    lab.freeze(true)
    const view=lab.view,r=view.r,gl=r.getContext(),timer=gl.getExtension('EXT_disjoint_timer_query_webgl2')
    view.resize(innerWidth,innerHeight,'native')
    const s=params.length===5?params:[-1.82,0,31.8,-.059,.116]
    lab.shot(...s,3.284)
    const readings=[],meshes={},out={}
    for(const m of view.scene.children){
      if(!m.isMesh)continue
      const prev=m.onBeforeRender
      m.onBeforeRender=function(renderer,scene,camera,g,material,group){
        const mode=camera===view.camera?'main':camera===view.reflected?'mirror':'shadow'
        const tag=m.userData.label||([view.solids].includes(m.material)?(m.isInstancedMesh?'scatter':'structure'):m.isInstancedMesh?'prop':m.material.defines?.FOREST?'forest':'other')
        const key=mode+'/'+tag
        const item=meshes[key]??=[0,0]
        item[0]++
        item[1]+=(g.index?Math.min(g.drawRange.count,g.index.count)/3:g.attributes.position.count/3)*(m.isInstancedMesh?m.count:1)
        prev.call(this,renderer,scene,camera,g,material,group)
      }
    }
    const render=r.render
    let index=0
    r.render=function(scene,camera){
      if(index<0||!timer)return render.call(this,scene,camera)
      const q=gl.createQuery()
      gl.beginQuery(timer.TIME_ELAPSED_EXT,q)
      render.call(this,scene,camera)
      gl.endQuery(timer.TIME_ELAPSED_EXT)
      readings.push([q,index++])
    }
    for(let i=-6;i<25;i++){
      await new Promise(requestAnimationFrame)
      index=i<0?-1:0
      lab.draw()
    }
    for(let j=0;j<45&&readings.length;j++){
      await new Promise(requestAnimationFrame)
      while(readings.length){
        const [q,id]=readings[0]
        if(!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))break
        const t=gl.getQueryParameter(q,gl.QUERY_RESULT)*1e-6
        if(!gl.getParameter(timer.GPU_DISJOINT_EXT))(out[id]??=[]).push(t)
        gl.deleteQuery(q);readings.shift()
      }
    }
    for(const a of Object.values(meshes))for(let j of [0,1])a[j]=Math.round(a[j]/31)
    const avg=a=>a.reduce((s,i)=>s+i,0)/a.length
    return {timer:!!timer,meshes,passes:Object.values(out).map(a=>Number(avg(a).toFixed(3))),
      heap:(performance.memory.usedJSHeapSize*1e-6).toFixed(1)}
  },process.argv.slice(2).map(Number))
  console.log(result)
}finally{await browser.close()}
