import * as T from 'three'
import incidence from './shaders/incidence.frag?raw'
import vertexShader from './shaders/screen.vert?raw'

const copy='uniform sampler2D source;void main(){gl_FragColor=texelFetch(source,ivec2(gl_FragCoord.xy),0);}'

// The WebGL 2 material already uses all sixteen portable texture units.
// The immutable light table and BVHs occupy the lower rows. Reserve the
// last band for a dynamic visibility field around the nearest fire.
export function flamePlanes(view,source){
  const {u,r}=view
  const {width,height}=source.image
  const tile=256
  const band=u.incidence.value
  const offsets=u.origins.value
  const uniforms={source:{value:source},section:u.incidence,offsets:u.origins,
    origin:{value:new T.Vector4()},turn:{value:new T.Vector2()},weight:{value:0},
    thermal:{value:view.burner?.box.textures[1]},root:{value:0},emitter:{value:u.firePos.value[0]}}
  const draw=fragmentShader=>new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,depthTest:false,depthWrite:false})
  const field=draw(incidence),init=draw(copy)
  if(view.fp)view.pendingPrograms?.push(field,init)
  const box=new T.Sphere(new T.Vector3(),6.49)
  const frustum=new T.Frustum(),matrix=new T.Matrix4()
  let sheet
  function setup(){
    sheet=view.incident=new T.WebGLRenderTarget(width,height+tile+1,{
      type:T.FloatType,depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
    sheet.viewport.set(0,0,width,height)
    view.screen(init,sheet)
    init.dispose()
  }
  return (camera,t,fire)=>{
    u.fireTree.value=source
    band.set(0,0)
    if(!view.fp||!view.options.rays||!view.options.cache||view.plate||view.highWater)return
    const light=uniforms.emitter.value
    const power=Math.max(1,camera.projectionMatrix.elements[5]/1.69)
    const d=light.distanceTo(camera.position)/power
    if(d>14.7||u.fireRoot.value.x<0)return
    box.center.copy(light)
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    if(!frustum.intersectsSphere(box))return
    const size=d<5.7?tile:d<10.6?192:128
    if(!sheet)setup()
    for(let i=0;i<4;i++){
      const a=i*1.5707963+t*2.193
      const lift=((i*3+1)%4+.5)/4-.5
      offsets[i].set(Math.cos(a)*.054,.29*lift+.033*Math.sin(t*11.71+17.342*i),Math.sin(a)*.054)
    }
    const yaw=.153*Math.sin(fire.phase*4.578)
    uniforms.origin.value.set(...fire.p,fire.s)
    uniforms.turn.value.set(Math.cos(yaw),Math.sin(yaw))
    uniforms.weight.value=1-T.MathUtils.smoothstep(d,10.8,14.7)
    uniforms.root.value=u.fireRoot.value.x
    band.set(height,size)
    sheet.viewport.set(0,height,4*size,size+1)
    const clear=r.autoClear
    r.autoClear=false
    try{view.screen(field,sheet)}
    finally{r.autoClear=clear}
    u.fireTree.value=sheet.texture
  }
}
