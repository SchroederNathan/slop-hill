// Compare both real-time integrators to a dense angular integral on the
// same live colour, depth and fog buffers, before temporal filtering.
import {strict as assert} from 'node:assert'
import {driver,launchRenderer} from './render-driver.mjs'

const width=+(process.env.W||1920),height=+(process.env.H||1080)
const browser=await launchRenderer()
const errors=[]
try{
  const page=await browser.newPage({viewport:{width,height}})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))})
  await page.goto(process.env.BASE||'http://127.0.0.1:5174/')
  await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready,null,{timeout:60000})
  await page.click('#enter')
  await page.evaluate(async ()=>{
    const {journey:j,view:v}=lab
    j.update=()=>{}
    await j.audio.ready
    j.input.clear()
    j.display.select('native')
    j.settings.targetFps='off'
    j.apply()
    j.resize()
    // Vary only the number of directions. Keep the actual 5/6 radial
    // samples per half-ray and the same visibility and grading functions.
    const base=v.final,fs=base.fragmentShader
    const dense=fs.replace('int slices=aoSlices;','int slices=32;')
      .replace('for(int i=0;i<4;i++){\n        if(i>=slices)break;','for(int i=0;i<32;i++){')
    if(!dense.includes('int slices=32;')||dense.includes('i>=slices'))throw Error('Horizon loop changed')
    window.reference=new base.constructor({uniforms:base.uniforms,vertexShader:base.vertexShader,
      fragmentShader:dense,depthTest:false,depthWrite:false})
  })
  const cases=[
    ['Square',0],['Clerk',6,3.45,0],['Toller',17,2.84,.126],['Creel',5,2.88,-.386],
    ['Street',0,[-1.82,0,31.8,-.059,-.117]],['Pines',0,[-109,4.51,90.4,.03,.07]],
    ['Fire',0,[-4.225,0,26.227,0,-.069]],['Diner',0,[11.93,.152,21.84,-.87,-.038]],
    ['Coast',0,[-134.25,2.59,-158,3,-.017]],['Jetty',0,[-2.78,.12,-101,.51,-.157]],
  ]
  const rows=[]
  for(const scene of cases){
    const result=await page.evaluate(({scene,width,height})=>{
      const [name,id,d,pitch]=scene
      const {journey:j,view:v,sim,world:w}=lab,{r,temporal:t}=v
      const h=w.haunts[id-1]
      const spawn=id?[h.here[0]+d*Math.sin(h.yaw),h.here[1],h.here[2]+d*Math.cos(h.yaw),h.yaw,pitch]:d
      j.t=6.2
      j.frame=sim.spawn(spawn,h?.requires)
      j.survival.reset(true)
      j.hud.reset()
      j.call=null
      if(id||name==='Street'||name==='Diner')j.input.pulse('torch')
      v.options.rain=.63
      t.stable=t.index=0
      const dest=t.input
      if(dest.width!==width||dest.height!==height)throw Error('Unexpected render size')
      const read=()=>{
        const image=new Uint8Array(width*height*4)
        r.readRenderTargetPixels(dest,0,0,width,height,image)
        return image
      }
      const results=[]
      for(const slices of [3,4]){
        v.u.aoSlices.value=slices
        for(let i=0;i<3;i++){j.t+=1/60;j.tick(1/60)}
        if(v.u.contactField.value!==t.prev.texture)throw Error('No full-size contact pass')
        const rendered=read()
        v.screen(v.final,dest)
        const independent=read()
        v.screen(window.reference,dest)
        const reference=read()
        function error(image){
          let absolute=0,squared=0,large=0
          for(let i=0;i<image.length;i+=4){
            let maximum=0
            for(let k=i;k<i+3;k++){
              const delta=Math.abs(image[k]-reference[k])
              absolute+=delta
              squared+=delta*delta
              maximum=Math.max(maximum,delta)
            }
            if(maximum>10)large++
            if(image[i+3]!==reference[i+3])throw Error('Changed temporal coverage')
          }
          const n=width*height*3
          return {mae:absolute/n,rms:Math.sqrt(squared/n),large}
        }
        results.push({slices,independent:error(independent),field:error(rendered)})
      }
      r.setRenderTarget(null)
      return {name,results,gl:r.getContext().getError()}
    },{scene,width,height})
    console.log(JSON.stringify(result))
    assert.equal(result.gl,0)
    for(const row of result.results){
      assert(row.independent.rms>0)
      assert(row.field.rms<row.independent.rms,scene[0]+' RMS error')
      rows.push(row)
    }
  }
  for(const slices of [3,4]){
    const all=rows.filter(row=>row.slices===slices)
    const mean=key=>Object.fromEntries(['mae','rms','large'].map(m=>[m,all.reduce((s,row)=>s+row[key][m],0)/all.length]))
    const independent=mean('independent'),field=mean('field')
    assert(field.mae<independent.mae&&field.large<independent.large)
    console.log(JSON.stringify({driver,width,height,slices,independent,field}))
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
