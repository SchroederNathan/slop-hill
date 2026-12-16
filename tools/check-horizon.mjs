// Exercise the production angular integration on synthetic depth images.
// A planar floor has no occlusion, even at a grazing angle. A raised
// object obscures the patch next to it, with a falloff away from it.
import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {driver,launchRenderer} from './render-driver.mjs'
const browser=await launchRenderer()
try{
  const page=await browser.newPage()
  const result=await page.evaluate(({source,contact})=>{
    const canvas=document.createElement('canvas')
    const w=canvas.width=384,h=canvas.height=240
    const gl=canvas.getContext('webgl2',{antialias:false})
    function compile(fragment){
      const program=gl.createProgram()
      function stage(type,src){
        const s=gl.createShader(type)
        gl.shaderSource(s,'#version 300 es\nprecision highp float;\nprecision highp sampler2D;\n'+src)
        gl.compileShader(s)
        if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
        gl.attachShader(program,s)
      }
      stage(gl.VERTEX_SHADER,`void main(){
        gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);
      }`)
      stage(gl.FRAGMENT_SHADER,'out vec4 color;\n'+fragment)
      gl.linkProgram(program)
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
      return program
    }
    const common='const float PI=3.14159265359;\n'
    const show='void main(){color=vec4(vec3(obscurance()),1.);}'
    const independent=compile(common+`
      uniform sampler2D sceneDepth;
      uniform vec2 pixel;
      uniform float sampleOffset;
      const float ao=1.;
      float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
      ${source}
      ${show}`)
    const shared=compile(common+'#define CONTACT_FIELD\n#define gl_FragColor color\n'+source)
    const reconstruct=compile(contact+show)
    let program
    gl.disable(gl.DITHER)
    const loc=name=>gl.getUniformLocation(program,name)
    const near=.05,far=994
    const T=gl.TEXTURE_2D
    function bindTexture(){
      gl.bindTexture(T,gl.createTexture())
      gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,gl.NEAREST)
      gl.texParameteri(T,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
    }
    gl.activeTexture(gl.TEXTURE1)
    bindTexture()
    gl.texImage2D(T,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
    gl.useProgram(reconstruct)
    gl.uniform1i(gl.getUniformLocation(reconstruct,'contactField'),1)
    gl.activeTexture(gl.TEXTURE0)
    bindTexture()
    const data=new Float32Array(w*h),pixels=new Uint8Array(w*h*4)
    const mean=a=>a.reduce((x,b)=>x+b,0)/a.length
    const query=(slope,distance,zoom,delta=0,wire=false)=>{
      const focal=h*zoom*.821
      gl.uniform4f(loc('angularRay'),w/focal,h/focal,-w*.5/focal,-h*.5/focal)
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){
        const x=(i+.5-w*.5)/focal,y=(j+.5-h*.5)/focal
        const d=distance/Math.max(.007,1+slope*(y+.124*x))-(i>=w/2&&(!wire||i===w/2)?delta:0)
        data[i+w*j]=1-(1/d-1/far)/(1/near-1/far)
      }
      gl.texImage2D(T,0,gl.R32F,w,h,0,gl.RED,gl.FLOAT,data)
      gl.drawArrays(gl.TRIANGLES,0,3)
      if(program===shared){
        gl.activeTexture(gl.TEXTURE1)
        gl.copyTexSubImage2D(T,0,0,0,0,0,w,h)
        gl.activeTexture(gl.TEXTURE0)
        gl.useProgram(reconstruct)
        gl.drawArrays(gl.TRIANGLES,0,3)
        gl.useProgram(program)
      }
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
      const sum=(x0,x1)=>{
        const samples=[]
        for(let j=75;j<165;j++)
          for(let i=x0;i<x1;i++)samples.push(1-pixels[4*(i+w*j)]/255)
        return mean(samples)
      }
      return {flat:sum(132,252),side:sum(185,192),gap:sum(158,180),wire:sum(192,193),back:sum(192,204),far:sum(22,60)}
    }
    const results=[]
    for(const n of [2,3,4,'high','ultra']){
      program=typeof n==='number'?independent:shared
      gl.useProgram(program)
      gl.uniform2f(loc('pixel'),1/w,1/h)
      gl.uniform2f(loc('clipDepth'),1/near-1/far,1/far)
      if(program===shared)gl.uniform1f(loc('ao'),1)
      gl.uniform1i(loc('aoSlices'),n==='high'?3:n==='ultra'?4:n)
      for(let phase=0;phase<(program===shared?12:1);phase++){
        gl.uniform1f(loc('sampleOffset'),phase/12)
        const flat=[query(0,1.6,1),query(.93,2,1),query(-3,.8,1),query(.31,16,1),query(1.051,4,5)]
        results.push({n,phase,flat:flat.map(x=>x.flat),block:query(0,1.23,1,.149),
          distant:query(0,3.68,1,1.49),wire:query(0,1.23,1,.149,true)})
      }
    }
    return {results,error:gl.getError()}
  },{source:readFileSync('app/shaders/horizon.glsl','utf8'),contact:readFileSync('app/shaders/contact.glsl','utf8')})
  assert.equal(result.error,0)
  assert.equal(result.results.length,27)
  for(const {n,phase,flat,block,distant,wire} of result.results){
    const sample=driver+' '+n+' phase '+phase
    assert(Math.max(...flat)<.001,sample+' plane')
    assert(block.side>.134&&block.side<.59,sample+' contact')
    assert(block.gap>.01&&block.gap<.67*block.side,sample+' falloff')
    assert(wire.wire<.012,sample+' wire')
    assert(block.back<.012&&block.far<.012&&distant.side<.012,sample+' separation')
  }
  console.log(driver,'independent rays and every High and Ultra contact phase passed')
}finally{await browser.close()}
