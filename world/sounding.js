// The adult banks away through the cut. The calf follows on the sheltered
// side at a separate cadence. Integrate a chain of half-metre vertebrae
// from the centre of mass so the flukes cannot stretch away from the back.
import {clamp,unit,plus,scale,cross,add,mix} from './build.js'
import {tide} from './channel.js'

export const boneCount=19
export const cycle=73.4
export const breathAt=[2.776,4.387]
export const ease=(a,b,q)=>{
  const t=clamp((q-a)/(b-a))
  return t*t*(3-2*t)
}
const turn=[
  // Seconds, easting, height relative to water, northing, heading, pitch.
  [-2,-149.65,-5.37,-176.19,.053,.259],
  [0,-145.48,-3.913,-176.462,.079,.336],
  [1.68,-142.063,-1.742,-176.724,.061,.271],
  [3.38,-138.361,-.586,-176.89,.037,.112],
  [4.701,-135.401,-.748,-176.97,.063,-.059],
  [6.248,-132.193,-.812,-177.352,.202,-.044],
  [7.669,-129.207,-.949,-178.149,.397,-.183],
  [8.834,-127.197,-1.537,-179.244,.616,-.521],
  [10.047,-125.745,-2.864,-180.677,.932,-.93],
  [11.262,-125.104,-4.496,-182.203,1.228,-1.226],
  [12.792,-124.753,-7.56,-183.31,1.36,-1.37],
  [14.781,-124.639,-11.39,-183.878,1.375,-1.347],
  [17.78,-124.398,-16.54,-185.488,1.338,-1.161],
]
function track(clock){
  let i=1
  while(i<turn.length-1&&clock>turn[i][0])i++
  const a=turn[i-1],b=turn[i],d=b[0]-a[0]
  const p=turn[Math.max(0,i-2)],q=turn[Math.min(turn.length-1,i+1)]
  const t=clamp((clock-a[0])/d),s=1-t
  const u=d*t*s*s/(b[0]-p[0]),v=d*t*t*s/(q[0]-a[0])
  return a.slice(1).map((y,j)=>{
    const k=j+1
    const z=b[k]
    return y*s*s*(1+2*t)+z*t*t*(1+2*s)+u*(z-p[k])-v*(q[k]-y)
  })
}

// A zero in range.bin marks a depth below the lower limit of the vertical
// range of the survey chart. Near the field station extend the measured
// bank profile down into the actual channel instead of capping it at 9 m.
export function bankHeight(x,z,height){
  if(x<=-163||x>=-91||z>=-162||z<=-215||height>=-1.89)return height
  const shape=ease(-163,-150,x)*ease(-91,-112,x)*ease(-162,-171,z)*ease(-215,-193,z)
  return height-23.813*shape*ease(-1.89,-4.212,height)
}
function axis(yaw,pitch,roll){
  const a=Math.cos(yaw),b=Math.sin(yaw),c=Math.cos(pitch)
  const forward=[a*c,Math.sin(pitch),-b*c]
  const z=[b,0,a],up=cross(z,forward)
  const dorsal=add(scale(up,Math.cos(roll)),z,Math.sin(roll))
  return {forward,dorsal,side:cross(forward,dorsal)}
}
function joint(s,clock,heading,incline,beating,young){
  const aft=clamp(.103*(1.5-s))
  const tip=ease(-4.075,-7.481,s)
  const phase=clock*(young?2.746:1.603)+s*.611
  const pulse=(.042+.291*aft*aft)*beating
  // A wave travels from the thorax into the peduncle, followed by
  // rotation at the wrist of the fluke and a short glide into the dive.
  const turn=ease(6.04,9.64,clock)*(1-ease(10.12,12.3,clock))
  const yaw=heading-turn*.294*aft+.049*aft*Math.sin(clock*.981+.316*s)
  const back=ease(7.112,9.217,clock)*(1-ease(9.313,11.561,clock))
  const droop=beating*(.129+.388*aft)*aft
  const wrist=tip*(-.611*ease(8.73,10.82,clock)+.461*ease(11.112,13.84,clock))
  const arch=back*(.649*aft+.461*tip)-.166*aft*ease(9.72,11.661,clock)
  const pitch=incline+pulse*Math.sin(phase)+droop+arch+wrist
  const roll=(young?-.146:.092)*Math.sin(clock*.968+.239*s)+turn*(young?.23:.281)-.243*tip*back
  return axis(yaw,pitch,roll)
}
function poseRow(array,start,bone,s,k){
  const {forward:a,dorsal:b,side:c,centre:p}=bone
  const q=add(p,a,-s*k)
  array.set([a[0]*k,a[1]*k,a[2]*k,0,b[0]*k,b[1]*k,b[2]*k,0,
    c[0]*k,c[1]*k,c[2]*k,0,q[0],q[1],q[2],1],start)
}

export const mouth=[1.952,1.439,0]
export function sounding(time,young=false,wave=()=>tide,out=new Float32Array(16*boneCount)){
  const size=young?.461:1
  const delay=young?time<6?1.611:1.611-.572*ease(6,11,time):0
  const clock=time-delay
  const [x,h,z,yaw,pitch]=track(clock)
  const gap=young?6.173:0
  const centre=[x+gap*Math.sin(yaw*.764)+(young?.841:0),0,z+gap*Math.cos(yaw*.764)]
  const [u,,v]=centre
  const displacement=.52*wave(u,v,time)+.29*wave(u+2.24*size,v,time)+.19*wave(u-2.18*size,v,time)
  centre[1]=displacement+h*size-(young?.112*(1+Math.sin(clock*1.938)):0)
  const beating=1-ease(6.114,9.06,clock)
  const bones=Array.from({length:boneCount},(_,i)=>joint(1.5-i*.5,clock,yaw,pitch,beating,young))
  bones[3].centre=centre
  const join=(i,j)=>{
    const a=bones[j],b=bones[i]
    const mid=unit(plus(a.forward,b.forward))
    b.centre=add(a.centre,mid,.5*(j-i)*size)
  }
  for(let i=2;i>=0;i--)join(i,i+1)
  for(let i=4;i<boneCount;i++)join(i,i-1)
  for(let i=0;i<boneCount;i++)poseRow(out,i*16,bones[i],1.5-i*.5,size)
  const stroke=Math.sin(clock*(young?2.719:1.273))
  return {matrices:out,centre,yaw,clock,size,young,
    fins:[.413+.173*stroke+.174*beating,.386+.154*Math.sin(clock*1.174+1.371)+.143*beating]}
}
export function place(pose,point,paddle=0){
  let [x,y,z]=point
  if(paddle){
    const s=Math.sign(paddle)
    const t=s*pose.fins[s<0?0:1]*Math.abs(paddle)
    const a=y+.382,b=z-s*1.197
    y=a*Math.cos(t)-b*Math.sin(t)-.382
    z=a*Math.sin(t)+b*Math.cos(t)+s*1.197
  }
  const a=pose.matrices
  const at=paddle?1.13:clamp(3-x*2,0,boneCount-1)
  const apply=k=>[0,1,2].map(j=>{
    const i=k*16+j
    return x*a[i]+y*a[i+4]+z*a[i+8]+a[i+12]
  })
  return mix(apply(Math.floor(at)),apply(Math.ceil(at)),at%1)
}
