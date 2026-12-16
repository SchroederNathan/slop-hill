import {tide} from './channel.js'
import {clamp} from './build.js'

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
