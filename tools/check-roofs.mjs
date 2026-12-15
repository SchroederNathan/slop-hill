// Read the depth actually used by the precipitation shaders. A few metres
// of walking must preserve the same occluder under each roof.
import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'
import {approach} from '../world/bearings.js'
import {telephone,square} from '../world/exchange.js'
import {site} from '../world/parish.js'
const samples=[
  ['open street',[-1.82,0,31.8],-.1,.31],
  ['crossing',[.041,0,12.867],-.1,.35],
  ['diner',approach[0],15,29],
  ['clinic',approach[1],18,35],
  ['trolley',approach[2],2.1,6],
  ['bridge',approach[3],2.21,15],
  ['cinema',approach[14],13,28],
  ['cabin',approach[31],1.85,7],
  ['driver',approach[36],1.81,4.3],
  ['rear doors',approach[37],1.81,4.3],
  ['kiosk pavement',approach[35],-.04,.15],
  ['kiosk roof',square,2.82,3.17],
  ['receiver',telephone,1.182,1.66],
  ['chapel nave',site,11,16.2],
  ['bell tower',approach[26],4,22],
]
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  for(const mobile of [false,true]){
    const page=await browser.newPage({viewport:{width:814,height:490},hasTouch:mobile,isMobile:mobile})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,960))})
    await page.goto('http://127.0.0.1:5174/')
    await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready)
    const out=await page.evaluate(async samples=>{
      const T=await import('/node_modules/three/build/three.module.js')
      const {default:common}=await import('/app/shaders/common.glsl?raw')
      const m=window.lab,v=m.view
      m.freeze(true)
      v.options.rain=1
      const target=new T.WebGLRenderTarget(4,1,{depthBuffer:false})
      const position={value:new T.Vector3()}
      const pass=new T.ShaderMaterial({depthWrite:false,depthTest:false,uniforms:{...v.u,positionAt:position},
        vertexShader:'void main(){gl_Position=vec4(position,1.);}',
        fragmentShader:common+`
          uniform vec3 positionAt;
          void main(){
            vec3 p=positionAt;
            float h=gl_FragCoord.x>2.?17.169:-.346;
            vec3 top=p+vec3(-rainDrift.x,1.,-rainDrift.y)*h;
            float val=floor((rainHeight(top)+14.)*512.+.5);
            gl_FragColor=vec4(floor(val/256.),mod(val,256.),0.,255.)/255.;
          }`})
      const out=[]
      for(const [name,p] of samples){
        const [x,y,z]=p
        const set=[]
        for(const d of [0,.5,8.25]){
          m.shot(x+d,y,z,0,0,1.215)
          position.value.fromArray(p)
          v.screen(pass,target)
          const a=new Uint8Array(4*4)
          v.r.readRenderTargetPixels(target,0,0,4,1,a)
          for(const i of [0,12])set.push((256*a[i]+a[i+1])/512-14-y)
        }
        out.push([name,Math.min(...set),Math.max(...set)])
      }
      return out
    },samples)
    console.log(mobile?'touch':'desktop',out.map(([k,a,b])=>k+' '+a.toFixed(2)+(b>a?'…'+b.toFixed(2):'')).join(', '))
    assert.deepEqual(errors,[])
    for(const [i,[k,a,b]] of out.entries()){
      assert(a>=samples[i][2]&&b<=samples[i][3]&&b-a<.145,k+' clearance '+a+' to '+b)
    }
    await page.close()
  }
}finally{await browser.close()}
