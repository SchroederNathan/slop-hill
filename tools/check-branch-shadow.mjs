// Read a downsample of all four machinery tiles and of the canopy at
// 14-bit precision. Gusts should only repaint the right half of the atlas.
import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  for(const touch of [false,true]){
    const page=await browser.newPage({hasTouch:touch,isMobile:touch,viewport:{width:880,height:540}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,650))})
    await page.goto('http://127.0.0.1:5174/')
    await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready)
    const bounds=await page.evaluate(async()=>{
      const m=window.lab,v=m.view,r=v.r
      m.freeze(true)
      v.options.weather='squall'
      const WebGLRenderTarget=v.image.constructor,ShaderMaterial=v.final.constructor
      const width=800,height=400
      const out=new WebGLRenderTarget(width,height,{depthBuffer:false})
      const mat=new ShaderMaterial({
        vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader:`
        uniform highp sampler2DShadow depth;
        void main(){
            vec2 uv=gl_FragCoord.xy/vec2(800.,400.);
            float z=.5,delta=.25;
            for(int i=0;i<14;i++){
                z+=(texture(depth,vec3(uv,z))>.5?delta:-delta);
                delta*=.5;
            }
            float n=floor(z*16384.);
            gl_FragColor=vec4(floor(n/256.),mod(n,256.),0.,255.)/255.;
        }`,
        uniforms:{depth:{value:v.u.motionMap.value}},
      })
      const get=()=>{
        v.screen(mat,out)
        const data=new Uint8Array(width*height*4)
        r.readRenderTargetPixels(out,0,0,width,height,data)
        return data
      }
      const change=(a,b)=>{
        const counts=[0,0]
        for(let i=0;i<width*height;i++){
          if(a[4*i]!==b[4*i]||a[4*i+1]!==b[4*i+1])counts[+(i%width>=width/2)]++
        }
        return counts
      }
      const locations=[[-1.82,0,31.8],[-109,4.51,90.4],[-37,17.69,-49],[119,0,114]]
      const results=[]
      for(const p of locations){
        m.shot(...p,0,.1,4.13)
        const a=get()
        const snap=(time)=>{
          v.u.time.value=time
          v.shadowLeaves(time,v.motionAtlas,v.motionAtlas.height)
          return get()
        }
        const stable=snap(4.131)
        const b=snap(5.51)
        const back=snap(4.13)
        results.push({p,repeat:change(a,stable),gust:change(a,b),restore:change(a,back)})
      }
      return {results,error:r.getContext().getError()}
    })
    console.log(touch?'Touch':'Desktop',JSON.stringify(bounds))
    assert.deepEqual(errors,[])
    assert.equal(bounds.error,0)
    for(const {gust,repeat,restore} of bounds.results){
      assert.equal(gust[0],0)
      assert.deepEqual(repeat,[0,0])
      assert.deepEqual(restore,[0,0])
    }
    assert(bounds.results[0].gust[1]>2800&&bounds.results[1].gust[1]>8500)
    await page.close()
  }
}finally{await browser.close()}
