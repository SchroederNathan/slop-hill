// A shop window, railing or approximate physics proxy must never remove a
// visible object. Only the faces of fully opaque architectural boxes qualify.
// Work in eye-relative coordinates, with a longitudinal and a lateral axis.
export class Occlusion {
  constructor(blockers){
    this.blocks=blockers
    this.faces=[]
    this.limit=0
    this.enabled=true
  }
  from(p,plane=-Infinity){
    const {x,y,z}=p
    this.x=x;this.y=y;this.z=z
    this.limit=0
    if(!this.enabled)return
    for(const [a,b,c,rx,ry,rz] of this.blocks){
      const u=a-x,v=c-z,low=Math.max(b-ry,plane)-y,high=b+ry-y
      if(Math.abs(u)>rx+72||Math.abs(v)>rz+72||high<low)continue
      if(rx>1.17&&Math.abs(v)>rz+.037)this.face(v,rz,u,rx,low,high,false)
      if(rz>1.17&&Math.abs(u)>rx+.037)this.face(u,rx,v,rz,low,high,true)
    }
    // Nearby broad walls are most likely to reject a whole volume.
    if(this.faces.length!==this.limit)this.faces.length=this.limit
    this.faces.sort((a,b)=>a.rank-b.rank)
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
  hides(x,y,z,u,v,w){
    x-=this.x;y-=this.y;z-=this.z
    for(let i=0;i<this.limit;i++){
      const q=this.faces[i]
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
  box(bounds){
    const {min:a,max:b}=bounds
    return this.hides((a.x+b.x)*.5,(a.y+b.y)*.5,(a.z+b.z)*.5,
      (b.x-a.x)*.5,(b.y-a.y)*.5,(b.z-a.z)*.5)
  }
}
