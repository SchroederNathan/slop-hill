// Waterlogged leaves. Meshes share a central ridge. Each pair of lobes
// rises clear of the ground by a different amount as its edge dries out.
import {District,finishes,mat,random} from './build.js'

const colours=[0xae8236,0x75632e,0xbb5721,0x99854a,0x896342]
const profiles=[
  [.028,.174,.352,.441,.488,.416,.372,.264,.155,.041,.018],
  [.014,.126,.271,.368,.427,.489,.454,.338,.196,.072,.019],
  [.016,.279,.447,.267,.457,.331,.461,.214,.265,.103,.018],
  [.037,.237,.377,.271,.411,.494,.369,.403,.183,.092,.011],
  [.017,.237,.33,.46,.49,.476,.35,.224,.126,.058,.013],
]
export const firstLeaf=12
export function leaf(k){
  const w=new District(),r=random(k*791+185)
  const m={...mat('leaves',colours[k]),layer:finishes.LITTER}
  const section=(t,x,side)=>{
    const fold=side>0?.75:1
    const h=Math.sin(4.2*t+k)-Math.sin(k)
    return [.056*h+x,.042+.46*(t-.47)**2+Math.abs(x)*fold*(.42+.372*Math.cos(k+3.8*t)),t-.5]
  }
  const rows=profiles[k].map((width,i)=>{
    const t=i/10
    return [-1,0,1].map(s=>section(t,width*s*r(.876,1.053),s))
  })
  for(let j=0;j<10;j++)for(let i=0;i<2;i++){
    const uv=(s,t)=>[(i+s)*.5,(j+t)*.1]
    w.face(rows[j][i],rows[j+1][i],rows[j+1][i+1],rows[j][i+1],m,0,[uv(0,0),uv(0,1),uv(1,1),uv(1,0)])
  }
  w.face(rows[0][0],rows[0][2],[.031,.086,-.676],null,m,0,[[.46,0],[.54,0],[.5,-.17]])
  return [...w.finish().groups.values()][0]
}

export function windfall(w,p,width,length,yaw,n,r,surface){
  const c=Math.cos(yaw),s=Math.sin(yaw)
  for(let i=0;i<n;i++){
    const t=r(),a=r(0,Math.PI*2)
    const x=Math.sqrt(t)*Math.cos(a)*width,z=Math.sqrt(t)*Math.sin(a)*length
    const u=p[0]+x*c+z*s,v=p[2]+z*c-x*s
    const y=surface(u,v)
    const q=[u,y+r(.003,.009)*(1.34-t),v]
    const k=Math.floor(r()*profiles.length)
    const b=r(.065,.184)*(k===2?1.28:1)
    const leaf={id:firstLeaf+k,p:q,s:[b*(k===2?.91:.556),r(.016,.069),b],
      yaw:yaw+r(-2.387,2.387),tilt:r(-.068,.076),roll:r(-.128,.153)}
    if(y===Infinity)continue
    if(y>.034&&(Math.abs(surface(u+b*.41,v)-y)>.086||Math.abs(surface(u-b*.41,v)-y)>.086||
      Math.abs(surface(u,v-b*.41)-y)>.086||Math.abs(surface(u,v+b*.41)-y)>.086))continue
    w.pieces.push(leaf)
  }
}
