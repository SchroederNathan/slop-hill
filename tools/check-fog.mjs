import assert from 'node:assert/strict'
import {chromium} from 'playwright'

// Verify the three parallel passes against a serial front-to-back integral
// on the very same gas and light samples. Read at native half precision.
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
const errors=[]
async function render(mobile){
  const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1198,height:672},hasTouch:mobile,isMobile:mobile})
  page.on('pageerror',err=>errors.push(err.message))
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,500))})
  try{
    await page.goto(process.env.BASE||'http://127.0.0.1:5174/')
    await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready)
    const result=await page.evaluate(async()=>{
      const {view:v,journey:j,sim}=window.lab
      // Exercise mirrored air on phones as well as the desktop. The
      // Performance preset normally skips this whole reflected view.
      v.resize(innerWidth,innerHeight,'high')
      const {volume,inject}=v.fog
      // Keep the serial input independent of the renderer’s shared scratch.
      const raw=volume.clone()
      v.options.temporal=false
      v.temporal.index=0
      const half=n=>{
        const m=n&1023,e=(n>>10)&31
        if(e===31||n>32767)throw Error('Invalid sample '+n)
        return (e?1024+m:2*m)*2**(e-25)
      }
      function read(t){
        const out=new Uint16Array(t.width*t.height*4)
        v.r.readRenderTargetPixels(t,0,0,t.width,t.height,out)
        return out
      }
      if(!v.fp)throw Error('No floating point colour attachment')
      const {x:w,y:h}=v.u.fogGrid.value
      const sites=[]
      let checked=0,peak=0,sum=0,largest=0,clear=0,hazy=0
      const poses=[[-1.82,0,31.8,-.059,.016],[11.93,.152,21.84,-.87,-.038],[-134.25,2.59,-158,3,-.017]]
      for(const pose of poses){
        lab.shot(...pose,6.34,0)
        // At the virtual eye the part of a ray *below* the reflecting
        // surface contributes no light. Check this with independent rays.
        const mirror=v.fog.reflectedVolume,colors=read(mirror),mx=mirror.width/8,my=mirror.height/8
        const c=v.reflected,vector=c.position.clone()
        for(let j=0;j<my;j+=3)for(let i=0;i<mx;i+=3){
          vector.set((i+.5)/mx*2-1,(j+.5)/my*2-1,1).unproject(c).sub(c.position).normalize()
          for(let k=0;k<64;k++){
            const o=4*(i+(k%8)*mx+8*mx*(j+(k>>3)*my))
            const y=c.position.y+v.u.fogReach.value*((k+1)/64)**2*vector.y
            if(y<v.u.mirrorPlane.value-.003){
              if(half(colors[o+3])!==1||colors[o]||colors[o+1]||colors[o+2])throw Error('Fog behind the mirror')
              clear++
            }else if(y>v.u.mirrorPlane.value+3&&half(colors[o+3])<.95)hazy++
          }
        }
        const src=()=>{
          v.u.scattering.value=null
          v.screen(inject,raw)
          return read(raw)
        }
        // Render the flashlight's actual depth map. Hold other inputs
        // fixed, including the per-layer integration position.
        sim.drive(0,0,0,0,8,0)
        j.frame=sim.frame()
        lab.draw()
        const lit=read(volume)
        v.u.flashOn.value=0
        v.fog.integrate()
        const serial=read(volume)
        const sample=src()
        let t=0,mag=0,n=0
        for(let y=0;y<h;y+=3)for(let x=0;x<w;x+=3){
          let ref=[0,0,0],trans=1
          for(let k=0;k<64;k++){
            const offset=4*(x+(k%8)*w+8*w*(y+(k>>3)*h))
            for(let ch=0;ch<3;ch++)ref[ch]+=trans*half(sample[offset+ch])
            trans*=half(sample[offset+3])
            for(let ch=0;ch<4;ch++){
              const d=Math.abs(half(serial[offset+ch])-(ch<3?ref[ch]:trans))
              if(ch<3)largest=Math.max(largest,ref[ch])
              peak=Math.max(peak,d)
              sum+=d
              checked++
            }
            if(k===22){t+=trans;n++}
          }
          mag+=ref[1]
        }
        let changed=0
        for(let i=0;i<serial.length;i+=4)if(lit[i]>serial[i]+4)changed++
        sites.push({transmission:t/n,light:mag/n,changed})
      }
      raw.dispose()
      return {sites,largest,checked,clear,hazy,peak,mean:sum/checked,error:v.r.getContext().getError()}
    })
    console.log(mobile?'touch':'desktop',result)
    assert.deepEqual(errors,[])
    assert.equal(result.error,0)
    assert(result.checked>50000&&result.clear>400&&result.hazy>120)
    assert(result.peak<.005&&result.mean<1/4096)
    assert(result.sites[1].transmission>result.sites[0].transmission)
    assert(result.sites.every(site=>site.changed>250&&site.light>0))
  }finally{await page.close()}
}
try{
  for(const touch of [false,true])await render(touch)
}finally{await browser.close()}
