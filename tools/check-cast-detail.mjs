import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'

// Sweep from a bank of fog to arm's reach. Keep every camera pass live.
// Consecutive steps at a crossover must agree on a single pose, even when
// the torch or the water sees a different level of the same character.
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
const errors=[],shots=process.env.SHOTS
if(shots)mkdirSync('.work/shots',{recursive:true})
try{
 for(const phone of [false,true]){
  const page=await browser.newPage({hasTouch:phone,isMobile:phone,viewport:
    phone?{width:428,height:852}:{width:1440,height:810}})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,550))})
  await page.goto('http://127.0.0.1:5174/')
  await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready,null,{timeout:60000})
  for(const quality of ['balanced','eco','high','ultra','native'])for(const kind of ['Clerk','Creel','Toller']){
    const data=await page.evaluate(({kind,quality,images})=>{
      const {view:v}=lab,{camera,cast,r}=v
      lab.freeze(true)
      v.resize(innerWidth,innerHeight,quality,1)
      Object.assign(v.options,{rain:0,temporal:true,film:0,water:true})
      lab.shot(-1.82,0,28,.0,0,7.2)
      const f=lab.frame
      f[11]=1
      cast.clear()
      const state={id:2,kind,time:1.21,x:-1.82,y:0,z:23,yaw:-.58,cry:.32,attention:.7}
      cast.step([state],1/60)
      const a=cast.members.get(2),{pose,mesh}=a
      const swept=[],samples=[],changes=[],stills=[]
      const origin=camera.position.clone()
      const aim=kind==='Creel'?.59:kind==='Toller'?1.21:1.06
      const place=d=>{
        camera.position.set(state.x,state.y+1.62,state.z+d)
        camera.lookAt(state.x,aim,state.z)
        camera.updateMatrixWorld()
        cast.refresh(camera.position)
      }
      const normal=camera.fov
      function one(d){
        place(d)
        cast.prepare(camera,'colour')
        const k=a.lod
        if(mesh.geometry!==a.levels[k]||mesh.skeleton!==a.shell.skeleton||a.pose!==pose)
          throw Error('Mesh was detached from rig')
        cast.prepare(v.torchCamera,'torch')
        if(a.lod!==k||a.shell.visible)throw Error('Shadow modified the main level')
        cast.prepare(v.reflected,'mirror')
        if(a.lod!==k||a.shell.visible||a.mesh.geometry===a.levels[0])throw Error('Bad mirror detail')
        cast.prepare(camera,'colour')
        if(a.lod!==k)throw Error('View is unstable')
        return k
      }
      for(let n=0;n<=1500;n++){
        const d=1.45+Math.abs(750-n)*.066
        const level=one(d)
        if(swept.at(-1)!==level){
          if(n>0)changes.push([d,level])
          swept.push(level)
        }
      }
      for(const [d,k] of changes.slice(0,changes.length/2)){
        const levels=new Set()
        one(d-.18)
        for(let i=0;i<14;i++)levels.add(one(d+Math.sin(i*2)*.029))
        if(levels.size!==1||!levels.has(k))throw Error('Rocking at '+d+'m changed level')
      }
      const far=one(20)
      camera.fov=7
      camera.updateProjectionMatrix()
      const zoom=one(20)
      camera.fov=normal
      camera.updateProjectionMatrix()
      // Capture both meshes at the same place, same exposure and same
      // subpixel offsets. This separates changing details from motion.
      if(images){
        const cvs=document.createElement('canvas')
        const side=448
        cvs.width=side*2;cvs.height=side*3
        const c=cvs.getContext('2d')
        for(let j=0;j<3;j++){
          const [d,k]=changes[2-j]
          place(d)
          for(let z=0;z<2;z++){
            const lod=k+z
            const keep=a.levels
            a.levels=keep.map(()=>keep[lod])
            v.temporal.stable=0
            v.temporal.index=0
            for(let l=0;l<12;l++)v.render(f,7.2)
            a.levels=keep
            const span=Math.min(v.width,side/[1,2,4][j])
            c.drawImage(r.domElement,(v.width-span)/2,(v.height-span)/2,span,span,z*side,j*side,side,side)
          }
        }
        stills.push(cvs.toDataURL('image/png').split(',')[1])
        const {data}=c.getImageData(0,0,cvs.width,cvs.height)
        for(let j=0;j<3;j++){
          let count=0,total=0,large=0
          for(let y=j*side;y<(j+1)*side;y++)for(let x=0;x<side;x++){
            const at=(y*side*2+x)*4
            const max=Math.max(...[0,1,2].map(k=>Math.abs(data[at+k]-data[at+side*4+k])))
            total+=max
            if(max>6)count++
            if(max>27)large++
          }
          samples.push({delta:(total/(side**2)).toFixed(2),count,large})
        }
      }
      camera.position.copy(origin)
      return {swept,changes:changes.map(([d])=>+d.toFixed(2)),zoom,far,stills,samples,gl:r.getContext().getError()}
    },{kind,quality,images:!!shots&&!phone&&quality==='high'})
    const {stills,...result}=data
    if(stills.length)writeFileSync('.work/shots/'+shots+kind+'.png',Buffer.from(stills[0],'base64'))
    console.log(phone?'portrait':'wide',quality,kind,result)
    // Performance caps body meshes at the second level, even when zoomed.
    const low=quality==='eco'
    assert.deepEqual(result.swept,low?[3,2,1,2,3]:[3,2,1,0,1,2,3])
    assert.equal(result.zoom,low?1:0)
    assert.equal(result.gl,0)
    assert(result.zoom<result.far)
    const {changes}=result
    for(let i=0;i<changes.length/2;i++)assert(changes[i]<changes.at(-1-i))
  }
  await page.close()
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
