// St Clair was built by the fishermen's guild. Its long axis faces the last
// light on the bar. The exact plane of the rose is also its solar filter.
import {X,Y,Z,PI,TAU,M,tar,steel,random,mat,rot,add,scale,mix,plus} from './build.js'
import {Frame} from './frame.js'

export const heading=-Math.atan2(.17,.805)
export const site=[121.526,0,116.01]
export const parishPoint=p=>plus(site,rot(p,heading))
export const rose={p:parishPoint([0,8.876,16.325]),n:rot(Z,heading),radius:3.674}
export const limestone=mat('cement',0xe0d3b3,1.747)
export const soot=mat('grime',0x3b332c,1.017)
export const stone=mat('brick',0x9c9181,2.376)
export const wet=mat('ruin',0x928b7f,2.914)
export const zinc=mat('rust',0x43605d,1.562)
export const timber=mat('wood',0x6e5140,2.619)
export const ashlar=mat('panel',0xaeaa98,2.443)
const stained={...mat('grime',0xffffff,1,'rose'),layer:70}
const base=.196,half=8.08,end=16.325,peak=17.41,haunch=10.921
const r0=rose.radius,cy=rose.p[1]

// Each radial stone is extruded from four edges. The cylindrical reveal
// remains open to sun, even when the viewer is behind the far wall.
function wedge(f,a,b,r,R,z,d,m){
  const q=(t,s,h)=>[Math.cos(t)*s,Math.sin(t)*s,h]
  const points=[q(a,r,z),q(a,R,z),q(b,R,z),q(b,r,z)]
  const back=points.map(p=>add(p,Z,-d))
  f.face(...points,m)
  f.face(...back.slice().reverse(),m)
  for(let i=0;i<4;i++){
    let j=(i+1)%4
    f.face(points[j],points[i],back[i],back[j],m)
  }
}
export function rim(f,a,b,n,r,R,z,d,m){
  const e=(b-a)/n
  for(let j=0;j<n;j++)wedge(f,a+j*e,a+(j+.99)*e,r,R,z,d,Array.isArray(m)?m[j%m.length]:m)
}
function mariners(f){
  const n=64,o=[0,cy,end],u=new Frame(f,o)
  const panel=4.434
  const circle=(j,depth,square=false)=>{
    const x=Math.cos(j*TAU/n),y=Math.sin(j*TAU/n)
    const radius=square?panel/Math.max(Math.abs(x),Math.abs(y)):r0
    return [x*radius,y*radius,depth]
  }
  const uv=p=>[.5-p[0]/(2*r0),.5-p[1]/(2*r0)]
  for(let i=0;i<n;i++){
    const a=circle(i,.349),b=circle(i+1,.349),c=circle(i,-.349),d=circle(i+1,-.349)
    u.face(a,circle(i,.349,true),circle(i+1,.349,true),b,stone)
    u.face(d,circle(i+1,-.349,true),circle(i,-.349,true),c,stone)
    u.face(a,b,d,c,wet)
    const s=circle(i,0),e=circle(i+1,0)
    u.face([0,0,0],e,s,null,stained,0,[[.5,.5],uv(e),uv(s)])
    if(i%4===0){
      const t=i*TAU/n
      const p=[Math.sin(t),Math.cos(t),0]
      u.tube(scale(p,r0*.568),scale(p,r0*.997),.027,tar,6)
    }
  }
  for(let s of [-1,1]){
    const g=new Frame(u,[0,0,.342*s],s===1?0:PI)
    rim(g,0,TAU,40,r0-.036,r0+.39,.167,.184,[ashlar,limestone,limestone])
    rim(g,0,TAU,56,r0+.376,r0+.513,.23,.237,ashlar)
    rim(g,0,TAU,56,r0+.518,r0+.653,.086,.103,limestone)
    rim(g,0,TAU,48,r0-.145,r0-.015,-.054,.128,soot)
    rim(g,0,TAU,72,r0-.081,r0+.046,.052,.157,limestone)
  }
  // The square infill ends below the roof line at its corners.
  for(let s of [-1,1]){
    const w=half+.26-panel
    f.box([s*(panel+w*.5),cy,end],[w,2*panel,.698],stone,true,0,3.97)
  }
  const floor=cy-panel
  f.box([0,floor*.5,end],[2*half+.52,floor,.698],stone,true,0,4.56)
  f.box([0,floor-.226,end],[2*half+.687,.231,.994],ashlar)
  f.box([0,1.147,end],[2*half+.529,2.304,.794],wet)
  f.obstacle(o,[2*panel,2*panel,.694],stone)
  const h=cy+panel
  for(let s of [-1,1]){
    const z=end+s*.349
    const a=[0,peak,z],b=[-half-.267,h,z],c=[half+.267,h,z]
    f.face(a,s===1?b:c,s===1?c:b,null,stone)
  }
}
export function parish(w){
  const f=new Frame(w,site,heading)
  f.box([0,.052,0],[half*2+.57,.288,2*end+.53],mat('cobbles',0xbbafa2,1.732),true,0,5.371)
  mariners(f)
}

