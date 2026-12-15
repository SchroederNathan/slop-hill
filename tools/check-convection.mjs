import {strict as assert} from 'node:assert'
import {chromium} from 'playwright'

const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  for(const mobile of [false,true]){
    const page=await browser.newPage({viewport:{width:864,height:486},hasTouch:mobile,isMobile:mobile})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errors.push(m.text().slice(0,1900))})
    await page.goto('http://127.0.0.1:5173/')
    await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready)
    const result=await page.evaluate(async ()=>{
      lab.freeze(true)
      const {burner}=await import('/app/convection.js')
      const {turbulence}=await import('/app/fire.js')
      const v=lab.view,b=burner(v,{value:turbulence()}),r=v.r
      const {CELLS:n,LEVELS:h,COLS:c}=b.dims
      const start=performance.now()
      const steps=v.mobile?90:180
      function read(target,attachment){
        const data=new Uint16Array(target.width*target.height*4)
        r.readRenderTargetPixels(target,0,0,target.width,target.height,data,undefined,attachment)
        const num=new Float16Array(data.buffer)
        if(num.some(x=>!Number.isFinite(x)))throw Error('Fluid diverged')
        return num
      }
      function report(){
        const raw=read(b.sample,0),state=read(b.velocity,0),gas=read(b.sample,1)
        const at=(x,y,z)=>((z+Math.floor(y/c)*n)*c*n+(y%c)*n+x)*4
        const div=(f,x,y,z)=>.5*(f[at(x+1,y,z)]-f[at(x-1,y,z)]+f[at(x,y+1,z)+1]-f[at(x,y-1,z)+1]+f[at(x,y,z+1)+2]-f[at(x,y,z-1)+2])
        const bounds=read(b.box,0),energy=[...read(b.box,1).slice(0,4)]
        const compare=[0,0,0,0]
        const strata=[]
        const dx=1.344/n,from=[-.57,-.155,-.672],pad=[.729,.61,.692]
        let occupied=0
        for(let y=0;y<h;y++)for(let x=0;x<n;x++)for(let z=0;z<n;z++){
          const i=at(x,y,z)
          const py=from[1]+(y+.5)*dx
          const h=Math.min(1,Math.max(0,(py+.049)/.119))
          const weight=Math.max(0,gas[i]-.298*gas[i+1])**2*(.417+Math.min(1,.33*gas[i+3]))*h*h*(3-2*h)
          compare[0]+=weight*(from[0]+(x+.5)*dx)
          compare[1]+=weight*py
          compare[2]+=weight*(from[2]+(z+.5)*dx)
          compare[3]+=weight
          if(gas[i]<=.011&&gas[i+3]<=.0001)continue
          occupied++
          const top=(Math.max(0,from[1]+(y+1.5)*dx)+.61*.066)/(1-.61*.176)
          for(const [k,p] of [x,y,z].entries()){
            const centre=from[k]+(p+.5)*dx,reach=dx+pad[k]*(.066+.176*top)
            if(centre-reach<bounds[k]-.001||centre+reach>bounds[k+4]+.001)
              throw Error('Lost hot cell from the reduced flame bounds')
          }
        }
        if(occupied<1)throw Error('No hot cells')
        const size=[0,1,2].map(k=>bounds[4+k]-bounds[k])
        let input=0,output=0,thermal=0,rate=0,smoke=0
        for(let y=1;y<h-1;y++){
          let peak=0,flux=0,burn=0,soot=0
          for(let z=1;z<n-1;z++)for(let x=1;x<n-1;x++){
            const i=at(x,y,z)
            input+=div(raw,x,y,z)**2
            output+=div(state,x,y,z)**2
            peak=Math.max(peak,gas[i])
            flux=Math.max(flux,state[i+1])
            soot=Math.max(soot,gas[i+2])
            burn=Math.max(burn,gas[i+3])
            thermal+=gas[i]
            smoke+=gas[i+2]
            rate+=gas[i+3]
          }
          if(y%Math.floor(h/10)===0)strata.push([y,peak,flux,burn,soot].map(v=>Number(v.toFixed(3))))
        }
        const integral=compare.map((v,k)=>k<3?v/compare[3]:v*dx**3)
        if(integral.some((v,i)=>Math.abs(v-energy[i])>(i<3?.00068:v*.0018)))
          throw Error('Radiance integral '+integral+' against GPU '+energy)
        return {input,output,thermal,rate,smoke,strata,size,occupied,energy}
      }
      b.step(0)
      const cold=report()
      for(let k=1;k<=steps;k++)b.step(3*k/steps)
      const hot=report()
      const elapsed=performance.now()-start
      b.step(3)
      const stable=report()
      return {cold,hot,stable,n,h,ms:elapsed/steps,gl:r.getContext().getError()}
    })
    console.log(errors.slice(0,2),result.n,result.h,result.ms,result.gl,result.hot)
    assert.deepEqual(errors,[])
    assert.equal(result.gl,0)
    assert.deepEqual(result.hot,result.stable)
    for(const step of [result.cold,result.hot]){
      assert(step.output<step.input*.76)
      assert(step.thermal>10&&step.rate>1)
      assert(step.smoke>5)
    }
    assert(result.hot.size[1]<1.69)
    const peak=result.hot.strata
    assert(peak[2][2]>1.3&&peak[2][3]>1)
    assert(peak[0][1]>peak[6][1]&&peak[6][4]>.04)
    assert.equal(peak.at(-1)[3],0)
    await page.close()
  }
}finally{await browser.close()}
