import * as T from 'three'

// Each fire has a small, threaded BVH. A node carries its escape address, so
// WebGL fragments can traverse it with one cursor and no per-pixel stack.
// We include the structural triangles and a simplified shell of nearby
// furniture. Fine foliage, tiny rubble and transparent sheets transmit light.
const width=1024
const radius=6.9
// A few large walls straddle thousands of little stove, table and cable
// triangles. A median cut puts a broad wall into a small leaf. Instead
// minimise the sum of child surface area weighted by primitive count.
// Reuse the same bins between nodes. Only the chosen partition recurses.
const bins=12
const faces=new Float64Array(bins*7),cost=new Float64Array(bins)
function partition(tris,lo,hi,source){
  let best=Infinity,axis=0,cut=0
  for(let k=0;k<3;k++){
    let min=Infinity,max=-Infinity
    for(let j=lo;j<hi;j++){
      const q=tris[j].c[k]
      min=Math.min(min,q);max=Math.max(max,q)
    }
    if(max-min<.0003)continue
    const r=(bins-.000001)/(max-min)
    for(let i=0;i<bins*7;i+=7){
      faces[i]=faces[i+1]=faces[i+2]=Infinity
      faces[i+3]=faces[i+4]=faces[i+5]=-Infinity
      faces[i+6]=0
    }
    for(let j=lo;j<hi;j++){
      const t=tris[j],i=Math.floor((t.c[k]-min)*r)*7
      for(let a=0;a<3;a++){
        faces[i+a]=Math.min(faces[i+a],t.lo[a])
        faces[i+a+3]=Math.max(faces[i+a+3],t.hi[a])
      }
      faces[i+6]++
    }
    for(let step=1;step>=-1;step-=2){
      let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity,n=0
      for(let b=step===1?0:bins-1;b>=0&&b<bins;b+=step){
        const i=b*7
        x0=Math.min(x0,faces[i]);y0=Math.min(y0,faces[i+1]);z0=Math.min(z0,faces[i+2])
        x1=Math.max(x1,faces[i+3]);y1=Math.max(y1,faces[i+4]);z1=Math.max(z1,faces[i+5])
        n+=faces[i+6]
        if(!n)continue
        const x=x1-x0,y=y1-y0,z=z1-z0
        const area=(x*y+x*z+y*z)*n
        if(step===1)cost[b]=area
        else if(n!==hi-lo&&area+cost[b-1]<best){
          best=area+cost[b-1]
          axis=k
          cut=min+b/r
        }
      }
    }
  }
  if(!Number.isFinite(best))return (hi+lo)>>1
  // Every segment ends at the flame. Test its side of the plane first.
  const fromLeft=3*source[axis]<cut
  let mid=lo
  for(let j=lo;j<hi;j++){
    if((tris[j].c[axis]<cut)!==fromLeft)continue
    const tmp=tris[j];tris[j]=tris[mid];tris[mid++]=tmp
  }
  return mid>lo&&mid<hi?mid:(lo+hi)>>1
}
function pack(data,tris,a,b,source){
  const begin=data.length/4
  let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity
  for(let i=a;i<b;i++){
    const t=tris[i]
    x0=Math.min(t.lo[0],x0);x1=Math.max(t.hi[0],x1)
    y0=Math.min(t.lo[1],y0);y1=Math.max(t.hi[1],y1)
    z0=Math.min(t.lo[2],z0);z1=Math.max(t.hi[2],z1)
  }
  const count=b-a
  const leaf=count<=4
  data.push(x0-.002,y0-.002,z0-.002,0,x1+.002,y1+.002,z1+.002,leaf?count:0)
  if(leaf){
    for(let i=a;i<b;i++)data.push(...tris[i].v)
  }else{
    const mid=partition(tris,a,b,source)
    pack(data,tris,a,mid,source)
    pack(data,tris,mid,b,source)
  }
  data[4*begin+3]=data.length/4
}

const p=new T.Vector3(),q=p.clone(),r=p.clone(),normal=p.clone()
const bbox=new T.Box3(),sphere=new T.Sphere()
function insert(tree,geometry,matrix){
  const positions=geometry.attributes.position,index=geometry.index.array
  for(let i=0;i<index.length;i+=3){
    p.fromBufferAttribute(positions,index[i])
    q.fromBufferAttribute(positions,index[i+1])
    r.fromBufferAttribute(positions,index[i+2])
    if(matrix){p.applyMatrix4(matrix);q.applyMatrix4(matrix);r.applyMatrix4(matrix)}
    bbox.makeEmpty().expandByPoint(p).expandByPoint(q).expandByPoint(r)
    if(!bbox.intersectsSphere(tree.ball))continue
    const {min:lo,max:hi}=bbox
    // Ground cannot shadow an upward ray. Prevent distant coplanar geometry
    // from inflating the tree at the top level.
    if(hi.y<.055||lo.y>tree.ball.center.y+5.7)continue
    const centre=[p.x+q.x+r.x,p.y+q.y+r.y,p.z+q.z+r.z]
    q.sub(p);r.sub(p)
    normal.crossVectors(q,r)
    if(normal.lengthSq()<.000012)continue
    tree.tris.push({lo:lo.toArray(),hi:hi.toArray(),c:centre,
      v:[p.x,p.y,p.z,0,q.x,q.y,q.z,0,r.x,r.y,r.z,0]})
  }
}

export class FireRays {
  constructor(fires,prefix=[]){
    this.prefix=prefix
    this.trees=fires.map(f=>({f,tris:[],ball:new T.Sphere(new T.Vector3(...f.p),radius)}))
  }
  add(g,matrix=null){
    if(!g.boundingSphere)g.computeBoundingSphere()
    sphere.copy(g.boundingSphere)
    if(matrix)sphere.applyMatrix4(matrix)
    for(const tree of this.trees){
      if(sphere.intersectsSphere(tree.ball))insert(tree,g,matrix)
    }
  }
  finish(){
    const data=this.prefix
    this.count=0
    for(const {f,tris} of this.trees){
      this.count+=tris.length
      f.root=tris.length?data.length/4:-1
      if(tris.length)pack(data,tris,0,tris.length,[f.p[0],f.p[1]+.406,f.p[2]])
    }
    const h=Math.max(1,Math.ceil(data.length/(width*4)))
    const pixels=new Float32Array(width*h*4)
    pixels.set(data)
    const map=new T.DataTexture(pixels,width,h,T.RGBAFormat,T.FloatType)
    map.minFilter=map.magFilter=T.NearestFilter
    map.needsUpdate=true
    this.trees.length=0
    this.prefix=null
    return map
  }
}
