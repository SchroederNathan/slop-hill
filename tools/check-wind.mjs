// Run the exact vertex shader function through transform feedback. Roots
// and masonry must never move, even while an exposed tip takes the gust.
import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  const page=await browser.newPage()
  const {samples,displacements}=await page.evaluate(shader=>{
    const g=document.createElement('canvas').getContext('webgl2')
    const program=g.createProgram()
    function stage(type,source){
      const s=g.createShader(type)
      g.shaderSource(s,'#version 300 es\nprecision highp float;\n'+source)
      g.compileShader(s)
      if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s))
      g.attachShader(program,s)
    }
    const sites=[
      [31,0,0,-.45,0],[31,5,.3,-.49,.34],[31,16,.5,-.744,.942],
      [33,16,.21,-.744,.942],[26,0,.8,0,0],[25,.417,.738,0,0],
      [35,4,0,0,0],[35,2.43,1,0,0],[37,0,1,0,0],[37,.61,0,0,0],[97,4,.3,0,0],
      [123,0,.498,0,0],[123,.121,.002,0,0],
    ]
    const vectors=sites.map(([l,y,u,o,k])=>'vec4('+[l,y,u,o].join(',')+')').join(',')
    const heights=sites.map(x=>x[4].toFixed(5)).join(',')
    const width=sites.length
    stage(g.VERTEX_SHADER,`
      #define SALVAGE 1
      #define varying out
      ${shader}
      const vec4 site[${width}]=vec4[](${vectors});
      const float height[${width}]=float[](${heights});
      out vec3 delta;
      void main(){
        int i=gl_VertexID%${width};
        int tick=gl_VertexID/${width};
        vec4 a=site[i];
        vec3 root=vec3(.42,3.,.58);
        vec3 p=root+vec3(.16,a.y,.235),before=p;
        growth=bend(p,root,a.x,vec2(a.w,height[i]),vec2(.87,a.z),float(tick%512)*.033,vec2(.187,-.081),float(tick/512));
        delta=p-before;
        gl_Position=vec4(0.);
      }`)
    stage(g.FRAGMENT_SHADER,'out vec4 outputColor; void main(){outputColor=vec4(1.);}')
    g.transformFeedbackVaryings(program,['delta'],g.INTERLEAVED_ATTRIBS)
    g.linkProgram(program)
    if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program))
    const data=new Float32Array(width*3*1024),buf=g.createBuffer()
    g.bindBuffer(g.TRANSFORM_FEEDBACK_BUFFER,buf)
    g.bufferData(g.TRANSFORM_FEEDBACK_BUFFER,data.byteLength,g.STREAM_READ)
    g.bindBufferBase(g.TRANSFORM_FEEDBACK_BUFFER,0,buf)
    g.enable(g.RASTERIZER_DISCARD)
    g.useProgram(program)
    g.beginTransformFeedback(g.POINTS)
    g.drawArrays(g.POINTS,0,width*1024)
    g.endTransformFeedback()
    g.getBufferSubData(g.TRANSFORM_FEEDBACK_BUFFER,0,data)
    if(g.getError()!==0)throw Error('Wind transform failed')
    const touch=new Float32Array(data.length)
    const trail=new Float32Array(28)
    const displacements=[3,6].map(y=>{
      trail.set([.58,y,.58,1],24)
      g.uniform4fv(g.getUniformLocation(program,'passage[0]'),trail)
      g.beginTransformFeedback(g.POINTS)
      g.drawArrays(g.POINTS,0,width*1024)
      g.endTransformFeedback()
      g.getBufferSubData(g.TRANSFORM_FEEDBACK_BUFFER,0,touch)
      if(g.getError()!==0)throw Error('Grass transform failed')
      return sites.map((_,i)=>{
        const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity]
        for(let j=i*3;j<data.length;j+=width*3)for(let a=0;a<3;a++){
          const d=touch[j+a]-data[j+a]
          min[a]=Math.min(min[a],d)
          max[a]=Math.max(max[a],d)
        }
        return [min,max]
      })
    })
    const samples=sites.map((site,i)=>[0,1].map(storm=>{
      let sum=0,peak=0
      for(let t=0;t<512;t++){
        const j=((t+storm*512)*width+i)*3
        const d=Math.hypot(data[j],data[j+1],data[j+2])
        sum+=d*d
        peak=Math.max(d,peak)
      }
      return [Math.sqrt(sum/512),peak]
    }))
    return {samples,displacements}
  },readFileSync('app/shaders/shelter.glsl','utf8'))
  for(const i of [0,4,6,8,10])assert.equal(samples[i].flat().reduce((a,b)=>a+b),0)
  for(const i of [1,2,3,5,7,9,12]){
    const [[a],[b,peak]]=samples[i]
    assert(a>.0001&&b>a*3&&b<a*3.6&&peak<1.19)
  }
  for(const [floor,delta] of displacements.entries()){
    for(const [i,[min,max]] of delta.entries()){
      if(floor||![5,9].includes(i)){
        assert.deepEqual(min,[0,0,0])
        assert.deepEqual(max,[0,0,0])
      }else{
        assert(max[0]<-.27&&max[1]<-.24)
        assert(max[2]===0&&min[2]===0)
      }
    }
  }
  assert(samples[2][1][0]>samples[1][1][0]*10)
  assert(samples[11][1][1]<.00001)
  console.log(samples.length*1024,'vertices, fixed anchors and storm response. Treetop RMS in cm',samples[2].map(a=>100*a[0]))
}finally{await browser.close()}
