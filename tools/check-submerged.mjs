import {strict as assert} from 'node:assert'
import {chromium} from 'playwright'
import {crest} from '../world/flood.js'
import {tide} from '../world/channel.js'

const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  for(const touch of [false,true]){
    const page=await browser.newPage({viewport:{width:768,height:432},hasTouch:touch,isMobile:touch})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(['warning','error'].includes(m.type()))errors.push(m.text().slice(0,1346))})
    await page.goto('http://127.0.0.1:5173/')
    await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready)
    const result=await page.evaluate(async ()=>{
      const {view:v}=lab,{r,u}=v
      lab.freeze(true)
      const target=new v.image.constructor(248,248,{type:v.image.texture.type,depthBuffer:false})
      const pass=new v.final.constructor({vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position,1.);}',
        fragmentShader:'varying vec2 st;uniform sampler2D surface;void main(){gl_FragColor=textureLod(surface,st,0.);}',
        uniforms:{surface:u.caustics}})
      function read(target){
        const values=new Uint16Array(target.width*target.height*4)
        r.readRenderTargetPixels(target,0,0,target.width,target.height,values)
        const data=new Float16Array(values.buffer)
        if(data.some(x=>!Number.isFinite(x)))throw Error('Invalid radiance')
        return data
      }
      function pattern(){
        v.screen(pass,target)
        return read(target).filter((_,i)=>i%4===0)
      }
      function slope(a){
        const mean=a.reduce((acc,x)=>acc+x,0)/a.length
        return {mean,mse:a.reduce((acc,x)=>acc+(x-mean)**2,0)/a.length}
      }
      function probe(height,angle,time){
        lab.shot(-1.82,height,31.8,-.059,angle,time)
        const data=read(v.image),sum=[0,0,0],gl=r.getContext()
        for(let i=0;i<data.length;i+=4)for(let k=0;k<3;k++)sum[k]+=data[i+k]
        const flame=v.scene.getObjectByName('Flame').visible
        const mist=v.scene.getObjectByName('Suspended silt')?.visible||false
        const boats=v.scene.getObjectByName('Paper boats')
        const fleet=boats?.visible?boats.geometry.instanceCount:0
        const herring=v.scene.children.filter(o=>o.visible&&o.name.startsWith('Herring ')).reduce((sum,o)=>sum+o.count,0)
        const glow=v.scene.getObjectByName('Tea lights')?.visible
        return {tide:u.tide.value,mirror:u.mirrorPlane.value,wet:u.immersed.value,
          colour:sum.map(x=>4*x/data.length),err:gl.getError(),flame,mist,glow,fleet,herring}
      }
      v.options.weather='sunbreak'
      v.highWater=true
      const first=probe(0,.417,2.3)
      const a=pattern()
      const still=probe(0,.417,2.3)
      const b=pattern()
      const high=probe(8,-.3,2.35)
      v.options.weather='nightRain'
      v.options.water=false
      const under=probe(0,1.214,4.7)
      const c=pattern()
      v.highWater=false
      const low=probe(0,.217,5.1)
      const change=(p,q)=>p.reduce((acc,x,i)=>acc+Math.abs(x-q[i]),0)/p.length
      return {stats:slope(a),move:change(a,c),fixed:change(a,b),checks:[first,still,high,under,low]}
    })
    console.log(touch?'touch':'desktop',result.stats,'motion',result.move,'repeat',result.fixed,result.checks.map(p=>p.colour.map(x=>+x.toFixed(4))))
    assert.deepEqual(errors,[])
    assert(result.stats.mean>.72&&result.stats.mean<1.287)
    // Half-resolution mobile patterns average more caustics into each texel.
    assert(result.stats.mse>(touch?.04:.24)&&result.move>(touch?.15:.32))
    assert.equal(result.fixed,0)
    for(const [i,test] of result.checks.entries()){
      const raised=i<4,wet=raised&&i!==2
      assert.equal(test.tide,raised?crest:tide)
      if(raised)assert.equal(test.mirror,crest)
      assert.equal(test.wet,+wet)
      assert.equal(test.err,0)
      assert.equal(test.mist,wet)
      assert.equal(test.fleet,raised?400:0)
      assert.equal(test.glow,raised)
      assert.equal(test.herring>0,wet)
      if(raised)assert(!test.flame)
      assert(test.colour.every(x=>x>.000007&&x<4))
    }
    await page.close()
  }
}finally{await browser.close()}
