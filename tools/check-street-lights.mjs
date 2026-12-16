// Check the driver-reported std140 offsets against the live light values.
// Read after the mirror and main scene, including skinned figures, weather
// changes, moving shadows, three fires and a switch of shadow resolution.
import assert from 'node:assert/strict'
import {launchRenderer,driver} from './render-driver.mjs'

const browser=await launchRenderer()
try{
  const page=await browser.newPage({viewport:{width:1088,height:612}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,360))})
  if(process.env.BUNDLE)await page.route('**/app/main.js*',route=>route.fulfill({path:process.env.BUNDLE,contentType:'text/javascript'}))
  await page.goto('http://127.0.0.1:5174/')
  await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready,null,{timeout:90000})
  const result=await page.evaluate(()=>{
    lab.freeze(true)
    const {view:v}=lab,{r,u}=v,gl=r.getContext()
    const programs=new Set(),fields=new Set()
    let checks=0,mirror=0,main=0
    const draw=r.render.bind(r)
    r.render=(scene,camera)=>{
      draw(scene,camera)
      if(scene!==v.scene||scene.overrideMaterial||camera!==v.camera&&camera!==v.reflected)return
      const used=new Set()
      scene.traverseVisible(mesh=>{
        const m=mesh.material
        if(!v.fireReceivers.pairs.has(m))return
        const p=r.properties.get(m).currentProgram?.program
        if(p)used.add(p)
      })
      if(!used.size)return
      if(camera===v.camera)main++
      else mirror++
      for(const p of used){
        programs.add(p)
        const block=gl.getUniformBlockIndex(p,'StreetLights')
        if(block===gl.INVALID_INDEX)throw Error('Missing shared lighting')
        const get=param=>gl.getActiveUniformBlockParameter(p,block,param)
        const indices=get(gl.UNIFORM_BLOCK_ACTIVE_UNIFORM_INDICES)
        const offsets=gl.getActiveUniforms(p,indices,gl.UNIFORM_OFFSET)
        const strides=gl.getActiveUniforms(p,indices,gl.UNIFORM_ARRAY_STRIDE)
        const gpu=gl.getIndexedParameter(gl.UNIFORM_BUFFER_BINDING,get(gl.UNIFORM_BLOCK_BINDING))
        const values=new Float32Array(get(gl.UNIFORM_BLOCK_DATA_SIZE)/4)
        gl.bindBuffer(gl.UNIFORM_BUFFER,gpu)
        gl.getBufferSubData(gl.UNIFORM_BUFFER,0,values)
        gl.bindBuffer(gl.UNIFORM_BUFFER,null)
        for(let i=0;i<indices.length;i++){
          const field=gl.getActiveUniform(p,indices[i])
          const name=field.name.split('.').at(-1).split('[')[0]
          fields.add(name)
          const value=u[name].value,list=Array.isArray(value)?value:[value]
          if(field.size!==list.length)throw Error('Wrong array size for '+name)
          for(let k=0;k<list.length;k++){
            const offset=(offsets[i]+k*strides[i])/4
            const cpu=list[k].toArray()
            for(let d=0;d<cpu.length;d++){
              if(values[offset+d]!==Math.fround(cpu[d]))throw Error('Stale '+name+'['+k+'] in '+(camera===v.camera?'main':'mirror'))
              checks++
            }
          }
        }
      }
    }
    for(const [x,z,t,quality] of [[-2.19,27.52,6.2,'native'],[10.07,9.11,21,'eco'],[-1.82,31.8,28,'native']]){
      v.resize(innerWidth,innerHeight,quality,1)
      lab.shot(x,0,z,.39,-.194,t)
      const frame=lab.frame
      frame[11]=1
      v.cast.step([{kind:'Toller',id:1,time:t,x:x-.7,y:0,z:z-3,yaw:.8}],1/60)
      v.render(frame,t+.025)
    }
    return {programs:programs.size,fields:fields.size,expected:v.fireReceivers.lights.uniforms.length,checks,main,mirror,gl:gl.getError()}
  })
  console.log(driver,result)
  assert.deepEqual(errors,[])
  assert.equal(result.gl,0)
  assert.equal(result.fields,result.expected)
  assert(result.main>0&&result.mirror>0&&result.programs>3&&result.checks>1000)
}finally{await browser.close()}
