// Offline colour and depth captures. Render the actual city with the car
// removed, including local shadows and reflected water. No faces are rendered
// at run time and the sampler count is unchanged.
import * as T from 'three'
import vertexShader from '../app/shaders/screen.vert?raw'

const collect=`
uniform sampler2D sceneDepth;
uniform sampler2D sceneImage;
uniform sampler2D air;
uniform mat4 invVP;
uniform vec3 eye;
varying vec2 tc;
void main(){
  float d=texture(sceneDepth,tc).x;
  vec4 q=invVP*vec4(tc*2.-1.,d*2.-1.,1.);
  vec4 fog=texture(air,tc);
  vec3 col=texture(sceneImage,tc).rgb*fog.a+fog.rgb;
  float distanceToHit=length(q.xyz/q.w-eye);
  gl_FragColor=vec4(min(col,vec3(4.)),1./(1.+distanceToHit*.146));
}`

const panorama=`
precision highp sampler2DArray;
uniform sampler2DArray faces;
varying vec2 tc;
vec4 reproject(vec2 xy){
  // A four-texel gutter around the square octahedron continues on the
  // adjacent face. This protects its fold as well as the first three mips.
  vec2 q=(xy*256.-4.)/124.-1.;
  if(abs(q.x)>1.)q=vec2(sign(q.x)*2.-q.x,-q.y);
  if(abs(q.y)>1.)q=vec2(-q.x,sign(q.y)*2.-q.y);
  vec3 d=vec3(q.x,1.-abs(q.x)-abs(q.y),q.y);
  if(d.y<0.)d.xz=(1.-abs(d.zx))*sign(d.xz);
  vec3 a=abs(d);
  bool x=a.x>max(a.y,a.z),y=!x&&a.y>a.z;
  float s=x?sign(d.x):y?sign(d.y):sign(d.z);
  vec3 front=x?vec3(s,0.,0.):y?vec3(0.,s,0.):vec3(0.,0.,s);
  vec3 right=cross(front,y?vec3(0.,0.,1.):vec3(0.,1.,0.));
  vec2 uv=vec2(dot(d,right),dot(d,cross(right,front)))/dot(d,front);
  float layer=(x?0.:y?2.:4.)+step(s,0.);
  return textureLod(faces,vec3(.5+.5*uv,layer),0.);
}
void main(){
  vec4 colour=vec4(0.);
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
    colour+=reproject(tc+vec2(float(i),float(j))/768.)/9.;
  }
  gl_FragColor=vec4(log2(1.+colour.rgb*42.)/7.4,.41+.59*colour.a);
}`

export function setup(lab,resolution){
  const v=lab.view
  lab.freeze(true)
  v.options.temporal=false
  v.options.weather='sunbreak'
  v.u.firstReflection.value=-1
  v.resize(resolution,resolution,'native')
  const c=v.camera
  c.fov=90
  c.near=.186
  c.updateProjectionMatrix()
  const faces=new T.WebGLArrayRenderTarget(resolution,resolution,6,{
    depthBuffer:false,type:T.HalfFloatType,magFilter:T.LinearFilter,minFilter:T.LinearFilter})
  const target=new T.WebGLRenderTarget(256,256,{depthBuffer:false})
  const screen=(fragmentShader,uniforms)=>new T.ShaderMaterial({uniforms,vertexShader,
    fragmentShader,depthTest:false,depthWrite:false})
  const pass=screen(collect,v.u),pack=screen(panorama,{faces:{value:faces.texture}})
  return id=>{
    const car=lab.world.vehicles[id]
    const {p}=car||lab.world.lookouts[id-lab.world.vehicles.length]
    v.skipVehicle=id
    c.position.fromArray(p)
    if(car)c.position.y+=1.158
    for(let i=0;i<6;i++){
      const d=new T.Vector3().setComponent(i>>1,i%2?-1:1)
      c.up.set(0,d.y?0:1,d.y?1:0)
      c.lookAt(d.add(c.position))
      v.render(lab.frame,2.131)
      v.quad.material=pass
      v.r.setRenderTarget(faces,i)
      v.r.render(v.quad,v.ortho)
    }
    v.screen(pack,target)
    const pixels=new Uint8Array(256*256*4)
    v.r.readRenderTargetPixels(target,0,0,256,256,pixels)
    let str=''
    for(let i=0;i<pixels.length;i+=8192)str+=String.fromCharCode(...pixels.subarray(i,i+8192))
    return btoa(str)
  }
}
