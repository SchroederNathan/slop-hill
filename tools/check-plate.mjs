import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'
import {writeFileSync,mkdirSync} from 'node:fs'

const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
mkdirSync('.work/shots',{recursive:true})
try{
  for(const touch of [false,true]){
    const page=await browser.newPage({viewport:touch?{width:414,height:796}:{width:1176,height:662},isMobile:touch,hasTouch:touch})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(['warning','error'].includes(m.type())){errors.push(m.text());console.log(m.text().slice(0,1200))}})
    await page.goto('http://127.0.0.1:5174/')
    await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready)
    await page.evaluate(async ()=>{
      const m=window.lab,v=m.view,c=v.camera
      const {Lens,through,aperture}=await import('/app/plate.js')
      const {fieldOfView}=await import('/app/projection.js')
      m.freeze(true)
      const lens=v.finder=new Lens(v)
      const p=c.clone()
      const x=p.position.clone().set(.332,-.128,-2.713).applyQuaternion(p.quaternion).add(p.position)
      const q=x.clone().project(p)
      for(let i=0;i<48;i++){
        const [a,b]=aperture(i,48)
        if(Math.hypot(a,b)>1.001)throw Error('Sample outside iris')
        const cam=p.clone()
        through(cam,a*.046,b*.046,2.713)
        cam.updateMatrixWorld()
        if(x.clone().project(cam).distanceTo(q)>.00001)throw Error('Focus breathing')
      }
      window.photo=async (pose,power,wide,stock,manual=0)=>{
        lens.fNumber=manual?2.8:2
        lens.u.manualFocus.value=manual
        lens.stock=stock
        lens.wide=wide
        v.options.weather='still'
        c.fov=fieldOfView(c.aspect>1?61:75,power)
        c.updateProjectionMatrix()
        v.temporal.stable=0
        m.shot(...pose,3.27)
        for(let i=0;i<6;i++)m.draw()
        if(!manual){
          const centre=lens.distance(v)
          if(Math.abs(centre-lens.focusAt(v,.5,.5))>.0001)throw Error('Tap changed the meter at centre')
          const edge=lens.focusAt(v,.07,.81)
          if(!(edge>0&&edge<=1024))throw Error('Invalid off-axis distance')
          m.draw()
        }
        const preview=v.r.domElement.toDataURL('image/png')
        lens.begin(v)
        const eye=c.position.clone()
        const now=performance.now()
        while(!lens.sample(v,m.frame,m.time))await new Promise(requestAnimationFrame)
        const full=v.r.domElement.toDataURL('image/png')
        if(!eye.equals(c.position)||v.plate||v.r.autoClear!==true)throw Error('Lost the viewing camera')
        const elapsed=performance.now()-now
        return {full,preview,elapsed,count:lens.count,focus:lens.focus,err:v.r.getContext().getError()}
      }
    })
    for(const [name,pos,power,wide,film,manual] of [
      ['gull',[11.212,0,-75.347,-.088,-.069],6,true,0],
      ['near',[11.212,0,-75.347,-.088,-.069],6,true,2,1.35],
      ['street',[-1.82,0,31.8,-.059,.116],1,false,0],
      ['log',[-3.45,0,25.217,.3883,-.301],3.25,true,1],
    ]){
      const {full,preview,...stats}=await page.evaluate(args=>window.photo(...args),[pos,power,wide,film,manual??0])
      const file='.work/shots/plate'+(touch?'Pocket':'Wide')+name
      writeFileSync(file+'.png',Buffer.from(full.split(',')[1],'base64'))
      writeFileSync(file+'Preview.png',Buffer.from(preview.split(',')[1],'base64'))
      console.log(name,touch?'touch':'desktop',stats)
      assert.equal(stats.err,0)
      if(manual)assert(Math.abs(stats.focus-manual)<.001)
      assert(stats.focus>.1&&stats.focus<1000)
      assert(full.length>72000)
      assert.deepEqual(errors,[])
    }
    await page.close()
  }
}finally{await browser.close()}
