// Remove just the depth-only faces and replay the same draw list. Catch
// clipping errors before fog, exposure, motion history or tone mapping.
import assert from 'node:assert/strict'
import {driver,launchRenderer} from './render-driver.mjs'
import {LessEqualDepth,EqualDepth} from 'three'
import catalogue from '../world/catalogue.js'

const browser=await launchRenderer()
try{
  for(const portrait of [false,true]){
    const viewport=portrait?{width:435,height:845}:{width:1366,height:768}
    const page=await browser.newPage({viewport,isMobile:portrait&&driver!=='firefox',hasTouch:portrait})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1024))})
    await page.addInitScript(()=>{
      window.freed=0
      const proto=WebGL2RenderingContext.prototype,upload=proto.bufferData
      proto.bufferData=function(target,data,usage,...rest){
        const size=data.byteLength
        if(size>=8192&&usage===this.STATIC_DRAW){
          queueMicrotask(()=>{if(!data.byteLength)window.freed+=size})
        }
        upload.call(this,target,data,usage,...rest)
      }
    })
    await page.goto(process.env.BASE||'http://127.0.0.1:5174/')
    await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready,null,{timeout:60000})
    const stats=await page.evaluate(({portrait,LessEqualDepth,EqualDepth})=>{
      lab.freeze(true)
      const {view:v}=lab,{r}=v
      const gl=r.getContext()
      if(r.getRenderTarget()!==null||gl.getContextAttributes().depth||gl.getParameter(gl.DEPTH_BITS)!==0)
        throw Error('Unexpected depth buffer on the display canvas')
      for(const target of [v.image,v.nearSun,v.farSun,v.spot,v.motionAtlas]){
        r.setRenderTarget(target)
        if(gl.getParameter(gl.DEPTH_BITS)<24)throw Error('Missing offscreen depth precision')
        if(target!==v.image&&gl.getParameter(gl.RED_BITS)!==0)throw Error('Redundant shadow colour buffer')
      }
      if(v.mirror.depthBuffer||v.fog.image!==v.mirror)throw Error('Redundant reflection buffer')
      r.setRenderTarget(null)
      // A shared program source is fine. Sharing a material across these
      // layouts forces Three to rediscover the bindings after every swap.
      const layouts=new Map()
      v.scene.traverse(mesh=>{
        const pair=v.fireReceivers.pairs.get(mesh.material)
        if(!pair)return
        const layout=mesh.instanceColor?'vehicle':mesh.isInstancedMesh?'instance':mesh.isSkinnedMesh?'rig':'plain'
        if(layouts.has(pair)&&layouts.get(pair)!==layout)throw Error('Shared material across layouts')
        layouts.set(pair,layout)
      })
      for(const layout of ['plain','instance','vehicle']){
        if(![...layouts.values()].includes(layout))throw Error('Missing layout '+layout)
      }
      // Check the cold title before exploring. Full desktop geometry
      // should already be resident. Reduced textures leave heavy LODs
      // demand-loaded, even when switching presets in this test.
      const eager=!v.mobile&&lab.journey.display.loadedTextures==='full'
      for(const name of ['Clerk','Creel','Toller','Kit']){
        const {levels}=v.cast.dress(v,name)
        for(const g of levels){
          const pending=g.index.array
          if(eager&&pending||!eager&&g===levels[0]&&!pending)throw Error('Unexpected upload for '+name)
          if(!g.index.count||!g.drawRange.count)throw Error('Missing draw range for '+name)
          if(!pending&&Object.values(g.attributes).some(a=>a.array!==null))throw Error('Retained '+name+' attributes')
        }
      }
      if(eager)for(const {mesh,cover} of v.buildings){
        const g=mesh.geometry
        if(g.index.array||cover?.mask.geometry.index.array)
          throw Error('District buffers still pending')
      }
      if(eager){
        if(ArrayBuffer.prototype.transfer&&window.freed<200*1048576)throw Error('Large static uploads waiting for GC')
        if(v.rain.geometry.attributes.drop.array)throw Error('Rain still pending')
        let cars=0
        v.scene.traverse(m=>{
          const g=m.geometry
          if(!g?.attributes.cell)return
          if(!g.attributes.cell.array?.length||!m.instanceMatrix.array?.length||!m.instanceColor.array?.length)
            throw Error('Released live car data')
          if(g.index.array||g.attributes.position.array)throw Error('Vehicle still pending')
          cars++
        })
        if(!cars)throw Error('Missing vehicles')
      }
      const result={main:0,mirror:0,masks:0,fine:0,cutouts:0,pixels:0,changed:0,peak:0}
      const render=r.render.bind(r)
      r.render=(scene,camera)=>{
        const target=r.getRenderTarget()
        render(scene,camera)
        if(scene!==v.scene||target!==v.image)return
        const reflected=camera===v.reflected
        const {width:w,height:h}=reflected?v.mirror:target
        const rect=target.viewport
        if(rect.x||rect.y||rect.z!==w||rect.w!==h||!rect.equals(target.scissor)||
           target.scissorTest!==reflected||!!v.u.mirrorPass.value!==reflected)
          throw Error('Unexpected camera viewport or clipping')
        const masks=[]
        for(const {mesh,cover} of v.buildings){
          if(!mesh.visible||!cover?.mask.visible)continue
          const {count}=cover.mask.district||cover.mask.geometry.drawRange
          if(count===0)throw Error('Empty depth draw')
          if(reflected&&count!==cover.above)throw Error('Unclipped mirror depth')
          if(count>cover.broad){
            if(!eager||!cover.levels?.includes(count))throw Error('Unexpected fine depth range')
            result.fine++
          }
          masks.push(cover.mask)
        }
        for(const {mesh,mask} of v.cutoutCovers){
          if(!mesh.visible||!mask.visible)continue
          if(reflected||mesh.geometry!==mask.geometry||mesh.count!==mask.count||
             mesh.instanceMatrix!==mask.instanceMatrix)throw Error('Cutout instances diverged')
          masks.push(mask)
          result.cutouts++
        }
        if(!masks.length)return
        const read=()=>{
          const data=new Uint16Array(w*h*4)
          r.readRenderTargetPixels(target,0,0,w,h,data)
          return new Float16Array(data.buffer)
        }
        const {full,cached}=v.coveredProps
        const func=!reflected&&w*h>=900000?EqualDepth:LessEqualDepth
        if(full.depthFunc!==func||cached.depthFunc!==func)throw Error('Wrong prop depth comparison')
        const fast=read()
        full.depthFunc=cached.depthFunc=LessEqualDepth
        for(const mask of masks)mask.visible=false
        render(scene,camera)
        const reference=read()
        full.depthFunc=cached.depthFunc=func
        for(const mask of masks)mask.visible=true
        result[reflected?'mirror':'main']++
        result.masks+=masks.length
        result.pixels+=w*h
        for(let j=0;j<fast.length;j+=4){
          const error=Math.max(Math.abs(fast[j]-reference[j]),Math.abs(fast[j+1]-reference[j+1]),
            Math.abs(fast[j+2]-reference[j+2]),Math.abs(fast[j+3]-reference[j+3]))
          if(!Number.isFinite(error))throw Error('Non-finite colour '+JSON.stringify({
            camera:camera.position.toArray(),size:[w,h],pixel:[(j/4)%w,Math.floor(j/(4*w))],
            masked:String(fast.slice(j,j+4)),unmasked:String(reference.slice(j,j+4)),
          }))
          if(error>.001)result.changed++
          result.peak=Math.max(result.peak,error)
        }
      }
      const poses=[
        [11.93,.152,21.84,-.87,-.038],[-1.82,0,31.8,-.059,-.3],
        [-4.225,0,26.227,0,-.069],[-109,4.51,90.4,.03,.07],
        [-134.25,2.59,-158,3,-.017],[-2.78,.12,-101,.51,-.157],
        [4.18,0,85.9,.0,.21],[11.21,0,-75.347,-.088,-.69],
      ]
      for(const quality of portrait?['eco','high']:['balanced','native']){
        v.resize(innerWidth,innerHeight,quality,1)
        v.options.rain=.71
        for(const [i,pose] of poses.entries()){
          v.camera.fov=i===3?39:portrait?75:61
          v.camera.updateProjectionMatrix()
          lab.shot(...pose,5.17+i*.123)
        }
      }
      // Move across the forest canopy with fractional camera jitter,
      // changing wind, focal length and the position of fine cutout edges.
      for(let i=0;i<12;i++){
        v.camera.fov=36+4*i
        v.camera.updateProjectionMatrix()
        v.options.rain=i/12
        lab.shot(-109.6+.03*i,4.49,90.98-.101*i,.041+.13*i,.058-.012*i,5.132+i/60)
      }
      // The floatplane windscreen can be less than a pixel wide here.
      // Check both sides of the coastal and flood reflection planes.
      if(!portrait){
        v.resize(2560,1440,'native',1)
        for(const i of [0,1,3,4])lab.shot(...poses[i],5.19+i*.47)
        lab.shot(14.05,.152,15.86,-1.55,-.12,206)
        v.highWater=true
        lab.shot(...poses[1],5.19)
        lab.shot(-1.8,4.6,30,.063,-.34,7.19)
        v.highWater=false
      }
      // Walked districts must release static CPU arrays, even when the
      // first draw was a shadow or depth mask. Unseen meshes remain usable.
      let buildings=0,props=0,pending=0
      function uploaded(g){
        if(g.index.array){
          if(!g.index.array.length)throw Error('Detached index awaiting first draw')
          pending++
          return false
        }
        if(!g.index.count||!Number.isFinite(g.boundingSphere?.radius))throw Error('Missing bounds or faces')
        for(const a of Object.values(g.attributes)){
          if(!a.count||a.array!==null)throw Error('Static vertex array retained after upload')
        }
        return true
      }
      for(const {mesh,cover} of v.buildings){
        if(uploaded(mesh.geometry))buildings++
        if(cover)uploaded(cover.mask.geometry)
      }
      const pendingDistricts=pending,retainedProps=[]
      for(const {mesh} of v.cutout){
        if(!mesh.isInstancedMesh)continue
        if(!mesh.instanceMatrix.array?.length)throw Error('Released live instance transforms')
        if(uploaded(mesh.geometry))props++
        else if(eager)retainedProps.push(mesh.geometry.index.count)
      }
      return {...result,buildings,props,pendingDistricts,retainedProps,eager,freedMiB:Math.round(window.freed/1048576),gl:r.getContext().getError()}
    },{portrait,LessEqualDepth,EqualDepth})
    console.log(driver,portrait?'portrait':'landscape',stats)
    assert.deepEqual(errors,[])
    assert.equal(stats.gl,0)
    assert(stats.buildings>100&&stats.props>50)
    assert(stats.eager?stats.pendingDistricts===0:stats.pendingDistricts>0)
    // The animated projector needs its CPU vertices at all three levels.
    if(stats.eager)assert.deepEqual(stats.retainedProps,catalogue.filmstrip_projector_8mm.lods.map(l=>l.count))
    assert(stats.main>=12&&stats.mirror>=6&&stats.masks>100)
    assert(stats.eager?stats.fine>0:stats.fine===0)
    assert(portrait?stats.cutouts===0:stats.cutouts>100)
    assert(stats.changed<stats.pixels*.000001)
    await page.close()
  }
}finally{await browser.close()}
