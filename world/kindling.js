// Three crossed layers in the stove and a clinker bed below the kindling.
// Use the length of each split for the glowing grain, with a separate cut
// on each end so the burnt sapwood continues around the rim.
import {mat,finishes,TAU,random} from './build.js'
import {Frame} from './frame.js'
import {loft} from './form.js'
const char={...mat('bark',0x443d35,.346),layer:finishes.CINDER}
const coat=(heat,ash,seed)=>({...char,t:[heat,ash,seed]})

function split(f,p,yaw,pitch,s,len,radius,heat,r){
  const n=9,phase=r(-.23,.19)
  const logs=new Frame(f,p,yaw)
  const seed=Math.floor(r(0,256))
  const profile=Array.from({length:n},(_,k)=>{
    const a=k/n*TAU+phase,d=radius*r(.79,1.119)
    return [Math.cos(a)*d,Math.sin(a)*d,r(-.012,.013),r(-.014,.014)]
  })
  const axis=(x,y,z)=>[x*s,(y+z*pitch)*s,z*s]
  const rows=[0,.081,.362,.712,.893,1].map((v,i)=>profile.map(([x,y,a,b])=>{
    const k=(i===0||i===5?r(.687,.94):r(.97,1.041))
    return axis(x*k,y*k,(v-.5)*len+(i===0?a:i===5?b:0))
  }))
  const fuel=coat(heat,74,seed),rim=coat(heat*.828,137,seed)
  loft(logs,rows,(i,j)=>j===0||j===4?rim:fuel,{
    closed:true,fold:[3,4,8],uv:(p,i,j)=>[i/n,p[2]/(.344*s)+.5]
  })
  for(let k of [0,1]){
    const end=rows[k*5],c=axis(0,0,(k-.5)*len)
    const cut=coat(heat*.937,216,seed)
    const uv=p=>[.5+p[0]/(2*radius*s),.5+p[1]/(2*radius*s)-c[1]/(2*radius*s)]
    for(let i=0;i<n;i++){
      const a=end[(i+1-k)%n],b=end[(i+k)%n]
      logs.face(c,a,b,null,cut,0,[[.5,.5],uv(a),uv(b)])
    }
  }
}

export function kindling(w,p,s,angle){
  const f=new Frame(w,p,angle)
  const rng=random(3464+Math.round(p[2]*28))
  const at=(x,y,z)=>[s*x,s*y,s*z]
  f.tube(at(0,.603,0),at(0,.709,0),.27*s,coat(179,78,13),15,.267*s,true)
  for(let i=0;i<8;i++){
    const a=i*TAU/8
    const q=at(.197*Math.cos(a),rng(.732,.768),.197*Math.sin(a))
    split(f,q,-a,rng(-.137,.157),s,rng(.095,.173),rng(.037,.053),rng(191,249),rng)
  }
  for(let k=0;k<3;k++){
    const axis=new Frame(f,at(0,.763+.079*k,0),k*1.941+.353)
    for(let i=0;i<(k===0?3:2);i++){
      const x=(i-(k===0?1:.5))*.137
      const from=at(x,rng(-.011,.012),rng(-.027,.024))
      split(axis,from,rng(-.134,.131),rng(-.129,.097),s,
        rng(.306,.382),rng(.037,.053),rng(166,244)-k*27,rng)
    }
  }
}
