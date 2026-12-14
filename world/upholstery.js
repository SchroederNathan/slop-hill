import {PI,TAU,mat,add,Y,rot,cross,sub,unit} from './build.js'
import {Frame} from './frame.js'
import {furniture} from './objects.js'

const textile=colour=>({...mat('grime',colour,.73),layer:53})
const signPow=(x,p)=>Math.sign(x)*Math.abs(x)**p

function patch(w,m,u,v,point,stretch=[1,1]){
  const rows=[]
  for(let j=0;j<=v;j++){
    const row=[]
    for(let i=0;i<=u;i++){
      const s=i/u,t=j/v
      const a=sub(point(s+.002,t),point(s-.002,t))
      const b=sub(point(s,t+.002),point(s,t-.002))
      row.push({p:point(s,t),uv:[s*stretch[0],t*stretch[1]],n:unit(cross(a,b))})
    }
    rows.push(row)
  }
  for(let j=0;j<v;j++)for(let i=0;i<u;i++){
    const a=[rows[j][i],rows[j][i+1],rows[j+1][i+1],rows[j+1][i]]
    w.face(...a.map(q=>q.p),m,0,a.map(q=>q.uv),a.map(q=>q.n))
  }
}

export function cushion(w,p,d,colour,yaw=0,soft=.34){
  const m=textile(colour)
  const f=new Frame(w,p,yaw)
  if(w.baking){f.box([0,0,0],d,m);return}
  const [width,height,length]=d
  const arc=(s,t)=>{
    const a=s*TAU,b=(t-.5)*PI
    const x=signPow(Math.cos(a)*Math.cos(b),soft)
    const z=signPow(Math.sin(a)*Math.cos(b),soft)
    const y=signPow(Math.sin(b),soft)
    const crease=(Math.sin(z*16.+x*6)+.372*Math.sin(x*20.-z*11.))*.039*y
    return [x*width*.5,(y+crease)*height*.5,z*length*.5]
  }
  patch(f,m,28,10,arc,[3,1])
  const edge=textile(0xa7a294)
  let a=arc(0,.53)
  for(let i=1;i<=36;i++){
    const b=arc(i/36,.53)
    f.tube(a,b,.007,edge,4)
    a=b
  }
}

export function cot(w,p,yaw,index,rng){
  const f=new Frame(w,p,yaw)
  furniture(f,'old_bed_frame',[0,0,0],0,1,false)
  f.obstacle([0,.365,0],[.884,.73,1.95])
  for(const s of [-1,1])f.obstacle([0,.896,.976*s],[.871,.52,.057])
  if(index===5)return
  const rotY=rng(-.087,.115)
  cushion(f,[0,.561,-.02],[.851,.212,1.852],0xc6bda7,0,.186)
  cushion(f,[-.026,.719,-.668],[.647,.179,.419],0xe5dfc9,rotY,.461)
  const t=index*.83+1.692,offset=rng(.037,.31)
  const colour=[0x628882,0x948675,0x405b62,0xc9c1aa,0x858877][index%5]
  const cover=(u,v)=>{
    const s=u*2-1,loose=Math.max(Math.abs(s)-.656,0)
    const x=Math.sign(s)*(Math.min(.656,Math.abs(s))*.655+.157*loose)
    const z=.91-(1.445-offset)*v+.057*Math.sin(u*5.847+t)*v-.17*(1.-v)*u
    const ridges=Math.sin(t+u*24.115+v*2.87)+.514*Math.sin(u*42.77-v*6.785)
    const billow=(.011+.021*v)*ridges+.021*Math.sin(t+v*12.781)
    const y=.674+.047*Math.log1p(Math.exp(.74+billow/.047))-loose*.958
    return [x+.024*Math.sin(v*9.+t)*Math.pow(Math.abs(s),3),y,z]
  }
  if(!w.baking){
    patch(f,textile(colour),34,23,cover,[1.29,1.87])
    for(const v of [.078,.102,.814,.896])
      patch(f,textile(0xd6caa8),34,1,(s,t)=>add(cover(s,v+t*.014),Y,.0041),[1.27,.028])
  }
}
