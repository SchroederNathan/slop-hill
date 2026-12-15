import {rot,plus,X,Z,Y,M} from './build.js'

// Local +Z points out of a shopfront or off the bow. Transform colliders,
// signs and props with the same frame as the walls.
export class Frame {
  constructor(parent,p,yaw=0){
    this.w=parent
    this.p=p
    this.yaw=yaw
  }
  get baking(){return this.w.baking}
  at(p){return plus(this.p,rot(p,this.yaw))}
  toWorld(p,yaw=0){
    const at=this.at(p),turn=this.yaw+yaw
    return this.w instanceof Frame?this.w.toWorld(at,turn):new Frame(this.w,at,turn)
  }
  face(a,b,c,d,m,density=0,uv=null,ns=null){
    this.w.face(this.at(a),this.at(b),this.at(c),d&&this.at(d),m,density,uv,ns&&ns.map(n=>rot(n,this.yaw)))
  }
  rect(p,u,v,m,density=0,uv){
    this.w.rect(this.at(p),rot(u,this.yaw),rot(v,this.yaw),m,density,uv)
  }
  box(p,d,m=M.cement,solid=false,yaw=0,density=0){
    this.w.box(this.at(p),d,m,solid,yaw+this.yaw,density)
  }
  obstacle(p,d,m=M.cement,yaw=0,pitch=0,roll=0){
    this.w.obstacle(this.at(p),d,m,yaw+this.yaw,pitch,roll)
  }
  cuboid(p,axes,d,m,density=0){this.w.cuboid(this.at(p),axes.map(a=>rot(a,this.yaw)),d,m,density)}
  beam(a,b,width,depth,m,guide=Z){
    this.w.beam(this.at(a),this.at(b),width,depth,m,rot(guide,this.yaw))
  }
  tube(a,b,...args){this.w.tube(this.at(a),this.at(b),...args)}
  cable(a,b,...args){this.w.cable(this.at(a),this.at(b),...args)}
  sign(id,p,w,h,yaw=0,...args){this.w.sign(id,this.at(p),w,h,yaw+this.yaw,...args)}
  prop(id,p,yaw=0,...args){this.w.prop(id,this.at(p),yaw+this.yaw,...args)}
  plant(id,p,s=1,yaw=0){this.w.plant(id,this.at(p),s,yaw+this.yaw)}
  light(p,...args){this.w.light(this.at(p),...args)}
  lookout(p){return this.w.lookout(this.at(p))}
  wirelight(p,id){this.w.wirelight(this.at(p),id)}
  fire(p,s,chimney){this.w.fire(this.at(p),s,chimney)}
  signal(number,p,...args){this.w.signal(number,this.at(p),...args)}
  detail(...args){this.w.detail(...args)}
}

export function steps(w,x,y,z,width,rise,n,depth,m=M.plate,rails=[-1,1]){
  const tread=rise/n
  for(let i=0;i<n;i++){
    const h=y+tread*(1+i)
    w.box([x,h-.054,z-(i+.5)*depth],[width,.108,depth],m,true)
    w.box([x,h-.04,z-i*depth-.009],[width+.02,.087,.028],M.iron)
  }
  for(const side of rails){
    const a=x+side*width*.5
    w.beam([a,y,z],[a,y+rise,z-depth*n],.2,.1,M.rust,X)
    w.tube([a,y+1,z],[a,y+rise+1,z-depth*n],.039,m,8)
    w.tube([a,y+.51,z],[a,y+rise+.51,z-depth*n],.025,M.plate,7)
    for(let i=0;i<=n;i+=3)w.tube([a,y+tread*i,z-depth*i],[a,y+tread*i+1,z-depth*i],.038,m,7)
    const theta=Math.atan2(rise,depth*n)
    w.obstacle([a,y+rise*.5+.39,z-depth*n*.5],[.071,1.05,Math.hypot(rise,depth*n)],m,0,theta)
  }
}
