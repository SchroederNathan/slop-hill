// Offline walk surface extraction. A column can hold many floors. Expand
// solid footprints by a player's radius, filter by standing clearance, then
// flood only the region connected to the street where the player begins.
import {build} from '../world/index.js'
import {riseAt,grid} from '../world/parkland.js'
import {start} from '../app/simulation.js'
import {mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {gzipSync} from 'node:zlib'
import {join,dirname} from 'node:path'
import {Harbour} from '../app/routes.js'
import {approach} from '../world/bearings.js'

const density=5,unit=1/density,west=-160,north=-174
const nx=320*density,nz=334*density,count=nx*nz
const step=28,space=178,margin=.377
const capacity=6500000
const around=[1,nx,-1,-nx]
const col=(x,z)=>Math.round((x-west)*density)+nx*Math.round((z-north)*density)

function columns(world){
  const head=new Int32Array(count),next=new Int32Array(capacity)
  const floor=new Int16Array(capacity),bottom=new Int16Array(capacity)
  const supported=new Uint8Array(capacity)
  let n=0
  function span(k,lo,hi,valid){
    if(++n>=capacity)throw Error('Walk surface buffer exhausted')
    next[n]=head[k]
    head[k]=n
    floor[n]=Math.round(hi*100)
    bottom[n]=Math.round(lo*100)
    supported[n]=valid
  }
  for(let z=0;z<nz;z++){
    const v=north+z*unit
    if(v<grid.z)continue
    for(let x=0;x<grid.width*density;x++)span(x+z*nx,-1,riseAt(west+x*unit,v),1)
  }
  for(let [x,y,z,w,h,d,yaw,pitch,roll] of world.blocks){
    const c=Math.cos(yaw),s=Math.sin(yaw)
    const a=Math.cos(pitch),b=Math.sin(pitch),e=Math.cos(roll),f=Math.sin(roll)
    const hw=(w*e+h*Math.abs(f))*.5,hd=(a*d+Math.abs(b)*(h*e+w*Math.abs(f)))*.5
    const rx=Math.abs(c)*hw+Math.abs(s)*hd+margin,rz=Math.abs(s)*hw+Math.abs(c)*hd+margin
    const x0=Math.max(1,Math.ceil((x-rx-west)*density)),x1=Math.min(nx-2,Math.floor((x+rx-west)*density))
    const z0=Math.max(1,Math.ceil((z-rz-north)*density)),z1=Math.min(nz-2,Math.floor((z+rz-north)*density))
    const thickness=h*.5/(a*e)
    for(let j=z0;j<=z1;j++){
      const v=j*unit+north-z
      for(let i=x0;i<=x1;i++){
        const u=i*unit+west-x,tx=u*c-v*s,tz=u*s+v*c
        const qx=Math.max(0,Math.abs(tx)-hw),qz=Math.max(0,Math.abs(tz)-hd)
        const distance=qx*qx+qz*qz
        if(distance>margin*margin)continue
        const centre=y+tx*f/(a*e)-tz*b/a
        span(i+j*nx,centre-thickness,centre+thickness,distance<.069*.069)
      }
    }
  }
  const clearance=new Uint8Array(n+1),cell=new Uint32Array(n+1)
  // A step may extend the clearance envelope by one riser. The little
  // supporting shelf must still touch the soles, not just the shoulders.
  let valid=0
  for(let k=0;k<count;k++){
    let first=0
    for(let i=head[k];i;i=next[i]){
      const y=floor[i]
      if(y<-245||y>3250||supported[i]===0)continue
      let ok=true
      for(let j=head[k];j;j=next[j]){
        if(j===i)continue
        const diff=floor[j]-y
        if(diff>step&&bottom[j]-y<space||(supported[j]&&diff>=0&&diff<=step&&(diff||j<i))){
          ok=false
          break
        }
      }
      if(ok){clearance[i]=1;cell[i]=k;valid++}
    }
    for(let i=head[k];i;){
      const save=next[i]
      if(clearance[i]){next[i]=first;first=i}
      i=save
    }
    head[k]=first
  }
  console.log('Rasterised',n,'solid spans and',valid,'standing positions')
  const connected=new Uint8Array(n+1),queue=new Uint32Array(valid+1)
  const nearest=(k,height,radius=step)=>{
    let best=0
    for(let i=head[k];i;i=next[i]){
      const d=Math.abs(floor[i]-height)
      if(d<=radius){best=i;radius=d}
    }
    return best
  }
  const first=nearest(col(start[0],start[2]),0)
  if(!first)throw Error('Spawn clearance')
  queue[0]=first
  connected[first]=1
  let tail=1
  for(let q=0;q<tail;q++){
    const i=queue[q],k=cell[i],h=floor[i]
    for(let dir of around){
      const j=nearest(k+dir,h)
      if(j&&!connected[j]){
        connected[j]=1
        queue[tail++]=j
      }
    }
  }
  console.log(tail,'reachable centres')
  for(let k=0;k<count;k++){
    let first=0
    for(let i=head[k];i;){
      const save=next[i]
      if(connected[i]){
        next[i]=first
        first=i
      }
      i=save
    }
    head[k]=first
  }
  return {head,next,floor,nearest,n,tail}
}

// Greedily merge the grid into small rectangles, never mixing storeys.
// Every point is within 14 cm of its rectangle's nominal elevation.
function patches({head,next,floor,nearest,n,tail}){
  const owner=new Uint32Array(n+1)
  const tiles=[null]
  const reach=22
  const row=new Int32Array(reach)
  for(let k=0;k<count;k++){
    for(let i=head[k];i;i=next[i]){
      if(!owner[i]){
        const h=floor[i],id=tiles.length
        let w=0,z=0,min=h,max=h
        for(;w<reach;w++){
          const j=nearest(k+w,h,13)
          if(!j||owner[j])break
          min=Math.min(min,floor[j]);max=Math.max(max,floor[j])
          owner[j]=id
        }
        for(z=1;z<reach;z++){
          if(k+z*nx>=count)break
          let x=0
          for(;x<w;x++){
            const j=nearest(k+nx*z+x,h,13)
            if(!j||owner[j])break
            row[x]=j
          }
          if(x<w)break
          for(let t=0;t<w;t++){
            const j=row[t]
            owner[j]=id
            min=Math.min(min,floor[j]);max=Math.max(max,floor[j])
          }
        }
        if(!w)throw Error('Empty walk tile')
        const x=k%nx,v=Math.floor(k/nx)
        tiles.push({x,z:v,w,d:z,y:Math.round((min+max)*.5),k,h})
      }
    }
  }
  if(tiles.slice(1).reduce((sum,t)=>sum+t.w*t.d,0)!==tail)throw Error('Floor not covered by patches')
  const edges=[]
  let apertures=0
  // Record a portal once, on the east or south edge of a tile. The other
  // side is derived at load time, so walk links are always bidirectional.
  for(let id=1;id<tiles.length;id++){
    const {k,h,w,d}=tiles[id]
    for(let axis=0;axis<2;axis++){
      const start=k+(axis?nx*(d-1):w-1)
      const along=axis?1:nx,across=axis?nx:1
      const length=axis?w:d
      let before=0,lo=0
      for(let t=0;t<=length;t++){
        const b=start+along*t
        const dest=t===length?0:owner[nearest(b+across,floor[nearest(b,h)])]
        if(dest!==before){
          if(before){
            edges.push([id,before,lo,t,axis])
            apertures+=t-lo
          }
          lo=t
          before=dest
        }
      }
    }
  }
  console.log(tiles.length-1,'tiles,',edges.length,'portals,',apertures,'links')
  return {tiles,edges}
}
function pack({tiles,edges}){
  const out=new Uint16Array(10+5*(tiles.length-1)+4*edges.length)
  out.set([0x574c,1,density,-west,-north,tiles.length&65535,tiles.length>>>16,edges.length&65535,edges.length>>>16,0])
  let p=10
  for(let i=1;i<tiles.length;i++){
    const {x,z,w,d,y}=tiles[i]
    out[p++]=x;out[p++]=z;out[p++]=w;out[p++]=d;out[p++]=y+1000
  }
  for(const [id,b,lo,hi,axis] of edges){
    out[p++]=id;out[p++]=b
    out[p++]=lo|(hi<<5)|(axis<<10)
    out[p++]=(id>>>16)|((b>>>16)<<8)
  }
  return out
}
export function survey(world=build(true)){
  return pack(patches(columns(world)))
}

// A search from each landmark gives the exact distance remaining
// at every region. Edges are bidirectional and have equal cost both
// ways. Include every equally short exit, including parallel doors.
export function bearings(survey){
  const map=new Harbour(survey)
  const goals=new Set(Object.values(approach).map(p=>map.nearest(p,4).id))
  const {dist,head,next,to,cost}=map
  const stride=Math.ceil(goals.size/16)
  const start=survey.length+2*goals.size
  const data=new Uint16Array(start+stride*to.length)
  data.set(survey)
  data[1]=2
  data[9]=goals.size
  let slot=0
  for(const end of goals){
    data[survey.length+slot*2]=end&65535
    data[survey.length+slot*2+1]=end>>>16
    const offset=start+(slot>>>4),bit=1<<(slot&15)
    dist.fill(Infinity)
    dist[end]=0
    map.size=0
    map.add(end,0)
    while(map.size){
      const a=map.pop()
      for(let j=head[a];j;j=next[j]){
        const b=to[j],d=dist[a]+cost[j]
        if(d>=dist[b])continue
        dist[b]=d
        map.add(b,d)
      }
    }
    for(let a=1;a<head.length;a++){
      if(!Number.isFinite(dist[a]))throw Error('Disconnected walk surface at '+a)
      for(let j=head[a];j;j=next[j]){
        if(dist[a]===dist[to[j]]+cost[j])data[offset+j*stride]|=bit
      }
    }
    slot++
  }
  return data
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const start=performance.now()
  const bytes=survey()
  mkdirSync('.work',{recursive:true})
  const file=process.argv[2]||'.work/trails.bin'
  const packed=gzipSync(bearings(bytes),{level:9})
  writeFileSync(file,bytes)
  writeFileSync(join(dirname(file),'bearings.bin'),packed)
  console.log(bytes.byteLength,'survey bytes,',packed.byteLength,'with compressed directions in',Math.round(performance.now()-start),'ms')
}

