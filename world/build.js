// A single geometric description feeds the renderer, the daylight tracer and Exact.
import {reflectance} from './surfaces.js'

export const X=[1,0,0], Y=[0,1,0], Z=[0,0,1], PI=Math.PI, TAU=PI*2
export const plus=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
export const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
export const scale=(a,s)=>[a[0]*s,a[1]*s,a[2]*s]
export const add=(p,d,t)=>[p[0]+t*d[0],p[1]+t*d[1],p[2]+t*d[2]]
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export const len=a=>Math.sqrt(dot(a,a))
export const unit=a=>scale(a,1/(len(a)||1))
export const mix=(a,b,t)=>add(a,sub(b,a),t)
export const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v))
export const rgb=c=>[c>>16&255,c>>8&255,c&255]
export const rot=(a,angle)=>[a[0]*Math.cos(angle)+a[2]*Math.sin(angle),a[1],a[2]*Math.cos(angle)-a[0]*Math.sin(angle)]
export function random(seed=2024){
  return (lo=0,hi=1)=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return lo+(hi-lo)*seed/4294967296
  }
}

// Shared with the fragment shader, including the terrain and glass passes.
export const finishes=Object.freeze({FOREST:70,ROSE:71,WICK:72,TIN:73,BRASS:74,DRIVE:75,POWER:76,
  NICKEL:77,SAFETY:78,PRISM:79,COAT:80,AIRFRAME:81,
  CURTAIN:82,PORCH:85,CALL:88,FLYING:89,VINYL:90,PULL:91,DOME:92,STOP:93,LITTER:94,BILL:95,CINDER:96,
  OPTIC:97,DISPLAY:98,SAFELIGHT:99,BATH:100,INSERT:101,BAKELITE:102,GLAZE:103,FLINT:104,DREGS:105,OPAL:106,BONE:107})
export const maxLookouts=96
const reflective=new Set([finishes.GLAZE,finishes.FLINT,finishes.NICKEL,finishes.TIN,finishes.BRASS,
  finishes.OPTIC,finishes.COAT,finishes.VINYL,finishes.BAKELITE])
export const layers=Object.keys(reflectance)
export const size={ruin:3.8,stucco:3.6,cement:2.7,brick:2.35,tile:1.85,rust:1.7,
  plate:1.75,boards:2.1,leaves:2.75,rubble:2.8,stone:3.2,asphalt:3.6,bark:1.7,
  moss:2.2,crack:3.5,panel:2.1,pave:2.65,roofing:3.2,red:2.1,grime:3.2,iron:1.25,
  wood:2.2,path:2.65,paint:2.85,granite:13.8,basalt:6.92,loam:3.52,mulch:2.76,cobbles:1.27,pitch:3.528,talus:6.31,trunk:1.17}
export function mat(name,tint=0xffffff,span=size[name],pass='solid'){
  const t=rgb(tint)
  const albedo=reflectance[name].map((v,i)=>v*Math.pow(t[i]/255,2.2))
  return {name,t,span,layer:layers.indexOf(name),pass,albedo}
}
export const M=Object.fromEntries(layers.map(k=>[k,mat(k)]))
export const steel=mat('rust',0xb7bfbd,.94)
export const tar=mat('plate',0x545f66,1.15)
export const glass=mat('grime',0xe1f7fb,2.75,'glass')
export const ATLAS=2048

// Pack rectangular light charts. Texel centres cover the interior, with two texels
// of replicated edge lighting on each side for filtering across seams.
function layout(charts){
  let x=0,y=0,r=0,area=0
  for(const c of charts.sort((a,b)=>b.h-a.h||b.w-a.w)){
    if(x+c.w+4>ATLAS){x=0;y+=r;r=0}
    if(y+c.h+4>ATLAS) throw new Error('Lightmap full at '+c.id)
    c.x=x+2;c.y=y+2
    const u=c.x/ATLAS,v=c.y/ATLAS,du=c.w/ATLAS,dv=c.h/ATLAS
    const corners=[u,v,u+du,v,u+du,v+dv,u,v+dv]
    c.batch.lm.set(corners.map(t=>Math.round(t*65535)),c.index)
    x+=c.w+4;r=Math.max(r,c.h+4);area+=c.w*c.h
  }
  return area
}
// Assemble straight into GPU-ready typed arrays. A normal takes three
// signed bytes and a light chart takes two normalized unsigned shorts.
// This avoids retaining both double-precision JS arrays and the upload data.
function batch(){
  return {vertices:0,elements:0,capacity:0}
}
function reserve(g,n){
  if(g.capacity>=n)return
  const size=Math.max(48,g.capacity*2)
  function grow(buffer,Type,components){
    // The batch exclusively owns each store. Retire the previous
    // allocation as it grows, before the next collection.
    if(buffer?.buffer.transferToFixedLength)
      return new Type(buffer.buffer.transferToFixedLength(size*components*Type.BYTES_PER_ELEMENT))
    const a=new Type(size*components)
    if(buffer)a.set(buffer)
    return a
  }
  g.p=grow(g.p,Float32Array,3)
  g.n=grow(g.n,Int8Array,3)
  g.uv=grow(g.uv,Float32Array,2)
  g.ink=grow(g.ink,Uint8Array,4)
  g.lm=grow(g.lm,Uint16Array,2)
  if(g.end)g.end=grow(g.end,Int8Array,2)
  g.idx=grow(g.idx,Uint32Array,2)
  g.lod=grow(g.lod,Uint8Array,1)
  g.capacity=size
}
// Drop complete small solids at a distance instead of opening holes in a
// larger shape. One index buffer and six prefix lengths serve all the views.
export const grades=[Infinity,.22,.126,.072,.041,.023]
function grade(diameter){
  if(diameter>.22)return 0
  if(diameter>.126)return 1
  if(diameter>.072)return 2
  if(diameter>.041)return 3
  return diameter>.023?4:5
}
// Each attribute owns its buffer until finish(). A subarray still retains
// the last doubling of free space for the lifetime of the WebGL scene.
function exact(a,n){
  if(n===a.length)return a
  if(!a.buffer.transferToFixedLength)return a.slice(0,n)
  return new a.constructor(a.buffer.transferToFixedLength(n*a.BYTES_PER_ELEMENT))
}
function trim(g){
  const n=g.vertices
  g.p=exact(g.p,n*3);g.n=exact(g.n,n*3)
  g.ink=exact(g.ink,n*4);g.uv=exact(g.uv,n*2)
  g.lm=exact(g.lm,n*2)
  if(g.end)g.end=exact(g.end,n*2)
  g.capacity=n
  const idx=n<65535?new Uint16Array(g.elements):new Uint32Array(g.elements)
  const ends=new Uint32Array(grades.length)
  for(let i=0;i<g.elements;i+=3)ends[g.lod[i/3]]+=3
  const next=new Uint32Array(ends.length)
  for(let i=1;i<ends.length;i++){
    next[i]=ends[i-1]
    ends[i]+=ends[i-1]
  }
  for(let j=0;j<g.elements;j+=3){
    const k=g.lod[j/3],i=next[k]
    idx[i]=g.idx[j];idx[i+1]=g.idx[j+1];idx[i+2]=g.idx[j+2]
    next[k]+=3
  }
  g.idx=idx;g.counts=ends;g.lod=null
}
// Log distances let a 2 mm brass bezel and a 22 m retaining wall
// share two bytes per vertex. The signs select the corner of the face.
const extent=m=>clamp(Math.round(74+6*Math.log2(m)),1,127)
function trackEdges(g,i,w,h){
  const e=g.end??=new Int8Array(2*g.capacity)
  const x=extent(w),y=extent(h)
  e.set([-x,-y, x,-y, x,y, -x,y],2*i)
}
const ident=[X,Y,Z]

export class District {
  constructor(baking=false){
    this.baking=baking
    this.groups=new Map()
    this.recent=null
    this.blocks=[]
    this.occluders=[]
    this.signals=[]
    this.tuners=[]
    this.rooms=[]
    this.lights=[]
    this.fires=[]
    this.props=[]
    this.vehicles=[]
    this.lookouts=[]
    this.indoor=[]
    this.pieces=[]
    this.deposits=[]
    this.words=[]
    this.plants=[]
    this.charts=[]
    this.triangles=[]
    this.range=0
    this.grade=0
    this.rays=true
  }

  // Range and shadow cost are independent. Keep heavy fragments out of the bake.
  detail(range,draw,cast=false){
    const old=this.range, before=this.rays
    this.range=range;this.rays=cast
    draw()
    this.range=old;this.rays=before
  }

  group(p,pass){
    const step=this.range>0&&this.range<=20?10:24
    const x=Math.floor(p[0]/step+.5),z=Math.floor(p[2]/step+.5)
    // Most adjacent faces share a district. Avoid hashing a new string
    // for every triangle in a railing, cable or patch of grass.
    const prev=this.recent
    if(prev&&prev.pass===pass&&prev.range===this.range&&this.cellX===x&&this.cellZ===z)return prev
    const key=[pass,this.range,x,z].join('/')
    let g=this.groups.get(key)
    if(!g){
      g={...batch(),pass,range:this.range}
      this.groups.set(key,g)
    }
    this.recent=g
    this.cellX=x;this.cellZ=z
    return g
  }

  // Vertices wind counter-clockwise around the lit side. Faces of boxes are
  // independent so the baker never filters through corners into a wall's back.
  face(a,b,c,d,m=M.cement,density=0,uv=null,ns=null,tints=null,edges=false){
    // Tubes already supply their normals and texture coordinates.
    const frame=!uv||!ns||density||this.baking||edges
    const u=frame?sub(b,a):null,v=frame?sub(d||c,a):null
    const n=frame?unit(cross(u,v)):null
    if(this.baking){
      // The octahedral lamp maps resolve objects as small as cup handles.
      if(this.rays&&m.pass==='solid'&&len(u)*len(v)>.00109){
        this.triangles.push(...a,...b,...c,...m.albedo)
        if(d)this.triangles.push(...a,...c,...d,...m.albedo)
      }
      if(!density)return
    }
    const g=this.group(a,m.pass),i=g.vertices
    reserve(g,i+4)
    if(edges)trackEdges(g,i,len(u),len(v))
    const points=d?[a,b,c,d]:[a,b,c]
    const s=uv?null:unit(u),t=uv?null:cross(n,s)
    // World-space projection on the face axes keeps mortar courses continuous.
    const scaleUV=1/m.span
    const mirror=m.lookout||(!density&&this.indoor.length&&reflective.has(m.layer)?this.nearest(a):0)
    if(density&&d){
      this.charts.push({batch:g,index:i*2,a,u,v,n,
        w:Math.max(2,Math.ceil(len(u)*density)),h:Math.max(2,Math.ceil(len(v)*density)),id:this.charts.length})
    }
    for(let j=0;j<points.length;j++){
      const p=points[j],normal=ns?ns[j]:n,k=i+j
      for(let axis=0;axis<3;axis++){
        g.p[k*3+axis]=p[axis]
        g.n[k*3+axis]=Math.round(normal[axis]*127)
        g.ink[k*4+axis]=(tints?tints[j]:m.t)[axis]
      }
      g.ink[k*4+3]=m.layer
      // A chart at x=0 normally means free-space lighting. Its spare Y
      // coordinate can address a local reflection without another stream.
      if(!density&&mirror)g.lm[k*2+1]=mirror
      g.uv[k*2]=uv?uv[j][0]:dot(p,s)*scaleUV
      g.uv[k*2+1]=uv?uv[j][1]:dot(p,t)*scaleUV
    }
    g.vertices+=points.length
    g.lod[g.elements/3]=this.grade
    if(d)g.lod[g.elements/3+1]=this.grade
    g.idx[g.elements++]=i;g.idx[g.elements++]=i+1;g.idx[g.elements++]=i+2
    if(d){
      g.idx[g.elements++]=i;g.idx[g.elements++]=i+2;g.idx[g.elements++]=i+3
    }
  }

  lookout(p,radius=0){
    if(this.lookouts.length>=maxLookouts)throw Error('Too many reflection centres')
    const index=this.lookouts.push({p,radius})
    if(radius)this.indoor.push({p,index,r2:radius*radius})
    return index
  }

  nearest(p){
    let shortest=Infinity,anchor=0
    for(const site of this.indoor){
      const q=site.p,dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2]
      const d2=dx*dx+dy*dy+dz*dz
      if(d2<site.r2&&d2<shortest){shortest=d2;anchor=site.index}
    }
    return anchor
  }

  rect(o,u,v,m,density=0,uv,edges=false){
    this.face(o,plus(o,u),plus(plus(o,u),v),plus(o,v),m,density,uv,null,null,edges)
  }

  obstacle(p,d,m=M.cement,yaw=0,pitch=0,roll=0){
    this.blocks.push([...p,...d,yaw,pitch,roll,...m.albedo])
  }

  cuboid(p,axes,dimensions,m,density=0){
    const [x,y,z]=axes.map((v,i)=>scale(v,dimensions[i]))
    const corner=add(p,plus(plus(x,y),z),-.5)
    const large=(a,b)=>Math.min(a,b)>.245?density:0
    const [w,h,d]=dimensions
    const longest=Math.max(w,h,d)
    const size=w+h+d-longest-Math.min(w,h,d)
    const before=this.grade
    const edges=!this.baking&&m.pass==='solid'&&size>.019&&(m.layer<layers.length||m.layer===finishes.NICKEL)
    this.grade=grade(size*(longest>2?1.62:1))
    this.rect(plus(corner,z),x,y,m,large(w,h),null,edges)
    this.rect(plus(corner,x),scale(x,-1),y,m,large(w,h),null,edges)
    this.rect(corner,z,y,m,large(d,h),null,edges)
    this.rect(plus(plus(corner,x),z),scale(z,-1),y,m,large(d,h),null,edges)
    this.rect(plus(plus(corner,y),z),x,scale(z,-1),m,large(w,d),null,edges)
    this.rect(corner,x,z,m,large(w,d),null,edges)
    this.grade=before
  }

  box(p,d,m=M.cement,solid=false,yaw=0,density=0){
    this.cuboid(p,yaw?[rot(X,yaw),Y,rot(Z,yaw)]:ident,d,m,density)
    if(!solid)return
    this.obstacle(p,d,m,yaw)
    const [x,y,z]=d, angle=Math.round(yaw/(PI/2))
    if(m.pass==='solid'&&Math.max(x,z)>3.11&&Math.min(x,z)>.091&&y>2.271&&Math.abs(yaw-PI/2*angle)<.00001){
      const side=(angle&1)!==0
      this.occluders.push([...p,(side?z:x)*.5,y*.5,(side?x:z)*.5])
    }
  }
  beam(a,b,w,d,m=steel,guide=null){
    const u=sub(b,a),j=unit(u)
    const i=unit(cross(j,guide||(Math.abs(j[2])<.95?Z:X)))
    this.cuboid(mix(a,b,.5),[i,j,cross(i,j)],[w,len(u),d],m)
  }
  tube(a,b,r,m=steel,sides=8,r2=r,cap=false){
    const axis=unit(sub(b,a)),t=unit(cross(axis,Math.abs(axis[1])<.99?Y:Z)),s=cross(axis,t)
    let prev=t,p=add(a,t,r),k=add(b,t,r2)
    const length=len(sub(b,a))/m.span
    const perimeter=TAU*r/m.span
    const before=this.grade
    this.grade=grade(Math.max(r,r2)*(length*m.span>1.8?3.52:2.0))
    for(let i=1;i<=sides;i++){
      const angle=TAU*i/sides
      const next=add(scale(t,Math.cos(angle)),s,Math.sin(angle))
      const u=(i-1)/sides*perimeter,v=i/sides*perimeter
      const q=add(a,next,r),j=add(b,next,r2)
      this.face(p,q,j,k,m,0,[[u,0],[v,0],[v,length],[u,length]],[prev,next,next,prev])
      if(cap){this.face(a,q,p,null,m);this.face(b,k,j,null,m)}
      prev=next;p=q;k=j
    }
    this.grade=before
  }
  cable(a,b,sag,r,m=tar,count=12){
    let p=a
    for(let i=1;i<=count;i++){
      const t=i/count,q=add(mix(a,b,t),Y,-4*sag*t*(1-t))
      this.tube(p,q,r,m,5)
      p=q
    }
  }
  sign(id,p,w,h,yaw=0,kind='sign',tilt=0,roll=0){
    this.words.push({id,p,w,h,yaw,kind,tilt,roll})
  }
  prop(id,p,yaw=0,s=1,roll=0,tilt=0){
    this.props.push({id,p,yaw,s,roll,tilt})
  }
  plant(id,p,s=1,yaw=0){
    this.plants.push({id,p,s,yaw})
  }
  light(p,colour,radius,station=-1){
    this.lights.push({p,colour,radius,station})
  }
  wirelight(p,id){this.light(p,[.117,.061,.014],2.19,id)}
  fire(p,s=1,chimney=12){this.fires.push({p,s,chimney,phase:this.fires.length*13.732})}
  signal(number,p,requires=0,channel=0){this.signals.push([number,...p,requires,channel])}
  finish(){
    this.recent=null
    this.texels=layout(this.charts)
    for(const g of this.groups.values())trim(g)
    return this
  }
}
