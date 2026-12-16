// The browser supplies the survey and an occasional next doorway. The
// simulation decides what each visitor knows and where it wants to go.
export const castNames=['Clerk','Creel','Toller']
export const act={swing:256,guard:512,watch:1024,hold:2048,gentle:4096,severe:8192,quiet:16384,shelter:32768}
// Stay with the apparatus to listen safely. A carbon copy from the
// exchange book can be played while walking but grants no refuge.
export function listeningHere(f,origin){
  return !!origin&&(f[0]-origin[0])**2+(f[1]-origin[1])**2+(f[2]-origin[2])**2<2.21**2
}
export const results=['','graze','contact','down','wall','miss','spent']
export const notices=['','notice','reach','miss','hurt','drop','stir','rise','contact']
export function register(game,actors,shelters){
  if(actors.length>64)throw Error('Too many visitors in the survey')
  for(const {kind,here,end=here,yaw=0,scale=1,requires=0,ban=0} of actors){
    const k=castNames.indexOf(kind)
    if(k<0||!Number.isFinite(scale)||scale<.7||scale>1.32||![...here,...end,yaw].every(Number.isFinite))
      throw Error('Invalid visitor '+kind)
    game.resident(k,...here,...end,yaw,scale,requires,ban)
  }
  for(const {point,radius,requires=0} of shelters)game.haven(...point,radius,requires)
}

// The town has many residents outside hearing distance. Keep their last
// snapshot only while every word of Exact's record stays identical.
// Cache immutable records separately from the frames kept by the player.
export function visitorCache(count){
  return {bits:new Uint32Array((count+1)*32),entries:new Array(count)}
}
export function readPulse(game,count,cache){
  const addr=game.pulse()
  const f=new Float32Array(game.memory.buffer,addr,(count+1)*32)
  if(f[0]!==count)throw Error('The exchange has lost count')
  const pulse={health:f[1],energy:f[2],ready:f[3],guard:f[4],inspect:f[5],hand:f[6],
    strike:f[7],weight:f[8],reach:f[9],contact:results[f[10]],contactSerial:f[11],
    swingSerial:f[12],shock:f[13],side:f[14],impactType:f[15],impactSerial:f[16],
    pause:f[17],death:f[18],danger:f[19],safe:!!f[20],effort:f[21],loss:f[22],
    target:f[23],mercy:f[24],spent:!!f[25],braced:f[26],pushX:f[27],pushZ:f[28],glance:f[29],approach:f[30],visitors:[]}
  const words=cache&&new Uint32Array(f.buffer,addr,f.length)
  for(let k=32;k<f.length;k+=32){
    const slot=k/32-1
    const quiet=cache&&!f[k+24]
    if(quiet&&cache.entries[slot]){
      let i=k
      while(i<k+32&&words[i]===cache.bits[i])i++
      if(i===k+32){
        pulse.visitors.push(cache.entries[slot])
        continue
      }
    }
    const id=f[k]
    const resident={id,kind:castNames[f[k+1]],x:f[k+2],y:f[k+3],z:f[k+4],yaw:f[k+5],
      scale:f[k+6],seed:id*1.341,attention:f[k+7],gaze:f[k+8],pitch:f[k+9],strike:f[k+10],hand:f[k+11],
      hurt:f[k+12],side:f[k+13],down:f[k+14],stun:f[k+15],cry:f[k+16],still:f[k+17],
      notice:notices[f[k+18]],serial:f[k+19],memory:f[k+20],
      goal:[f[k+21],f[k+22],f[k+23]],awake:!!f[k+24],seen:!!f[k+25],heard:!!f[k+26],
      route:f[k+27],stuck:f[k+28],enabled:!!f[k+29],sleep:f[k+30],resistance:f[k+31]}
    if(quiet){
      Object.freeze(resident.goal)
      cache.entries[slot]=Object.freeze(resident)
      for(let i=k;i<k+32;i++)cache.bits[i]=words[i]
    }
    pulse.visitors.push(resident)
  }
  return pulse
}

const flat=(p,q)=>Math.hypot(p[0]-q[0],p[2]-q[2])
const reached=(p,q,d)=>Math.abs(p[1]-q[1])<.52&&flat(p,q)<d
export class Usher {
  constructor(harbour){
    this.harbour=harbour
    this.next=new Map()
    this.floor=(x,y,z)=>harbour.nearest([x,y,z],.514)?.p[1]??y
  }
  reset(){this.next.clear()}
  point(a,t){
    const start=[a.x,a.y,a.z],end=a.goal
    if(reached(start,end,.31)||a.down>.1||a.still>.1||a.strike>.1)return null
    if(a.seen&&reached(start,end,2.2))return null
    let plan=this.next.get(a.id)
    const map=this.harbour
    if(!plan||t>=plan.time||!reached(end,plan.goal,.563)||a.stuck===15||a.route===0&&!plan.direct){
      const from=map.nearest(start,1.27),to=map.nearest(end,1.81)
      const direct=!from||!to||map.visible(from,to)
      const path=direct?null:map.path(start,end)
      plan={direct,path,goal:end,index:1,time:t+(a.memory?.75:2.12)}
      this.next.set(a.id,plan)
    }
    const {path}=plan
    if(!path)return null
    while(plan.index<path.length-1&&reached(start,path[plan.index].p,.182))plan.index++
    return path[plan.index]?.p
  }
  tell(sim,f){
    const pulse=f.pulse
    if(!pulse)return
    const t=f[17]
    for(const a of pulse.visitors){
      if(!a.enabled||!a.awake||a.route>17&&a.stuck<15)continue
      const target=this.point(a,t)
      if(target)sim.direct(a.id,...target)
    }
  }
}
