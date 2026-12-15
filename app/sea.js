import * as T from 'three'
import {oceanSpectrum} from './fft.js'
import {patch} from '../world/spectrum.js'
import {crest,span,wake,soundings} from '../world/flood.js'
import {tide} from '../world/channel.js'
import {clamp} from '../world/build.js'
import surface from './shaders/sea.frag?raw'
import swell from './shaders/swell.glsl?raw'
import wavesVertex from './shaders/sea.vert?raw'
import common from './shaders/common.glsl?raw'

const waves=[[.195,.981,32.63,.237,1.73],[-.447,.894,21.29,.143,6.02],
  [.829,.559,11.64,.072,2.06],[-.935,.355,6.61,.048,.27]]
export function sampleWave(x,z,t,point){
  const bar=clamp((-z-106)/45)
  const energy=.57+.43*bar*bar*(3-2*bar)
  let y=tide
  if(point)point.set(x,0,z)
  for(const [dx,dz,length,amp,phase] of waves){
    const k=Math.PI*2/length
    const theta=k*(dx*x+dz*z)-Math.sqrt(9.81*k)*t+phase
    y+=amp*energy*Math.cos(theta)
    if(point){
      const side=amp*energy*.67*Math.sin(theta)
      point.x-=dx*side
      point.z-=dz*side
    }
  }
  if(point)point.y=y-tide
  return y
}
export function ocean(view,blocks){
  const u=view.u,grid=view.mobile?124:220
  const spectrum=oceanSpectrum(view)
  u.inundation={value:view.dummy}
  u.lanterns={value:view.dummy}
  u.sheet={value:new T.Vector3()}
  u.highWater={value:0}
  u.immersed={value:0}
  u.swell={value:spectrum?.height||view.dummy}
  u.slopes={value:spectrum?.slope||view.dummy}
  u.tileOrigin={value:new T.Vector2()}
  u.headingSpeed={value:new T.Vector3()}
  u.tide={value:tide}
  u.mirrorPlane={value:0}
  const material=new T.ShaderMaterial({
    vertexShader:swell+wavesVertex,fragmentShader:common+surface,uniforms:u,
    side:T.DoubleSide,defines:{PATCH:patch,EXTENT:span.toFixed(1),BREAK:wake.toFixed(2),...(spectrum?{SPECTRUM:1}:{})}
  })
  const sea=new T.Mesh(new T.PlaneGeometry(2,2,grid,grid),material)
  sea.frustumCulled=false
  sea.renderOrder=91
  const boat=view.ferry=new T.Mesh(view.launchHull,view.solids)
  // The ferry moves every frame. Keep its wake and its occluder out
  // of the cached city shadow maps.
  boat.layers.enable(2)
  view.add(boat,0,false)
  view.add(sea,0,false)
  view.waterSurface=sea
  view.updateSea=(p,dir,t)=>{
    const flood=!!view.highWater
    if(flood&&u.inundation.value===view.dummy){
      const n=view.mobile?1024:2048
      const chart=new T.DataTexture(soundings(blocks,n),n,n,T.RedFormat,T.UnsignedByteType)
      chart.minFilter=chart.magFilter=T.LinearFilter
      chart.needsUpdate=true
      u.inundation.value=chart
    }
    u.tide.value=flood?crest:tide
    u.highWater.value=flood?crest:0
    u.immersed.value=+(flood&&p.y<crest)
    boat.visible=!flood
    if(flood){
      u.mirrorPlane.value=crest
      u.tileOrigin.value.set(p.x,p.z)
      u.headingSpeed.value.set(0,0,0)
      u.boatPosition.value.set(1e5,0,1e5)
      sea.visible=true
      spectrum?.update(t)
      return
    }
    const {x,z,heading,speed}=view.boat
    const yaw=heading+.024*Math.sin(t*.56)*clamp(1-speed/3)
    const a=Math.sin(yaw),b=Math.cos(yaw)
    const fore=sampleWave(x+3.84*a,z+3.84*b,t)
    const aft=sampleWave(x-3.84*a,z-3.84*b,t)
    const port=sampleWave(x-1.78*b,z+1.78*a,t)
    const starboard=sampleWave(x+1.78*b,z-1.78*a,t)
    const lift=sampleWave(x,z,t)
    boat.position.set(x,(lift*2+fore+aft+port+starboard)/6,z)
    boat.rotation.set((aft-fore)/7.68-speed*.003,yaw,(starboard-port)/3.56,'YXZ')
    u.boatPosition.value.copy(boat.position)
    u.headingSpeed.value.set(a,b,speed)
    u.tileOrigin.value.set(p.x,Math.min(-80,p.z))
    const outside=Math.max(Math.abs(p.x)-130,p.z-130,-p.z-65)
    const look=clamp((outside+(p.y>4&&dir.z<-.31?24:0))/12)
    u.mirrorPlane.value=tide*look*look*(3-2*look)
    sea.visible=outside>-32||p.y>6.3
    if(sea.visible)spectrum?.update(t)
  }
}
