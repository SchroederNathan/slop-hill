import * as T from 'three'
import vertexShader from './shaders/screen.vert?raw'
import volume from './shaders/hearth.glsl?raw'
import convection from './shaders/convection.frag?raw'
import pressure from './shaders/pressure.frag?raw'
import envelope from './shaders/envelope.frag?raw'

// Simulate one small flow near the player. Every hot stove samples it in
// a different orientation. A distant stove can use the cheaper analytic
// volume while the hearth is out of sight or on a fixed-point device.
export function burner(view,eddies){
  if(!view.fp)return null
  const small=view.mobile
  const dims=small?{CELLS:30,LEVELS:50,COLS:10}:{CELLS:48,LEVELS:80,COLS:10}
  const w=dims.CELLS*dims.COLS,h=dims.CELLS*dims.LEVELS/dims.COLS
  const make=(count,format=T.RGBAFormat)=>new T.WebGLRenderTarget(w,h,{
    depthBuffer:false,type:T.HalfFloatType,format,count,generateMipmaps:false
  })
  const velocity=make(1)
  let current=make(2),next=make(2)
  let a=make(1,T.RGFormat),b=make(1,T.RGFormat)
  const u={eddies,moments:{value:null},field:{value:null},velocity:{value:null},mixture:{value:null},pressure:{value:null},
    stepTime:{value:1/45},t:{value:0},gust:view.u.rain,initial:{value:1}}
  const pass=(shader,defines)=>new T.ShaderMaterial({
    vertexShader,fragmentShader:volume+shader,depthTest:false,depthWrite:false,
    uniforms:u,defines:{...dims,...defines}
  })
  const transport=pass(convection),divergence=pass(pressure,{DIVERGENCE:1})
  const solve=pass(pressure),project=pass(pressure,{PROJECT:1})
  const bounds=(x,y)=>new T.WebGLRenderTarget(x,y,{type:T.HalfFloatType,depthBuffer:false,count:2})
  const rows=bounds(dims.CELLS,dims.LEVELS),planes=bounds(1,dims.LEVELS),box=bounds(2,1)
  const alongZ=pass(envelope,{ROWS:1}),alongX=pass(envelope,{PLANES:1}),alongY=pass(envelope)
  view.pendingPrograms?.push(transport,divergence,solve,project,alongZ,alongX,alongY)
  const medium={value:null}
  const interval=small?1/30:1/60
  let stamp=-Infinity
  return {
    medium,dims,velocity,box,
    get sample(){return current},
    step(t){
      if(t===stamp)return
      const age=t-stamp
      if(age>0&&age<interval*.88)return
      u.t.value=t
      u.initial.value=+(age>.201||age<0)
      u.stepTime.value=u.initial.value?interval:Math.min(.047,age)
      stamp=t
      if(u.initial.value){
        // Clear the uninitialised input attachments only on a cold start.
        for(const target of [velocity,current]){
          view.r.setRenderTarget(target)
          view.r.clear()
        }
      }
      u.velocity.value=velocity.texture
      u.mixture.value=current.textures[1]
      view.screen(transport,next)
      u.velocity.value=next.texture
      view.screen(divergence,a)
      for(let k=0;k<(small?4:8);k++){
        u.pressure.value=a.texture
        view.screen(solve,b)
        const tmp=a;a=b;b=tmp
      }
      u.pressure.value=a.texture
      view.screen(project,velocity)
      const tmp=current;current=next;next=tmp
      medium.value=current.textures[1]
      u.field.value=medium.value
      view.screen(alongZ,rows)
      u.field.value=rows.texture
      u.moments.value=rows.textures[1]
      view.screen(alongX,planes)
      u.field.value=planes.texture
      u.moments.value=planes.textures[1]
      view.screen(alongY,box)
    }
  }
}
