// Compare every rain, canopy and sun depth texel with a fully populated draw
// at the same detail, time and camera. Read both as unsigned depth.
import {driver,launchRenderer} from './render-driver.mjs'
import assert from 'node:assert/strict'
const browser=await launchRenderer()
try{
  const page=await browser.newPage({viewport:{width:1088,height:612}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1024))})
  await page.goto('http://127.0.0.1:5174/')
  await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready,null,{timeout:60000})
  const response=await page.evaluate(async()=>{
    lab.freeze(true)
    const {view:v}=lab,{r}=v
    const T=await import('/node_modules/three/build/three.module.js')
    const make=()=>{
      const t=new T.WebGLRenderTarget(1,1,{format:T.RedFormat})
      t.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType)
      return t
    }
    const a=make(),b=make(),delta=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
    const check=new T.ShaderMaterial({depthWrite:false,depthTest:false,
      vertexShader:'void main(){gl_Position=vec4(position,1.);}',
      fragmentShader:`
        uniform sampler2D fast;
        uniform sampler2D full;
        void main(){
          ivec2 p=ivec2(gl_FragCoord.xy);
          float x=texelFetch(fast,p,0).r,y=texelFetch(full,p,0).r;
          gl_FragColor=vec4(float(x!=y),float(x<1.),float(y<1.),1.);
        }`,
      uniforms:{fast:{value:a.depthTexture},full:{value:b.depthTexture}}})
    const draw=v.renderDepth.bind(v)
    const arrange=v.arrange,cars=v.arrangeCars
    const counts={}
    let data=new Uint8Array(),pose
    v.renderDepth=(cam,target)=>{
      if(!cam.isOrthographicCamera)return draw(cam,target)
      const name=target===v.nearSun?'near':target===v.farSun?'far':'rain'
      const {width:w,height:h}=target
      for(const t of [a,b,delta])t.setSize(w,h)
      if(data.length<w*h*4)data=new Uint8Array(w*h*4)
      const stats=counts[name]??={maps:0,texels:0,occupied:0,saved:0,original:0,fast:0,changed:0}
      stats.maps++
      const before=r.info.render.triangles
      draw(cam,a)
      const middle=r.info.render.triangles
      // Repeat the identical draw with no light-space rejection.
      v.arrange=(...args)=>arrange(...args.slice(0,6))
      v.arrangeCars=(...args)=>cars(...args.slice(0,5))
      draw(cam,b)
      const end=r.info.render.triangles
      v.arrange=arrange;v.arrangeCars=cars
      stats.fast+=middle-before
      stats.original+=end-middle
      stats.saved+=end-middle-(middle-before)
      v.screen(check,delta)
      r.readRenderTargetPixels(delta,0,0,w,h,data)
      let changes=0
      for(let i=0;i<w*h*4;i+=4){changes+=+(data[i]>0);stats.occupied+=+(data[i+1]>0)}
      stats.changed+=changes
      stats.texels+=w*h
      if(changes)(stats.cases??=[]).push([pose,changes])
      draw(cam,target)
    }
    const leaves=v.shadowLeaves
    const planes=Object.getPrototypeOf(v.buildingFrustum)
    const intersects=planes.intersectsBox
    const canopy=counts.canopy={maps:0,texels:0,occupied:0,saved:0,original:0,fast:0,changed:0}
    v.shadowLeaves=(time,atlas,width)=>{
      const size=Math.round(width*v.u.canopyScale.value)
      for(const target of [a,b]){target.setSize(2*width,width);target.scissorTest=true}
      delta.setSize(2*width,width)
      if(data.length<8*width*width)data=new Uint8Array(8*width*width)
      // A different atlas size invalidates the list of trees. Rebuild
      // the same cascade twice, with and without tight crown bounds.
      function measure(target){
        leaves(time,target,width-2)
        const before=r.info.render.triangles
        leaves(time,target,width)
        return r.info.render.triangles-before
      }
      const fast=measure(a)
      planes.intersectsBox=()=>true
      let original
      try{original=measure(b)}finally{planes.intersectsBox=intersects}
      canopy.fast+=fast;canopy.original+=original;canopy.saved+=original-fast
      canopy.maps++;canopy.texels+=size*size
      v.screen(check,delta)
      r.readRenderTargetPixels(delta,width,0,size,size,data)
      for(let i=0;i<4*size*size;i+=4){
        canopy.changed+=+(data[i]>0)
        canopy.occupied+=+(data[i+1]>0)
      }
      for(const target of [a,b]){
        target.scissorTest=false
        target.viewport.set(0,0,target.width,target.height)
      }
      leaves(time,atlas,width-2)
      leaves(time,atlas,width)
    }
    const points=[[4.18,0,85.9],[-1.82,0,31.8],[-109,4.51,90.4],[119,0,114],[-132,3,-141],[2,0,-73.82],[-66,0,31],[-37,17,-49]]
    v.options.rain=.94
    for(const tier of ['native','balanced']){
      v.resize(innerWidth,innerHeight,tier,1)
      for(const [i,xyz] of points.entries()){
        pose=[tier,...xyz]
        lab.shot(...xyz,-.134,.007,7.51+i*.831)
      }
    }
    return {counts,error:r.getContext().getError()}
  })
  console.log(driver,JSON.stringify(response))
  assert.deepEqual(errors,[])
  assert.equal(response.error,0)
  for(const row of Object.values(response.counts)){
    assert(row.occupied>row.texels*.02)
    assert.equal(row.changed,0)
  }
  assert(response.counts.canopy.saved>0)
  for(const key of ['rain','near'])assert(response.counts[key].saved>response.counts[key].original*.4)
}finally{await browser.close()}
