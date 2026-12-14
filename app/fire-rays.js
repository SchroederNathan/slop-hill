import * as T from 'three'

// Each fire has a small, threaded BVH. A node carries its escape address, so
// WebGL fragments can traverse it with one cursor and no per-pixel stack.
// We include the structural triangles and a simplified shell of nearby
// furniture. Fine foliage, tiny rubble and transparent sheets transmit light.
const width=1024
const radius=6.9
function pack(data,tris,a,b){
  const begin=data.length/4
  let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity
  for(let i=a;i<b;i++){
    const t=tris[i]
    x0=Math.min(t.lo[0],x0);x1=Math.max(t.hi[0],x1)
    y0=Math.min(t.lo[1],y0);y1=Math.max(t.hi[1],y1)
    z0=Math.min(t.lo[2],z0);z1=Math.max(t.hi[2],z1)
  }
  const count=b-a
  const leaf=count<=5
  data.push(x0-.002,y0-.002,z0-.002,0,x1+.002,y1+.002,z1+.002,leaf?count:0)
  if(leaf){
    for(let i=a;i<b;i++)data.push(...tris[i].v)
  }else{
    const spans=[x1-x0,y1-y0,z1-z0]
    const k=spans.indexOf(Math.max(...spans)),mid=(a+b)>>1
    const sorted=tris.slice(a,b).sort((i,j)=>i.c[k]-j.c[k])
    for(let i=a;i<b;i++)tris[i]=sorted[i-a]
    pack(data,tris,a,mid)
    pack(data,tris,mid,b)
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
      if(tris.length)pack(data,tris,0,tris.length)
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
