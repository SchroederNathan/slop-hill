import {random,sub,add,scale,clamp,TAU} from './build.js'
import {sounding,place,breathAt,mouth} from './sounding.js'
import {flukeEdge} from './humpback.js'
import {sampleWave} from './waves.js'

// Crossings start at different wave phases. Both the live worker and
// immediate camera cuts must sample the same absolute game clock.
export function crossingSpray(start,small){
  const data=spindrift((x,z,t)=>sampleWave(x,z,start+t),small)
  const Index=data.root.length/3>=65535?Uint32Array:Uint16Array
  for(const key in data)data[key]=key==='triangles'?new Index(data[key]):new Float32Array(data[key])
  return data
}

// Evaluate launch positions once per crossing, on the same deforming
// skeleton used by the vertex shader. Coordinates remain in world space
// once a droplet detaches, even while the fluke rotates underneath it.
export function spindrift(sample,small=false){
  const jets=[],shape=[],seeds=[]
  const root=[],motion=[],runoff=[],triangles=[]
  const step=1/38
  const rng=random(941763)
  const drops=(p,t,v,drag,r,alpha,lifetime,soft)=>{
    jets.push(...p,t)
    shape.push(...v,drag)
    seeds.push(r,alpha,lifetime,soft)
  }
  const times=small?.54:1
  for(let i=0;i<2;i++){
    const start=breathAt[i]
    const size=i?.548:1
    const k=Math.sqrt(size)
    const poses=new Map()
    const at=t=>{
      const id=Math.round(t/step)
      if(!poses.has(id))poses.set(id,sounding(id*step,!!i,sample))
      return poses.get(id)
    }
    // Two jets expand and merge, with a fast ballistic core and slower
    // mist which drifts downwind long after the exhalation has stopped.
    for(let j=0;j<times*(i?2060:3910);j++){
      const u=rng()**1.36,t=start+u*.647*k
      const side=j%2?1:-1
      const p=place(at(t),[mouth[0]+rng(-.122,.099),mouth[1],side*rng(.075,.144)])
      const mist=j%11===0
      const force=k*(1-.61*u)
      const a=rng(0,TAU),width=rng(.143,1.843)
      const radial=width*force*(mist?2.218:1)
      const vx=1.721*size+Math.cos(a)*radial-1.493*force
      const vy=force*(mist?rng(12.61,17.34):rng(4.49,12.37))
      const vz=side*.649*force+Math.sin(a)*radial
      const drag=mist?rng(3.43,5.27):rng(.824,2.512)
      drops(p,t,[vx,vy,vz],drag,size*(mist?rng(.073,.233):rng(.0021,.0143)),
        (mist?rng(.037,.126):rng(.223,.736))/Math.sqrt(times),k*(mist?rng(1.654,3.467):rng(.89,2.125)),mist?rng(.19,1):0)
    }
    // Bow spray travels outwards from the wet back.
    for(let j=0;j<times*(i?1950:3600);j++){
      const t=rng(1.69,8.79)+i*1.43,pose=at(t)
      const side=j%2?-1:1
      const x=rng(.513,4.717)-Math.max(0,pose.clock-4.61)*1.448
      const z=side*(1.378-.047*Math.abs(x))*rng(.827,1.103)
      const p=place(pose,[x,0,z])
      p[1]=sample(p[0],p[2],t)+rng(-.069,.093)
      const v=[rng(1.076,2.591)*size,rng(.617,2.146)*k,rng(.681,1.819)*side*k]
      drops(p,t,v,1.02,size*rng(.0033,.017),rng(.261,.736),.652*k,0)
    }
    // The same edge feeds an initially continuous sheet and individual
    // droplets after breakup. Each row has its own emission time.
    const columns=small?52:88
    const edge=Array.from({length:columns+1},(_,j)=>flukeEdge(j/columns*2-1))
    let prev
    for(let j=0;j<=146;j++){
      const t=(i?10.08:9.043)+j*step
      const pose=at(t)
      const row=edge.map(q=>place(pose,q))
      if(prev)for(const [col,p] of row.entries()){
        const u=col/columns
        const v=scale(sub(p,prev[col]),1/step)
        const contact=sample(p[0],p[2],t)
        const gap=p[1]-contact
        const strength=clamp((gap+.083)/.356)*clamp((13.195-pose.clock)/1.787)
        const n=root.length/3
        root.push(...p)
        motion.push(v[0]*.517,Math.min(-.183,v[1]*.122)-.275,v[2]*.517,t)
        runoff.push(u*6.07,strength,size)
        if(j>1&&col>0){
          const count=columns+1
          triangles.push(n-1-count,n-count,n-1,n-1,n-count,n)
        }
        if(rng()>.794*times*strength)continue
        const q=add(p,[rng(-.022,.022),-.012,rng(-.022,.022)],1)
        const velocity=[v[0]*.42+rng(-.427,.472),Math.min(.27,v[1]*.22)+rng(-.86,.161),v[2]*.36+rng(-.28,.776)]
        drops(q,t+rng(-.013,.013),velocity,rng(.136,.824),size*rng(.0027,.0141),rng(.171,.836),rng(.63,1.381)*k,0)
        if(j<50&&gap>.016&&gap<1.46){
          for(let q=0;q<3;q++){
            const base=[p[0],contact+rng(-.039,.147),p[2]]
            drops(base,t,[rng(-1.6,1.71),rng(.937,3.28)*k,rng(-1.32,1.716)],1.44,
              size*rng(.004,.016),rng(.427,.841),.837*k,0)
          }
        }
      }
      prev=row
    }
  }
  return {jets,shape,seeds,root,motion,runoff,triangles}
}
