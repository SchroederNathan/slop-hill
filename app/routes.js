// A walkable rectangle has a single height band. A portal on its boundary
// represents every point at which the next floor is a reachable step.
const cell=5,side=72
const bucket=(x,z)=>Math.floor(x/cell)+34+side*(Math.floor(z/cell)+36)
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v))
const sq=x=>x*x
const epsilon=.000001

export class Harbour {
  constructor(buffer){
    const data=buffer instanceof Uint16Array?buffer:new Uint16Array(buffer)
    if(data[0]!==0x574c||(data[1]!==1&&data[1]!==2))throw Error('Unknown harbour survey')
    const [, ,precision,west,north]=data,unit=1/precision
    const n=data[5]+data[6]*65536,m=data[7]+data[8]*65536
    const end=10+5*(n-1)+4*m
    const goals=data[1]===2?data[9]:0
    const stride=this.stride=Math.ceil(goals/16)
    if(!m||end+goals*2+stride*(2*m+1)!==data.length)throw Error('Incomplete harbour survey')
    this.destinations=new Map()
    for(let i=0;i<goals;i++){
      const pos=end+2*i
      this.destinations.set(data[pos]+data[pos+1]*65536,i)
    }
    this.exits=data.slice(end+goals*2)
    const regions=this.regions=[null]
    this.bins=Array.from({length:side*side},()=>[])
    let p=10
    for(let i=1;i<n;i++){
      const l=(data[p++]-.5)*unit-west,t=(data[p++]-.5)*unit-north
      const r=l+data[p++]*unit,b=t+data[p++]*unit
      const x=(l+r)*.5,y=(data[p++]-1000)*.01,z=(t+b)*.5
      regions[i]={l,r,t,b,x,y,z}
      this.bins[bucket(x,z)].push(i)
    }
    const size=m*2+1
    this.head=new Uint32Array(n)
    this.next=new Uint32Array(size)
    this.to=new Uint32Array(size)
    this.axis=new Uint8Array(size)
    this.lo=new Float32Array(size)
    this.hi=new Float32Array(size)
    this.at=new Float32Array(size)
    this.cost=new Float32Array(size)
    for(let i=1;i<size;i+=2){
      const left=data[p++],right=data[p++],width=data[p++],hi=data[p++]
      const a=left+((hi&255)<<16),b=right+((hi>>>8)<<16)
      const v=regions[a],w=regions[b]
      const axis=width>>>10
      const x=axis?v.l:v.t
      const u0=x+(width&31)*unit,u1=x+((width>>>5)&31)*unit
      const k=axis?v.b:v.r
      const du=v.x-w.x,dv=v.z-w.z,dw=v.y-w.y
      const cost=Math.sqrt(du*du+dv*dv+dw*dw)+.052+.065/(.11+u1-u0)+.32*Math.abs(dw)
      this.link(i,a,b,axis,u0,u1,k,cost)
      this.link(i+1,b,a,axis+2,u0,u1,k,cost)
    }
    this.dist=new Float64Array(n)
    this.prev=new Uint32Array(n)
    this.closed=new Uint8Array(n)
    this.indices=new Uint32Array(n)
    this.heap=new Uint32Array(n)
    this.rank=new Float64Array(n)
  }
  link(i,a,b,axis,lo,hi,at,cost){
    this.next[i]=this.head[a];this.head[a]=i
    this.to[i]=b;this.axis[i]=axis;this.lo[i]=lo;this.hi[i]=hi;this.at[i]=at;this.cost[i]=cost
  }
  // Work in 3D even next to a stairwell. Do not select the ceiling simply
  // because the horizontal projection of the room beneath is closer.
  nearest(p,limit=5){
    const [x,y,z]=p,k=bucket(x,z)
    let best=limit*limit,id=0,px=0,pz=0
    const bins=Math.ceil((limit+2.2)/cell)
    for(let dz=-bins;dz<=bins;dz++)for(let dx=-bins;dx<=bins;dx++){
      const items=this.bins[k+dz*side+dx]
      if(!items)continue
      for(let i of items){
        const v=this.regions[i]
        const qx=clamp(x,v.l,v.r),qz=clamp(z,v.t,v.b)
        const distance=sq(x-qx)+sq(z-qz)+1.744*sq(y-v.y)
        if(distance<best){
          id=i;px=qx;pz=qz
          best=distance
          if(distance<epsilon)return {id,p:[x,v.y,z],distance:0}
        }
      }
    }
    if(!id)return null
    return {id,p:[px,this.regions[id].y,pz],distance:Math.sqrt(best)}
  }
  // A binary heap with one live entry per region. Reuse the arrays when a
  // player leaves the plotted course or tracks a different landmark.
  add(id,priority){
    const {heap,rank,indices}=this
    let k=indices[id]||++this.size
    while(k>1){
      const parent=k>>>1,above=heap[parent]
      if(rank[above]<=priority)break
      heap[k]=above
      indices[above]=k
      k=parent
    }
    heap[k]=id
    indices[id]=k
    rank[id]=priority
  }
  pop(){
    const {heap,rank,indices}=this,root=heap[1],last=heap[this.size--]
    indices[root]=0
    if(!this.size)return root
    let k=1
    while(2*k<=this.size){
      let child=2*k
      if(child<this.size&&rank[heap[child+1]]<rank[heap[child]])child++
      const next=heap[child]
      if(rank[next]>=rank[last])break
      heap[k]=next
      indices[next]=k
      k=child
    }
    heap[k]=last
    indices[last]=k
    return root
  }
  corridor(start,end){
    const {dist,closed,indices,regions,prev,head,next,cost,to}=this
    const target=regions[end]
    // For a fixed destination, keep only exits on a shortest path.
    // Ties still enter the original heap in their original order.
    // Arbitrary goals (including moving players) use the whole graph.
    const slot=this.destinations.get(end),stride=this.stride,exits=this.exits
    const pick=slot===undefined?0:1<<(slot&15),word=slot>>>4
    dist.fill(Infinity)
    closed.fill(0)
    indices.fill(0)
    this.size=0
    dist[start]=0
    this.add(start,0)
    while(this.size){
      const a=this.pop()
      if(a===end){
        const chain=[]
        for(let k=end;k!==start;){
          const j=prev[k]
          chain.push(j)
          k=to[j%2?j+1:j-1]
        }
        chain.reverse()
        return chain
      }
      closed[a]=1
      for(let j=head[a];j;j=next[j]){
        if(pick&&!(exits[j*stride+word]&pick))continue
        const b=to[j]
        if(closed[b])continue
        const c=dist[a]+cost[j]
        if(c>=dist[b])continue
        prev[b]=j
        dist[b]=c
        const t=regions[b]
        const estimate=Math.sqrt(sq(t.x-target.x)+sq(t.z-target.z)+sq(t.y-target.y))
        this.add(b,c+estimate)
      }
    }
    return null
  }
  // Follow a segment through the actual sequence of connected floor edges.
  // The final storey matters even if the two ends coincide in plan view.
  visible(from,end){
    let id=from.id
    if(id===end.id)return true
    const {head,next,axis,to,lo,hi,regions}=this
    const a=regions[id],b=regions[end.id]
    const x=clamp(from.p[0],a.l+.0007,a.r-.0007)
    const z=clamp(from.p[2],a.t+.0007,a.b-.0007)
    const u=clamp(end.p[0],b.l+.0007,b.r-.0007)-x
    const v=clamp(end.p[2],b.t+.0007,b.b-.0007)-z
    const sx=u>0?0:2,sz=v>0?1:3
    let t=-epsilon
    for(let count=0;count<512;count++){
      const r=regions[id]
      const tx=u===0?Infinity:((sx?r.l:r.r)-x)/u
      const tz=v===0?Infinity:((sz===1?r.b:r.t)-z)/v
      const k=tx<tz?sx:sz
      const w=Math.min(tx,tz)
      if(w<t-epsilon||w>1+epsilon)return false
      const p=tx<tz?z+v*w:x+u*w
      let found=0
      for(let j=head[id];j;j=next[j]){
        if(axis[j]===k&&p>lo[j]+.00001&&p<hi[j]-.00001){
          found=to[j]
          break
        }
      }
      if(!found)return false
      if(found===end.id)return true
      id=found
      t=w
    }
    return false
  }
  across(j){
    const id=this.to[j],dir=this.axis[j]
    const near=this.at[j]+(dir<2?.012:-.012)
    const mid=(this.lo[j]+this.hi[j])*.5,y=this.regions[id].y
    return {id,p:dir%2?[mid,y,near]:[near,y,mid]}
  }
  path(origin,target){
    const begin=this.nearest(origin,7),end=this.nearest(target,4)
    if(!begin||!end)return null
    const portals=this.corridor(begin.id,end.id)
    if(!portals)return null
    const result=[begin]
    const raw=[begin,...portals.map(j=>this.across(j)),end]
    // Skip as many intermediate cells as the line through their real doors
    // permits. A cap avoids quadratic work on very long, winding stairs.
    for(let i=0;i<raw.length-1;){
      let k=Math.min(i+168,raw.length-1)
      while(k>i+1&&!this.visible(raw[i],raw[k]))k--
      result.push(raw[k])
      i=k
    }
    return result
  }
}
export const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])


// Keep the simpler survey for engines without streaming decompression
// and as a fallback if the compressed response was interrupted.
export async function loadHarbour(request=fetch){
  if(typeof DecompressionStream==='function'){
    try{
      const r=await request('/bearings.bin')
      if(r.ok){
        const stream=r.body.pipeThrough(new DecompressionStream('gzip'))
        return new Harbour(await new Response(stream).arrayBuffer())
      }
    }catch{}
  }
  return new Harbour(await (await request('/trails.bin')).arrayBuffer())
}
