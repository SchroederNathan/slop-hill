// A shop window, railing or approximate physics proxy must never remove a
// visible object. Only the faces of fully opaque architectural boxes qualify.
// Work in eye-relative coordinates, with a longitudinal and a lateral axis.
export class Occlusion {
  constructor(blockers){
    // Unpack the world records once. Both the eye and its reflection
    // visit every wall even when their frusta point in opposite directions.
    this.blocks=blockers.map(([a,b,c,rx,ry,rz])=>({a,b,c,rx,ry,rz}))
    this.faces=[]
    this.limit=0
    this.enabled=true
  }
  from(p,plane=-Infinity){
    const {x,y,z}=p
    this.x=x;this.y=y;this.z=z
    this.limit=0
    if(!this.enabled)return
    for(const {a,b,c,rx,ry,rz} of this.blocks){
      const u=a-x,v=c-z,low=Math.max(b-ry,plane)-y,high=b+ry-y
      if(Math.abs(u)>rx+72||Math.abs(v)>rz+72||high<low)continue
      if(rx>1.17&&Math.abs(v)>rz+.037)this.face(v,rz,u,rx,low,high,false)
      if(rz>1.17&&Math.abs(u)>rx+.037)this.face(u,rx,v,rz,low,high,true)
    }
    // Nearby broad walls are most likely to reject a whole volume.
    if(this.faces.length!==this.limit)this.faces.length=this.limit
    // Keep the comparator result integral even for fractional ranks.
    this.faces.sort((a,b)=>a.rank>b.rank?1:a.rank<b.rank?-1:0)
  }
  face(d,r,v,w,low,high,across){
    const k=Math.abs(d)-r+.023
    const q=this.faces[this.limit]??={}
    this.limit++
    q.k=k;q.across=across;q.dir=d<0?-1:1
    q.left=(v-w+.036)/k;q.right=(v+w-.036)/k
    q.bottom=(low+.034)/k;q.top=(high-.034)/k
    q.rank=(k*k+v*v)/(w*(high-low)+.1)
  }
  // A cell full of gravel may share a handful of nearby walls. Reject
  // faces whose projected shadow cannot contain *any* centre in the cell.
  // The full eight-corner test below still makes the final decision.
  candidates({min:a,max:b},out){
    const x0=a.x-this.x,x1=b.x-this.x,z0=a.z-this.z,z1=b.z-this.z
    const y0=a.y-this.y,y1=b.y-this.y
    let count=0
    for(let i=0;i<this.limit;i++){
      const q=this.faces[i]
      const near=q.across?x0:z0,far=q.across?x1:z1
      const back=q.dir>0?far:-near
      if(back<=q.k)continue
      const front=Math.max(q.k,q.dir>0?near:-far)
      if((q.across?z1:x1)<q.left*(q.left>0?front:back))continue
      if((q.across?z0:x0)>q.right*(q.right>0?back:front))continue
      if(y1<q.bottom*(q.bottom>0?front:back))continue
      if(y0>q.top*(q.top>0?back:front))continue
      out[count++]=q
    }
    out.length=count
    return out
  }
  hides(x,y,z,u,v,w,local){
    x-=this.x;y-=this.y;z-=this.z
    const faces=local||this.faces,n=local?local.length:this.limit
    for(let i=0;i<n;i++){
      const q=faces[i]
      const t=(q.across?x:z)*q.dir
      const radius=q.across?u:w
      const front=t-radius,back=t+radius
      if(front<=q.k)continue
      const offset=q.across?z:x
      const lateral=q.across?w:u
      if(offset-lateral<q.left*(q.left>0?back:front))continue
      if(offset+lateral>q.right*(q.right>0?front:back))continue
      if(y-v<q.bottom*(q.bottom>0?back:front))continue
      if(y+v>q.top*(q.top>0?front:back))continue
      return true
    }
    return false
  }
  box(bounds,local){
    const {min:a,max:b}=bounds
    return this.hides((a.x+b.x)*.5,(a.y+b.y)*.5,(a.z+b.z)*.5,
      (b.x-a.x)*.5,(b.y-a.y)*.5,(b.z-a.z)*.5,local)
  }
}
