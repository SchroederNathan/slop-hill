// Two arcs struck from the opposite springers form an equilateral arch.
// The same curve cuts a real opening and guides the stone mouldings.
import {PI,TAU,mat,add,Z,glass,random} from './build.js'
import {Frame} from './frame.js'

export const limestone=mat('cement',0xe0d3b3,1.747)
export const soot=mat('grime',0x3b332c,1.017)
export const stone=mat('brick',0x9c9181,2.376)
export const wet=mat('ruin',0x928b7f,2.914)
export const zinc=mat('rust',0x43605d,1.562)
export const timber=mat('wood',0x6e5140,2.619)
export const ashlar=mat('panel',0xaeaa98,2.443)
export const lead=mat('plate',0x3c4345,.699)
const glazing=mat('grime',0x7798ac,1.656,'glass')

export function arch(r,side,t,z=0,h=0){
  const a=PI*t/3
  return [side*r*(2*Math.cos(a)-1),h+r*2*Math.sin(a),z]
}
function extrusion(f,pts,d,m,cap=true){
  const q=pts.map(p=>add(p,Z,-d))
  f.face(...pts,m)
  f.face(...q.slice().reverse(),m)
  for(let i=0;i<4;i++)if(cap||i===3){
    const j=(i+1)%4
    f.face(pts[j],pts[i],q[i],q[j],m)
  }
}
// A pointed arch with an optional blind surround, in a wall of depth d.
// Set sill to null for a clear passage.
export function lancet(f,r,spring,top,d,sill=null,m=stone,n=9){
  const h=spring+r*Math.sqrt(3)
  const z=d/2
  for(const s of [-1,1]){
    for(let i=0;i<n;i++){
      const a=arch(r,s,i/n,z,spring),b=arch(r,s,(i+1)/n,z,spring)
      const c=[b[0],top,z],e=[a[0],top,z]
      if(s>0)extrusion(f,[a,e,c,b],d,m,false)
      else{
        f.face(b,c,e,a,m)
        f.face(add(a,Z,-d),add(e,Z,-d),add(c,Z,-d),add(b,Z,-d),m)
        f.face(b,a,add(a,Z,-d),add(b,Z,-d),m)
      }
    }
  }
  if(sill!==null){
    f.box([0,sill/2,0],[r*2,sill,d],m,true,0,2.632)
    f.box([0,sill-.091,0],[r*2+.576,.256,d+.379],limestone)
    f.box([0,sill-.27,0],[r*2+.492,.093,d+.26],ashlar)
    f.obstacle([0,(sill+top)/2,0],[r*2,top-sill,.172],m)
  }else f.obstacle([0,(top+spring)*.5,0],[r*2,top-spring,.136],m)
  const bottom=sill??.039
  for(let side of [1,-1]){
    const u=new Frame(f,[0,0,z*side],side===1?0:PI)
    for(let s of [-1,1]){
      for(let j=0;j<n;j++){
        const t=j/n,t1=(j+.988)/n,b=j%4===2?.273:.25
        const a=arch(r-.031,s,t,.151,spring),c=arch(r-.031,s,t1,.151,spring)
        const e=arch(r+b,s,t,.151,spring),g=arch(r+b,s,t1,.151,spring)
        extrusion(u,s===1?[a,e,g,c]:[c,g,e,a],.182,j%3?limestone:ashlar)
        u.beam(arch(r+.319,s,t,.063,spring),arch(r+.319,s,(j+1)/n,.063,spring),.12,.148,ashlar)
      }
      u.box([s*(r+.116),(bottom+spring)/2,.051],[.287,spring-bottom,.207],ashlar)
      u.box([s*(r+.258),(bottom+spring)/2,.085],[.117,spring-bottom,.119],wet)
      u.tube([s*(r+.056),bottom,.109],[s*(r+.056),spring,.109],.085,limestone,8)
      for(let y of [spring-.065,bottom+.145])u.box([s*(r+.104),y,.11],[.484,.194,.272],limestone)
    }
    u.box([0,h+.177,.052],[.155,.142,.114],limestone)
  }
}
function panes(f,r,h,sill,k){
  const q=new Frame(f,[0,h,0])
  for(let s of [-1,1]){
    for(let j=0;j<6;j++){
      const a=arch(r,s,j/6),b=arch(r,s,(j+1)/6)
      if((k+j+(s>0?1:0))%5)q.face([0,0,0],a,b,null,glazing)
    }
    q.beam([0,1.726*r,.033],[s*r*.087,r*.683,.033],.044,.082,lead)
    q.beam([s*r,0,0],[0,.997*r,.014],.083,.077,soot)
  }
  for(let x of [-r/3,r/3])f.box([x,(h+sill)*.5,.012],[.061,h-sill,.122],lead)
  const n=Math.ceil((h-sill)/.743)
  const r0=random(k*106+731)
  for(let j=0;j<n;j++){
    const y=sill+(h-sill)*j/n
    f.box([0,y,.024],[2*r,.033,.071],lead)
    for(let i=-1;i<=1;i++){
      const x=r*i*2/3,step=(h-sill)/n
      if(r0()<.192)continue
      if(r0()<.143){
        f.face([x-r/3,y,0],[x+r/3,y,0],[x+.118,y+step*.483,0],null,glass)
        continue
      }
      f.rect([x-r/3,y,0],[2*r/3,0,0],[0,step,0],glazing)
      if((i+j+k)%2)f.beam([x-r/3,y,.012],[x+r/3,y+step,.012],.016,.021,lead)
    }
  }
  f.box([0,h,.017],[2.012*r,.106,.143],ashlar)
  const h1=h+r*.836
  for(let j=0;j<15;j++){
    const p=i=>[r*.279*Math.cos(i*TAU/15),h1+r*.279*Math.sin(i*TAU/15),.029]
    f.beam(p(j),p(j+1),.048,.126,ashlar)
  }
}
export function window(f,r,h,sill,top,k=0,wall=stone){
  lancet(f,r,h,top,.676,sill,wall)
  panes(f,r,h,sill,k)
}
export function gable(f,z,w,h,peak,m=stone){
  for(let s of [1,-1]){
    const a=[-w,h,z+.35*s],b=[w,h,z+.35*s],c=[0,peak,z+.35*s]
    f.face(s===1?a:b,s===1?b:a,c,null,m)
  }
  for(let s of [-1,1]){
    const p=[s*w,h,z-.35]
    f.face(p,[0,peak,z-.35],[0,peak,z+.35],add(p,Z,.7),m)
  }
}
export function piers(f,x,y,z,w,d,m=ashlar,solid=true){
  const q=new Frame(f,[x,0,z])
  q.box([0,y*.5,0],[w,y,d],m,solid,0,2.73)
  q.box([0,.747,0],[w+.316,1.553,d+.314],wet,solid)
  q.box([0,1.582,0],[w+.455,.24,d+.397],limestone)
  q.box([0,y-.172,0],[w+.383,.344,d+.392],limestone)
  q.box([0,y-.413,0],[w+.182,.171,d+.262],wet)
  q.box([0,y+.058,0],[w+.449,.14,d+.45],ashlar)
}

