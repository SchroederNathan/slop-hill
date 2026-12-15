import * as T from 'three'
import common from './shaders/common.glsl?raw'
import negative from './shaders/negative.frag?raw'

const negativeV=`
  varying vec2 filmUV;
  void main(){
    filmUV=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`

// Store the 21 monochrome negatives at a byte per pixel. Only the frame in
// the gate occupies texture memory, including in the shaft above the seats.
async function develop(retry){
  const res=await fetch('/studio/west-shore.webp',retry?{cache:'reload'}:undefined)
  if(!res.ok)throw Error('Orpheum reel '+res.status)
  const img=await createImageBitmap(await res.blob())
  try{
    const canvas=document.createElement('canvas')
    const w=canvas.width=img.width/3,h=canvas.height=img.height/7
    if(w<640||w*3!==img.width||h*7!==img.height)throw Error('Incomplete print')
    const ctx=canvas.getContext('2d',{willReadFrequently:true})
    ctx.translate(0,h)
    ctx.scale(1,-1)
    const frames=[]
    for(let i=0;i<21;i++){
      ctx.drawImage(img,(i%3)*w,Math.floor(i/3)*h,w,h,0,0,w,h)
      const colour=ctx.getImageData(0,0,w,h).data
      const red=new Uint8Array(w*h)
      for(let p=0;p<red.length;p++)red[p]=colour[p*4]
      frames.push(red)
      if(i%4===3)await new Promise(resolve=>setTimeout(resolve,0))
    }
    const gate=new T.DataTexture(frames[0],w,h,T.RedFormat)
    gate.generateMipmaps=true
    gate.minFilter=T.LinearMipmapLinearFilter
    gate.magFilter=T.LinearFilter
    gate.anisotropy=2
    gate.needsUpdate=true
    let current=0
    return index=>{
      if(index!==current){
        current=index
        gate.image.data=frames[index]
        gate.needsUpdate=true
      }
      return gate
    }
  }finally{img.close()}
}

export function projector(view,room){
  const {lens,screen,size}=room,u=view.u
  const image={value:view.dummy},glow={value:0},age={value:0}
  const vector=new T.Vector3(...lens)
  Object.assign(u,{
    reelImage:image,reelGlow:glow,reelLamp:{value:vector},reelCentre:{value:new T.Vector3(...screen)},
    reelSize:{value:new T.Vector2(...size)},reelAge:age,reelFlutter:{value:1},
  })
  const surface=new T.Mesh(new T.PlaneGeometry(...size),new T.ShaderMaterial({
    vertexShader:negativeV,fragmentShader:common+negative,uniforms:u,
  }))
  surface.position.fromArray(screen)
  surface.rotation.y=Math.PI*.5
  surface.visible=false
  view.scene.add(surface)
  let roll,retryAt=0,attempts=0
  view.reelStatus='empty'
  view.updateReel=(eye,f,t)=>{
    const inspecting=f.panel?.id===14
    const powered=inspecting||!!(f[12]&(1<<14))
    if(inspecting||!powered)view.reelStart=null
    else if(view.reelStart==null)view.reelStart=t
    const d=eye.distanceToSquared(vector)
    if((inspecting||d<37**2)&&!roll&&performance.now()>=retryAt&&view.reelStatus!=='loading'){
      view.reelStatus='loading'
      develop(attempts++).then(feed=>{roll=feed;view.reelStatus='ready'}).catch(()=>{
        view.reelStatus='retry'
        retryAt=performance.now()+Math.min(5100,270*2**attempts)
      })
    }
    surface.visible=!!(powered&&roll&&d<23**2)
    if(!surface.visible){glow.value=0;view.turnReels?.(0);return}
    const elapsed=Math.max(0,t-(view.reelStart??t))
    const paused=view.reelMemory!=null&&view.reelMemory<14.146
    view.turnReels?.(inspecting||paused?0:elapsed)
    const index=inspecting?f.panel.choice:paused?12:view.gate??(12+Math.floor(elapsed*6))%21
    image.value=roll(index)
    view.reelIndex=index
    u.reelFlutter.value=+!!(view.options.sway&&view.options.flashes)
    age.value=view.options.flashes===false?index/16:t
    glow.value=view.options.flashes===false?1:.966+.034*Math.sin(45*t)
  }
}
