import {driver,launchRenderer} from './render-driver.mjs'
import {strict as assert} from 'node:assert'

const browser=await launchRenderer()
try{
  const page=await browser.newPage({viewport:{width:912,height:518}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))})
  await page.goto('http://127.0.0.1:5174/')
  await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready)
  const results=await page.evaluate(async()=>{
    lab.freeze(true)
    const {random}=await import('/world/build.js')
    const rng=random(7271)
    const {view:v}=lab
    const {u,r}=v,t=v.rays.source.image.data
    if(!v.fp)throw Error('No floating point framebuffer')
    const summary={rays:0,blocked:0,different:0,miss:0,leak:0,errors:[],sizes:[],avgDistance:0}
    // Compare the slots consumed by the shaders with an independent stable
    // sort. The midpoint cases include ties. Keep the gas clock still.
    const previous=v.skipVehicle
    v.skipVehicle=0
    const eye=v.camera.position.clone(),point=eye.clone()
    function checkSlots(){
      const distance=fire=>point.fromArray(fire.p).distanceToSquared(eye)
      const reference=v.fires.slice().sort((a,b)=>distance(a)-distance(b))
      const emitters=v.updateFire(0,eye)
      if(emitters.some((stove,i)=>stove?.source!==reference[i]))throw Error('Fire order changed')
      summary.positions++
    }
    summary.positions=0
    for(const a of v.fires)for(const b of v.fires){
      eye.fromArray(a.p).lerp(point.fromArray(b.p),.5)
      checkSlots()
    }
    const test=random(492)
    for(let i=0;i<512;i++){
      eye.set(test(-148,148),test(-1,23),test(-160,160))
      checkSlots()
    }
    v.skipVehicle=previous
    const sizes=new Set()
    const cases=v.fires.map((f,i)=>[f,[3,8,13][i%3],0])
    // Beyond the original range, one or two nearer fires can be behind
    // the camera. Trace both alternate slots against their actual triangles.
    cases.push([v.fires[0],19,1],[v.fires[1],23,2])
    for(const [ix,[f,reach,slot]] of cases.entries()){
      const {root,p:[x,y,z]}=f
      if(slot)v.resize(1280,slot===1?900:1600,'native',1)
      lab.shot(x,y-1.2,z+reach,0,0,ix+.67)
      // There may be another lamp nearer to the test camera.
      if(slot){
        for(let k=0;k<3;k++){
          u.fireRoot.value.setComponent(k,v.fires[(k+2)%v.fires.length].root)
          u.firePos.value[k].set(x,y+.41,z+reach+(k<slot?9+k:-24))
        }
      }
      u.fireRoot.value.setComponent(slot,root)
      const emitter=u.firePos.value[slot].set(x,y+.41,z)
      v.traceIncident(v.camera,ix+.67,slot?v.fires[2]:f)
      if(u.cachedFire.value!==slot)throw Error('Wrong light selected for the visibility cache')
      const {x:row,y:n}=u.incidence.value
      sizes.add(n)
      if(!n)throw Error('Missing fire atlas')
      const w=n*4,pixels=new Float32Array(4*w*n)
      r.readRenderTargetPixels(v.incident,0,row,w,n,pixels)
      const header=new Float32Array(4)
      r.readRenderTargetPixels(v.incident,0,row+n,1,1,header)
      if(!(header[3]>.64&&header[3]<1.38))throw Error('Invalid source power')
      const light=emitter.clone().fromArray(header)
      if(light.distanceTo(emitter)>.54)throw Error('Invalid centre of emission')
      if(slot){
        if(header[3]!==1||light.distanceTo(emitter)>.00002)throw Error('Wrong gas sample on distant light')
        if(n!==(slot===1?160:192))throw Error('Wrong angular resolution')
        const camera=v.camera,frustum=v.buildingFrustum.setFromProjectionMatrix(
          v.buildingVP.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
        const {fireReceivers}=v
        fireReceivers.prepare(frustum,u)
        if(fireReceivers.sources.length!==2-slot||
           (slot===1&&fireReceivers.sources[0]!==u.firePos.value[2]))throw Error('Wrong uncached shadow volumes')
      }
      const end=t[root*4+3],triangles=[]
      for(let k=root;k<end;){
        const count=t[k*4+7]
        for(let j=0;j<count;j++)triangles.push((k+2+3*j)*4)
        k+=2+3*count
      }
      // Brute-force intersection of the ray from the emitter. The GPU
      // searches a tree and writes a plane, not an intersection distance.
      function first(px,py,pz,dx,dy,dz){
        let best=6.723
        for(let j=0;j<triangles.length;j++){
          const k=triangles[j]
          const ax=t[k+4],ay=t[k+5],az=t[k+6],bx=t[k+8],by=t[k+9],bz=t[k+10]
          const wx=dy*bz-dz*by,wy=dz*bx-dx*bz,wz=dx*by-dy*bx
          const det=ax*wx+ay*wy+az*wz
          if(Math.abs(det)<6e-8)continue
          const vx=px-t[k],vy=py-t[k+1],vz=pz-t[k+2]
          const a=(wx*vx+wy*vy+wz*vz)/det
          if(a<0||a>1)continue
          const cx=vy*az-vz*ay,cy=vz*ax-vx*az,cz=vx*ay-vy*ax
          const b=(dx*cx+dy*cy+dz*cz)/det
          if(b<0||a+b>1)continue
          const d=(bx*cx+by*cy+bz*cz)/det
          if(d>.023&&d<best)best=d
        }
        return best
      }
      for(let j=0;j<956;j++){
        const i=j%4,kx=Math.floor(rng()*n),ky=Math.floor(rng()*n)
        const pos=u.origins.value[i].clone().add(light)
        const s=(kx+.5)*2/n-1,e=(ky+.5)*2/n-1,h=1-Math.abs(s)-Math.abs(e)
        const a=h<0?Math.sign(s)*(1-Math.abs(e)):s,b=h<0?Math.sign(e)*(1-Math.abs(s)):e
        const l=Math.hypot(a,b,h)
        const dx=a/l,dy=b/l,dz=h/l
        const d=first(pos.x,pos.y,pos.z,dx,dy,dz)
        const k=(ky*w+i*n+kx)*4
        const den=dx*pixels[k]+dy*pixels[k+1]+dz*pixels[k+2]
        const actual=den>0?pixels[k+3]/den:6.723
        const err=Math.abs(actual-d)
        if(err>.004){
          summary.different++
          if(actual>d)summary.leak++;else summary.miss++
          if(summary.errors.length<3)summary.errors.push({ix,i,kx,ky,d,actual,den})
        }
        if(d<6.72)summary.blocked++
        summary.rays++
        summary.avgDistance+=err
      }
    }
    const table=new Float32Array(t.length)
    r.readRenderTargetPixels(v.incident,0,0,v.incident.width,v.incident.height-257,table)
    if(!t.every((a,i)=>a===table[i]))throw Error('Station lights or BVH data overwritten')
    function inactive(reason){
      v.traceIncident(v.camera,2,v.fires[2])
      if(u.incidence.value.y||u.cachedFire.value!==-1||u.fireTree.value!==v.rays.source)
        throw Error('Stale visibility cache after '+reason)
    }
    v.options.rays=false
    inactive('turning off ray tracing')
    v.options.rays=true
    v.traceIncident(v.camera,2,v.fires[2])
    if(u.cachedFire.value!==2)throw Error('Failed to resume the third source')
    v.resize(912,518,'native',1)
    inactive('resizing')
    v.options.cache=false
    inactive('switching to direct lighting')
    summary.avgDistance/=summary.rays
    summary.sizes=Array.from(sizes).sort()
    summary.gl=r.getContext().getError()
    return summary
  })
  console.log(driver,results)
  assert.deepEqual(errors,[])
  assert.equal(results.gl,0)
  assert(results.blocked>900)
  assert.deepEqual(results.sizes,[128,160,192,256])
  assert(results.different<results.rays*.001)
}finally{await browser.close()}
