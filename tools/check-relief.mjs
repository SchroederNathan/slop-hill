// Compare the actual WebGL material shader to analytic intersections with
// inclined planes and a steep ridge. No scene, exposure or postprocessing.
import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {chromium} from 'playwright'
const source=readFileSync('app/shaders/relief.glsl','utf8')
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  const page=await browser.newPage()
  const result=await page.evaluate(source=>{
    const canvas=document.createElement('canvas')
    const size=canvas.width=canvas.height=256
    const gl=canvas.getContext('webgl2',{antialias:false,premultipliedAlpha:false})
    const program=gl.createProgram()
    function shader(type,code){
      const stage=gl.createShader(type)
      gl.shaderSource(stage,'#version 300 es\nprecision highp float;\n'+code)
      gl.compileShader(stage)
      if(!gl.getShaderParameter(stage,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(stage))
      gl.attachShader(program,stage)
    }
    shader(gl.VERTEX_SHADER,`out vec2 uv;
      void main(){
        uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
        gl_Position=vec4(uv*2.-1.,0.,1.);
      }`)
    shader(gl.FRAGMENT_SHADER,`
      in vec2 uv;
      out vec4 result;
      uniform highp sampler2DArray normalMaps;
      uniform vec3 direction,sunDir;
      uniform float mirrorPass,stretch;
      const vec3 flashOrigin=vec3(-10.,.5,2.);
      const vec3 flashDir=vec3(1.,0.,0.);
      const vec3 flashCone=vec3(.886,.952,40.);
      const float flashOn=1.;
      #define RELIEF_COUNT 1
      #define RELIEF_SCALES vec2(.08,.5)
      ${source}
      void main(){
        vec2 coord=uv*vec2(stretch,1.);
        vec2 hit=coord;
        vec3 test=traceHeight(hit,dFdx(coord),dFdy(coord),vec3(uv,0.),vec3(0,0,1),normalize(direction),0.);
        result=vec4(.5+2.*(hit-coord),test.xy);
      }`)
    gl.linkProgram(program)
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
    gl.useProgram(program)
    gl.disable(gl.DITHER)
    const T=gl.TEXTURE_2D_ARRAY,tex=gl.createTexture()
    gl.bindTexture(T,tex)
    for(const kind of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(T,kind,gl.LINEAR)
    const field=new Uint8Array(size*size*4)
    function fill(fn){
      for(let y=0;y<size;y++)for(let x=0;x<size;x++)
        field[4*(x+y*size)+3]=63+Math.round(192*fn((x+.5)/size,(y+.5)/size))
      gl.texImage3D(T,0,gl.RGBA8,size,size,1,0,gl.RGBA,gl.UNSIGNED_BYTE,field)
    }
    const loc=k=>gl.getUniformLocation(program,k)
    function test(dir,quality=1,sun=1,mirror=0,stretch=1){
      gl.uniform1f(loc('stretch'),stretch)
      gl.uniform1f(loc('mirrorPass'),mirror)
      gl.uniform1f(loc('reliefQuality'),quality)
      gl.uniform3fv(loc('direction'),dir)
      gl.uniform3f(loc('sunDir'),.98*sun,0,.199)
      gl.drawArrays(gl.TRIANGLES,0,3)
      const pixels=new Uint8Array(field.length)
      gl.readPixels(0,0,size,size,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
      return (x,y=118)=>{
        const i=4*(Math.floor(x)+Math.floor(y)*size)
        return [(pixels[i]/255-.5)/2,(pixels[i+1]/255-.5)/2,pixels[i+2],pixels[i+3]]
      }
    }
    let count=0,error=0
    for(const [a,b,c] of [[0,0,.25],[0,0,.98],[.745,.25,0],[-.45,-.55,1],[0,.75,.235]]){
      fill((x,y)=>a*x+b*y+c)
      for(const [u,v] of [[0,0],[.57,-.43],[-1.83,2.1],[3.62,0],[0,-3.62]]){
        const sample=test([u,v,1])
        for(let i=46;i<212;i+=7)for(let j=46;j<212;j+=7){
          const [x,y]=sample(i,j)
          const t=(a*(i+.5)/size+b*(j+.5)/size+c-.5)/(1-.08*(a*u+b*v))
          error=Math.max(error,Math.abs(x-.08*u*t),Math.abs(y-.08*v*t))
          count++
        }
      }
    }
    fill(x=>Math.abs(x-.5)<.062?.93:.2)
    const forward=test([0,0,1]),reverse=test([0,0,1],1.5,-1)
    const shadows=[forward(94),forward(164),reverse(164),forward(128)]
    const skipped=[test([2,3,1],0),test([2,3,1],1,1,1),test([2,3,1],1,1,0,0),
      test([2,3,.01]),test([2,3,1],1,1,0,2048)].map(sample=>sample(94))
    const eco=test([1,0,1],.56)(94)
    return {count,error,shadows,skipped,eco,gl:gl.getError()}
  },source)
  console.log(result)
  assert.equal(result.gl,0)
  assert(result.error<.0022)
  const [left,right,reverse,crest]=result.shadows
  assert(left[2]<48&&left[3]===255)
  assert(right[2]===255&&right[3]<48)
  assert(reverse[2]<48&&crest[2]===255&&crest[3]===255)
  assert(result.skipped.every(([x,y,a,b])=>Math.hypot(x,y)<.002&&a===255&&b===255))
  assert(Math.abs(result.eco[0]+.024)<.002&&result.eco[2]===255)
}finally{await browser.close()}
