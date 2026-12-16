// The sheltered face of a bollard, a sill, the handrail over the harbour.
// Local +Z is the line along which a bird jumps. +X is the side it banks to.
import {PI,TAU,rot,plus,clamp,random,sub,len} from './build.js'
import {shipOrigin,heading,wallZ} from './channel.js'
import {quay,pierTip} from './wharf.js'
import {towerAt,landing} from './peal.js'
import {parishPoint,heading as parishYaw} from './parish.js'
import {midway} from './midway.js'

const ease=x=>clamp(x)**2*(3-2*clamp(x))
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const near=(p,eye,d)=>Math.abs(p[0]-eye[0])<d&&Math.abs(p[2]-eye[2])<d&&len(sub(p,eye))<d
const range=(w,h)=>[w/2,h/2]
export function colony(){
  const birds=[],r=random(31758)
  function roost(name,p,yaw,[across,off],lift,alert=3.73,carried=false){
    const speed=r(7.182,10.46)
    const id=birds.length
    const loop=Math.PI*Math.sqrt(2*(across*across+off*off))/speed
    const scale=r(.875,1.079)
    birds.push({id,name,p,yaw,across,off,lift,alert,carried,speed,scale,
      wait:r(.08,.631),scaleTime:r(.944,1.091),look:r(-.623,.543),seed:r(0,TAU),
      duration:loop+(carried?0:.91)+(name==='belfry'?2.78:0),phase:carried?r(0,loop):0,at:-Infinity})
  }
  // A rack of containers in the line of sight through the pilot windows.
  for(const [x,z] of [[-3.887,-42.279],[-2.579,-40.261],[-3.456,-38.221],
      [-.764,-41.835],[.514,-39.607],[2.473,-42.136],[3.236,-40.177],[2.319,-38.397]]){
    const side=x>0?1:-1
    roost('hold',plus(shipOrigin,rot([x,16.26,z],heading)),heading+PI-side*r(-.132,.074),
      range(23.49+r(-1.2,1.612),-side*r(16.67,20.63)),r(5.68,8.57),2.812)
  }
  for(const side of [-1,1]){
    for(const z of [-63.06,-66.563,-74.519]){
      roost('bridge',plus(shipOrigin,rot([side*9.86,18.833,z],heading)),heading,
        range(20.446,side*14.063),r(5.89,9.33),2.697)
    }
  }
  // The high windows are open right through the bell tower. A church bell
  // is loud enough to clear the other three sides even if nobody went near.
  for(let i=0;i<4;i++){
    const yaw=PI+i*PI/2
    for(const x of [-.97,.061,1.037]){
      const local=plus(towerAt,rot([x,landing+1.044,4.37],yaw))
      roost('belfry',parishPoint(local),parishYaw+yaw+PI/2,range(r(17,21),-r(9,14)),r(6.3,9.41),2.53)
    }
  }
  for(const x of [-132.56,-126.91,-102.874,-85.48,-83.63,-81.221,-62.629,-56.74,-25.12,-21.661,
      -13.14,-11.487,11.615,13.437,28.844,36.218,68.92,70.76,75.423,91.142]){
    roost('quay',[x,1.117,quay+.051],PI/2,range(r(18,24),r(18.76,24.32)),r(7.91,10.89))
  }
  for(const x of [-88.612,-84.662,-78.719,-56.157,-54.172,-51.13,-46.096,-36.289,-1.257,
      3.219,5.628,11.15,20.234,37.326,39.279,41.775,73.647,77.262]){
    roost('wall',[x,1.298,wallZ-3.589],PI/2,range(r(19.38,27.94),r(22,29)),r(6.74,11.713))
  }
  for(const s of [-1,1])for(const z of [-85.437,-93.772,-102.36]){
    roost('landing',[-2.777+s*2.979,1.188,z],0,range(13.371,s*15.355),r(6,8.4),r(2.314,4.165))
  }
  for(const x of [-4.566,-2.817,-1.491])roost('landing',[x,1.179,pierTip+.184],PI/2,range(12.13,14.38),6.41,2.732)
  for(const x of [102.946,105.13,119.72,122.855,135.78,138.357,141.381,146.432]){
    roost('strand',[x,midway.level+1.117,midway.edge],PI/2,range(20.826,22.315),r(8.74,10.09),3.416)
  }
  // Outside the landing circuit the birds ride the breeze on much wider
  // turns. Vary the phase so only a handful share a patch of sky at a time.
  for(const [x,y,z,count] of [[-31,41,-28,7],[22,34,15,5],[-77,33,66,4],
      [74,43,57,4],[-65,24,-134,8],[41,31,-147,7],[117,47,-81,3]]){
    for(let i=0;i<count;i++){
      const h=r(12,32),a=r(0,TAU)
      roost('air',plus([x,y+r(4,12),z],rot([-h,0,0],a)),a,[r(16,39),h],r(1.77,4.31),0,true)
    }
  }
  return birds
}

// Each circuit starts and ends on the perch, at rest. Integrate the
// acceleration ramp, then differentiate the flight path analytically.
// The bird banks into each turn by atan(lateral acceleration/g).
export function flight(bird,time,out={pos:[0,0,0]}){
  const {p,yaw,across:a,off:b,lift:h,duration,seed,carried}=bird
  const t=carried?(time+bird.phase)%duration:clamp(time,0,duration)
  const edge=Math.min(t,duration-t)
  const ramp=.91
  const u=clamp(edge/ramp)
  const progress=carried?t:edge<ramp?ramp*u*u*u*(1-u*.5):edge-ramp*.5
  const fraction=carried?t/duration:progress/(duration-ramp)
  const theta=TAU*(carried||t<=duration*.5?fraction:1-fraction)
  const s=Math.sin(theta),c=Math.cos(theta)
  const angular=TAU*(carried?1/duration:ease(u)/(duration-ramp))
  // Leave the deep stone reveal before turning past the outside jamb.
  const push=bird.name==='belfry'?-19.34:0
  const vx=b*s+push*.5*Math.cos(theta*.5)
  const ax=b*c-push*.25*Math.sin(theta*.5)
  const length=Math.hypot(a*c,vx)
  const speed=angular*length
  const bank=Math.atan(speed*angular*a*(c*ax+s*vx)/(9.81*length*length))
  const dy=carried?h*c:h*.5*Math.cos(theta*.5)
  const y=carried?h*s+.56*Math.sin(time*.612+seed):
    h*Math.sin(theta*.5)+.961*(1-Math.exp(-3.64*edge))
  const pitch=-Math.atan2(dy,length)*(carried?1:ease(edge/.29))
  const dx=b*(1-c)+push*Math.sin(theta*.5),dz=a*s
  const co=Math.cos(yaw),si=Math.sin(yaw)
  out.pos[0]=p[0]+(dx*co+dz*si)
  out.pos[1]=p[1]+y
  out.pos[2]=p[2]+(dz*co-dx*si)
  out.yaw=yaw+Math.atan2(vx,a*c)
  out.pitch=pitch
  out.roll=-bank
  out.edge=edge
  out.speed=speed
  return out
}

// Separate the wingbeat from the path. The wrist lags on the downstroke
// and flexes during recovery. The last few metres include a braking flare.
export function pose(bird,time,eye,path={pos:[0,0,0]}){
  const {carried,scaleTime,seed,at,p,yaw,look,duration}=bird
  const t=time-at
  const up=carried||t>0&&t<duration
  const next=carried?Infinity:duration-t
  const nearJump=!up&&t<0&&t>-.33
  const walk=nearJump?ease(1+t/.33):0
  if(up)flight(bird,carried?time:t,path)
  else{
    path.pos[0]=p[0];path.pos[1]=p[1];path.pos[2]=p[2]
    path.yaw=yaw
    path.pitch=path.roll=path.speed=path.edge=0
  }
  const edge=carried?Infinity:path.edge
  const spread=up?ease((edge+.059)/.296):0
  const tuck=up?ease(edge/.621):0
  const cycle=carried?time*scaleTime*18.114:up?t*scaleTime*19.451+1.671:0
  const power=up?Math.max(1-ease((edge-1.235)/.817),ease((Math.cos(time*1.237+seed)-.51)/.387)):0
  const effort=power*(carried?.662:.986)
  const rocking=.071*Math.sin(time*1.328+seed)
  const flap=spread*(.196+rocking+effort*(.045+.823*Math.sin(cycle)))
  const tip=spread*(-.24+rocking+.638*effort*Math.min(.41,Math.cos(cycle-.62)))
  const flare=up&&!carried?ease((1.083-next)/.837)*ease(next/.178):0
  const breath=Math.sin(time*2.74+seed)
  const bob=spread*(rocking*.241-.033*effort*Math.sin(cycle-.671))-.048*Math.sin(PI*walk)
  const tilt=path.pitch-.071*spread-.236*flare
  const roll=path.roll+rocking*spread
  let direction=yaw+look,turn=0
  if(up)direction=path.yaw+wrap(direction-path.yaw)*(1-ease(edge/.461))
  if(!carried&&edge<.53&&near(p,eye,9.41)){
    turn=clamp(wrap(Math.atan2(eye[0]-p[0],eye[2]-p[2])-direction),-1.04,1.04)
  }
  const scan=Math.tanh(4*Math.sin(time*.99*scaleTime+seed))*.406+.292*Math.cos(seed+time*1.96)
  const head=(turn?turn+.149*scan:scan)*(1-spread)-.397*roll
  const nod=(1-spread)*(.033*breath+.53*Math.pow(Math.max(0,Math.cos(time*1.81+2*seed)),26))
  path.yaw=direction
  path.pitch=tilt
  path.roll=roll
  path.spread=spread
  path.tuck=tuck
  path.flap=flap
  path.tip=tip
  path.bob=bob
  path.head=head
  path.nod=nod
  path.breath=breath
  return path
}

export function flock(){
  const birds=colony()
  let calls=[]
  function jump(b,t,delay){
    if(b.carried||t-b.at<b.duration+.84)return
    b.at=t+delay
    if(b.id%4===1||b.name==='landing')calls.push(b)
  }
  return {
    birds,
    reset(){
      calls=[]
      for(const b of birds)b.at=-Infinity
    },
    flee(t,kind){
      for(const b of birds){
        if(kind==='bell'?b.name!=='belfry':b.name==='belfry')continue
        const d=kind==='bell'?0:len(sub(b.p,[-37.582,19.101,-45.335]))
        if(d<121)jump(b,t,d/343+b.wait)
      }
    },
    update(t,eye,crouch,pace){
      const caution=crouch>.5?.643:pace>3.7?1.279:1
      for(const b of birds){
        if(b.carried||t<=b.at+b.duration+.84||!near(b.p,eye,b.alert*caution))continue
        jump(b,t,.033+b.wait*.237)
        for(const neighbour of birds){
          if(neighbour.name===b.name&&near(neighbour.p,b.p,5.75))
            jump(neighbour,t,.171+neighbour.wait)
        }
      }
      const heard=[]
      for(let i=calls.length-1;i>=0;i--){
        const b=calls[i]
        if(t<b.at+.142)continue
        if(t-b.at<.63&&near(b.p,eye,58))heard.push(b)
        calls.splice(i,1)
      }
      return heard
    }
  }
}
