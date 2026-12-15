// Climbing stems, in the local coordinates of the pipe or vehicle they
// cling to. Two folded faces per leaf meet along its stiff central vein.
import {mat,random,scale,add,mix,sub,len,unit,cross,TAU,X,Y,Z,clamp} from './build.js'
const shoot=mat('bark',0x8a8142,.324)
const stem=mat('bark',0x9f945e,.477)
const colours=[0xd3dd99,0xece7b8,0x8cab87,0xbcc788,0x87a48b,0xd1b078,0xe8d890]
const leaf=colours.map(c=>({...mat('leaves',c,1,'leaf'),layer:123}))

function blade(w,p,axis,normal,size,r,k){
  const width=r(.733,1.061)*size
  const a=scale(unit(cross(axis,normal)),width*.5)
  const d=scale(unit(axis),size)
  const n=unit(cross(a,d))
  const end=add(p,d,1)
  const rib=add(end,n,r(-.148,.057)*size)
  const roll=r(-.184,.252),fold=r(-.19,.168)
  const col=k===1?leaf[5]:leaf[Math.floor(r(0,5))]
  const uv=(s,t)=>[(k%2+.004+.992*s)*.5,((k>>1)+.004+.992*t)*.5]
  for(const s of [-1,1]){
    const u=s<0?0:1
    const a0=add(add(p,a,s),n,size*(fold+roll*s))
    const a1=add(add(end,a,s),n,size*(fold+roll*s*.627))
    if(s<0)w.face(a0,p,rib,a1,col,0,[uv(u,1),uv(.5,1),uv(.5,0),uv(u,0)])
    else w.face(p,a0,a1,rib,col,0,[uv(.5,1),uv(u,1),uv(u,0),uv(.5,0)])
  }
}

// At each node two young leaves face away from the supporting surface.
// Older shoots have already lost some of the shaded leaves near the base.
function runner(w,r,at,n,volume,thick=.007){
  let [p]=at(0)
  const lean=r(-.33,.46),sparse=r(.036,.33)
  for(let i=1;i<=n;i++){
    const t=i/n
    const [q,out]=at(t)
    const tangent=unit(sub(q,p)),normal=unit(out),along=unit(cross(tangent,normal))
    const width=thick*(1.047-.769*t)
    if(len(sub(p,q))>.0005)w.tube(p,q,width,i<n*.57?stem:shoot,4,width*.913)
    for(let j=0;j<2;j++){
      const s=(i+j)%2===0?1:-1
      if(j===1&&r()<.51||r()<sparse*(1-t*.78))continue
      const growth=r(.054,.158)*volume*(1-.627*t*t*t)
      const start=mix(p,q,j===1?.727:.303)
      const aim=add(add(scale(tangent,r(-.31,.876)+lean),along,s*r(.431,1.017)),normal,r(.094,.81))
      const tilt=add(add(normal,tangent,r(-.266,.443)),along,r(-.642,.642))
      const k=r()<.077?1:r()<.47?0:r()<.5?2:3
      blade(w,start,aim,tilt,growth,r,k)
    }
    p=q
  }
}

export function pipeGrowth(f,x,z,side,h,seed){
  if(f.baking)return
  const r=random(seed)
  const length=r(3.521,Math.min(h,11.603))
  const rate=r(1.42,3.261)
  const phase=r(0,TAU)
  f.detail(39,()=>{
    const helix=(y,k)=>{
      const a=phase+k*2.094+y*rate+.433*Math.sin(y*2.98+k)
      const axis=[Math.cos(a),0,Math.sin(a)]
      const offset=.108+.009*Math.sin(y*4.75)
      const centre=[x-side*.061,y,z+.067]
      return [add(centre,axis,offset),axis]
    }
    for(let k=0;k<3;k++){
      const l=length*(k===0?1:r(.261,.951))
      runner(f,r,t=>helix(.11+t*l,k),Math.ceil(l/.075),r(.661,1.143))
    }
    // A main stem crosses the masonry. Offshoots part company at
    // different heights. The youngest tips are still hanging loose.
    for(let k=0;k<4;k++){
      const y=r(.72,Math.min(4.086,length))
      const [p]=helix(y,0)
      const dx=r(.379,1.337)*-side
      const dy=k===0?r(-.741,-.476):r(.315,1.471)
      const a=r(-.21,.19)
      runner(f,r,t=>{
        const u=t*t
        const q=[p[0]+dx*(t*.31+u*.69)+.063*Math.sin(12*t),p[1]+dy*t+a*Math.sin(7*t),
          p[2]+(.411-p[2])*t+.067*Math.sin(5*t)]
        return [q,[Math.sin(5*t)*.471,.24,1]]
      },Math.ceil(Math.hypot(dx,dy)/.074),r(.771,1.174),.005)
    }
  })
}

export function entangle(f,side,style,seed,bonnet){
  if(f.baking)return
  const r=random(seed)
  f.detail(29,()=>{
    const wall=scale(X,side)
    for(let k=0;k<5;k++){
      const a=r(.663,1.012),strength=r(.516,1.03)
      const drift=r(-.212,.182)
      // Follow the body panel between the wheel arch and the door.
      const route=t=>[[side*(.921+.023*Math.sin(11*t+k)),.024+t*.892,
        a+.053*Math.sin(12*t)+drift*t],wall]
      runner(f,r,route,17,strength)
      const [at]=route(1)
      if(k===3)continue
      const dx=r(.338,1.241),dz=r(.688,2.114-at[2])
      const offset=r(-.143,.113)
      const tip=t=>{
        const z=at[2]+dz*t+offset*Math.sin(t*6)
        const move=clamp((z-.871)*3.49)
        const s=side*(1+move*(-dx*t+.058*Math.sin(11*t)))
        const start=mix(at,add(bonnet(style,s,z),Y,.018),clamp(t*5.77))
        start[2]=z
        return [start,mix(wall,Y,clamp(t*5.91))]
      }
      runner(f,r,tip,32,strength,.0049)
    }
    for(let i=0;i<3;i++){
      const a=r(-.859,-.079),reach=r(.27,1.209)
      runner(f,r,t=>[[side*(.928+.013*Math.cos(11*t)),.072+.636*t+.053*Math.sin(8*t),
        a+t*reach+.089*Math.sin(t*13)],wall],17,r(.542,.951),.006)
    }
  })
}
