// Called by check-bounce.py with a known probe volume and CPU predictions.
import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {launchRenderer} from './render-driver.mjs'
const browser=await launchRenderer()
try{
  const page=await browser.newPage()
  const result=await page.evaluate(async ({grid,sites,normals,coefficients,source})=>{
    const canvas=document.createElement('canvas')
    const w=canvas.width=sites.length,h=canvas.height=normals.length
    const g=canvas.getContext('webgl2',{antialias:false,premultipliedAlpha:false})
    const program=g.createProgram()
    function stage(type,code){
      const shader=g.createShader(type)
      g.shaderSource(shader,'#version 300 es\nprecision highp float;\n'+code)
      g.compileShader(shader)
      if(!g.getShaderParameter(shader,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(shader))
      g.attachShader(program,shader)
    }
    stage(g.VERTEX_SHADER,`void main(){
      gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);
    }`)
    stage(g.FRAGMENT_SHADER,`
      const vec3 skyGain=vec3(.71,.84,.97);
      const vec3 directGain=vec3(.58,.37,.28);
      uniform vec3 normals[${h}];
      uniform sampler2D sites;
      out vec4 colour;
      ${source}
      void main(){
        vec3 n=normals[int(gl_FragCoord.y)];
        vec3 pos=texelFetch(sites,ivec2(int(gl_FragCoord.x),0),0).xyz;
        vec4 ir=probeLight(pos-.42*n,n);
        colour=vec4(sqrt(ir.rgb),ir.a);
      }`)
    g.linkProgram(program)
    if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program))
    g.useProgram(program)
    g.disable(g.DITHER)
    const loc=name=>g.getUniformLocation(program,name)
    g.uniform3fv(loc('gridDims'),grid)
    g.uniform3fv(loc('gridStep'),[1,1,1])
    g.uniform3fv(loc('normals'),normals.flat())
    // The reference bake stores all six RGBA coefficients per grid point.
    // Pack those directly to test trilinear interpolation independently of
    // the game's PNG loader, including the top and bottom of every band.
    const [nx,ny,nz]=grid,field=new Uint8Array(coefficients.length)
    for(let i=0;i<nx*ny*nz;i++)for(let k=0;k<6;k++){
      const start=(6*i+k)*4
      field.set(coefficients.slice(start,start+4),4*(k*nx*ny*nz+i))
    }
    for(const [index,name,filter] of [[0,'probes',g.LINEAR],[1,'sites',g.NEAREST]]){
      g.activeTexture(g.TEXTURE0+index)
      const t=index?g.TEXTURE_2D:g.TEXTURE_3D
      g.bindTexture(t,g.createTexture())
      g.texParameteri(t,g.TEXTURE_MIN_FILTER,filter)
      g.texParameteri(t,g.TEXTURE_MAG_FILTER,filter)
      g.uniform1i(loc(name),index)
      if(index)g.texImage2D(t,0,g.RGB32F,w,1,0,g.RGB,g.FLOAT,new Float32Array(sites.flat()))
      else g.texImage3D(t,0,g.RGBA8,nx,nz,6*ny,0,g.RGBA,g.UNSIGNED_BYTE,field)
    }
    g.drawArrays(g.TRIANGLES,0,3)
    const out=new Uint8Array(w*h*4)
    g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,out)
    return {bytes:[...out],error:g.getError()}
  },{...JSON.parse(readFileSync('.work/probe-audit.json')),
    coefficients:[...readFileSync('.work/probe-audit.rgba')],
    source:readFileSync('app/shaders/probes.glsl','utf8')})
  assert.equal(result.error,0)
  const reference=readFileSync('.work/probe-audit.expected')
  assert.equal(result.bytes.length,reference.length)
  const errors=result.bytes.map((b,i)=>Math.abs(b-reference[i])).sort((a,b)=>a-b)
  const worst=errors.at(-1),p99=errors[Math.floor(.99*errors.length)]
  console.log('WebGL probe interpolation',errors.length,'channels',{p99,worst})
  assert(worst<=4&&p99<=1)
}finally{await browser.close()}
