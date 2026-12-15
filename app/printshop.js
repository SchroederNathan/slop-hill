import * as T from 'three'
import common from './shaders/common.glsl?raw'
import {random} from '../world/build.js'

// Small paper charts and engraved plates printed at device-independent
// resolution. They occupy the scene depth buffer and take the moving spot.
const vertexShader=`
  varying vec2 st;
  varying vec3 p;
  varying vec3 n;
  void main(){
    st=uv;
    vec4 world=modelMatrix*vec4(position,1.);
    p=world.xyz;
    n=mat3(modelMatrix)*normal;
    gl_Position=projectionMatrix*viewMatrix*world;
  }
`
const fragmentShader=common+`
  varying vec2 st;
  varying vec3 p;
  varying vec3 n;
  uniform sampler2D plate;
  uniform float lamp;
  uniform float wear;
  uniform vec4 trim;
  uniform vec3 emissive;
  void main(){
    vec4 base=texture(plate,trim.xy+trim.zw*st);
    if(base.a<.4)discard;
    vec3 delta=p-cameraPosition;
    vec3 watch=normalize(delta);
    vec3 q=texture(grainMap,st*.719).rgb;
    vec3 a=texture(grainMap,st*vec2(2.941,2.251)+.033*q.gb).rgb;
    vec3 normal=normalize(n+.077*wear*(vec3(a.rb,q.g)-.5));
    vec2 d=min(st,1.-st);
    float edge=1.-smoothstep(.0,.083,min(d.x,d.y));
    float border=1.-.22*edge;
    float tear=1.-smoothstep(.098,.318,.67*q.r+.33*a.b);
    float dull=1.+.52*wear*(a.r-.5)+.317*wear*(q.g-.5)-.42*tear*wear;
    float highlight=1.-.17*smoothstep(.0,.621,abs(st.x-.47));
    vec3 light=vec3(1.,.928,.757)*lamp*border*highlight+skyGain*.097;
    if(flashOn>.5){
      vec3 beam=p-flashOrigin;
      float cone=smoothstep(flashCone.x,flashCone.y,dot(flashDir,normalize(beam)));
      light+=min(vec3(.681),flashColour/(1.+dot(beam,beam))*.176)*cone*max(.0,dot(normal,-watch));
    }
    float fresnel=pow5(1.-saturate(dot(normal,-watch)));
    gl_FragColor=vec4(base.rgb*(dull*light+emissive)+light*(.0035+.064*fresnel),1.);
  }
`

export function paper(w,h,draw){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const c=canvas.getContext('2d')
  draw(c,w,h)
  const t=new T.CanvasTexture(canvas)
  t.anisotropy=4
  t.colorSpace=T.SRGBColorSpace
  return t
}
export function stain(c,w,h,seed=81,amount=1){
  const r=random(seed)
  c.save()
  for(let j=0;j<41;j++){
    const x=r(-.1,1.1)*w,y=r(-.1,1.1)*h,radius=r(.017,.33)*h
    const grad=c.createRadialGradient(x,y,0,x,y,radius)
    const intensity=r(.011,.076)*amount
    grad.addColorStop(0,`rgba(61,29,9,${intensity})`)
    grad.addColorStop(.845,`rgba(94,49,16,${intensity*1.56})`)
    grad.addColorStop(1,'rgba(62,30,14,0)')
    c.fillStyle=grad
    c.fillRect(x-radius,y-radius,2*radius,2*radius)
  }
  const ink=c.getImageData(0,0,w,h)
  for(let i=0;i<ink.data.length;i+=4){
    const gain=amount*(r(-12,12)+r(-7,7)+(r()>.996?-r(5,46):0))
    for(let k=0;k<3;k++)ink.data[i+k]+=gain
  }
  c.putImageData(ink,0,0)
  c.restore()
}
export function letter(c,text,x,y,font,fill='#211b16',align='center',limit){
  c.font=font
  c.fillStyle=fill
  c.textAlign=align
  c.textBaseline='middle'
  if(limit)c.fillText(text,x,y,limit)
  else c.fillText(text,x,y)
}
export function lettering(text,{paper:base='#dbd0b1',ink='#31211a',font='bold 54px Georgia,serif',width=512,height=96,frame=false}={}){
  return paper(width,height,(c,w,h)=>{
    c.fillStyle=base
    c.fillRect(0,0,w,h)
    if(frame){
      c.strokeStyle=ink;c.lineWidth=2.3
      c.strokeRect(6,6,w-12,h-12)
    }
    letter(c,text,w/2,h*.524,font,ink,'center',w*.91)
    stain(c,w,h)
  })
}
export function plaque(view,group,where,width,height,texture,light=.43,wear=1){
  const material=new T.ShaderMaterial({
    vertexShader,fragmentShader,
    uniforms:{...view.u,plate:{value:texture},lamp:{value:light},wear:{value:wear},
      trim:{value:new T.Vector4(0,0,1,1)},emissive:{value:new T.Vector3()}},
  })
  const mesh=new T.Mesh(new T.PlaneGeometry(width,height),material)
  mesh.position.fromArray(where)
  group.add(mesh)
  return mesh
}
