// The Orpheum projector is a single scan. Isolate each flange from the
// adjacent strip of film and fixed spindle, even across UV seams. Do this
// once per LOD so the same two axles drive all the shadow and colour passes.
function rig({attributes:{position,normal},index}){
  const p=position.array,n=normal.array
  const group=Int32Array.from({length:position.count},(_,i)=>i)
  const root=i=>group[i]===i?i:group[i]=root(group[i])
  const join=(i,j)=>{group[root(i)]=root(j)}
  const welded=new Map()
  for(let i=0;i<position.count;i++){
    const key=(p[i*3]*8192+p[i*3+1])*8192+p[i*3+2]
    const first=welded.get(key)
    if(first!==undefined)join(i,first)
    else welded.set(key,i)
  }
  const faces=index.array
  for(let i=0;i<faces.length;i+=3){
    join(faces[i],faces[i+1])
    join(faces[i],faces[i+2])
  }
  function spool(y,z,radius,speed){
    // Identify a point on the outer lip, clear of the film and its hub.
    let seed=0,nearest=Infinity
    for(let i=0;i<position.count;i++){
      const d=(p[i*3]+.028)**2+(p[i*3+1]-y)**2+(p[i*3+2]-z-radius)**2
      if(d<nearest){nearest=d;seed=root(i)}
    }
    const encode=x=>Math.max(-127,Math.min(127,Math.round(x)))
    const rest=[]
    for(let i=0;i<position.count;i++)if(root(i)===seed){
      const k=i*3+1
      rest.push(k,p[k]-y,p[k+1]-z,n[k],n[k+1])
    }
    return elapsed=>{
      const c=Math.cos(speed*elapsed),s=Math.sin(speed*elapsed)
      for(let i=0;i<rest.length;i+=5){
        const k=rest[i],a=rest[i+1],b=rest[i+2],u=rest[i+3],v=rest[i+4]
        p[k]=y+a*c-b*s
        p[k+1]=z+b*c+a*s
        n[k]=encode(u*c-v*s)
        n[k+1]=encode(v*c+u*s)
      }
    }
  }
  const supply=spool(.25684,.09912,.0886,-.94)
  const takeUp=spool(.14691,-.1174,-.086,-2.39)
  return elapsed=>{
    supply(elapsed)
    takeUp(elapsed)
    position.needsUpdate=normal.needsUpdate=true
  }
}

export function spools(meshes){
  const levels=meshes.map(mesh=>rig(mesh.geometry))
  let last=0
  return elapsed=>{
    if(elapsed===last)return
    last=elapsed
    for(const move of levels)move(elapsed)
  }
}
