// Chord-length parameterisation of a rounded path. Knots may also carry
// extra scalars, such as radii. Smooth all of them on the same clock.
import {clamp,len,sub} from './build.js'
import {trim} from './form.js'

export function path(nodes){
  const knots=[0]
  for(let k=1;k<nodes.length;k++){
    const d=len(sub(nodes[k],nodes[k-1]))
    if(!(d>.000001))throw Error('Duplicate organic section at '+nodes[k])
    knots.push(knots[k-1]+Math.sqrt(d))
  }
  const slopes=nodes.map((row,k)=>{
    const p=Math.max(0,k-1),q=Math.min(nodes.length-1,k+1)
    return row.map((_,j)=>(nodes[q][j]-nodes[p][j])/(knots[q]-knots[p]))
  })
  const end=knots.at(-1)
  return t=>{
    const at=clamp(t)*end
    let k=1
    while(k<knots.length-1&&knots[k]<at)k++
    const d=knots[k]-knots[k-1],v=(at-knots[k-1])/d,u=1-v
    const p=nodes[k-1],q=nodes[k]
    const a=u*u*(1+2*v),b=v*v*(1+2*u),c=u*u*v*d,e=-v*v*u*d
    return p.map((x,i)=>x*a+q[i]*b+slopes[k-1][i]*c+slopes[k][i]*e)
  }
}

export function branch(f,nodes,material,n=9,sides=7){
  const curve=path(nodes)
  const rows=Array.from({length:n+1},(_,i)=>curve(i/n))
  trim(f,rows.map(p=>p.slice(0,3)),i=>Math.max(.001,rows[i][3]),material,sides,false,null,true)
}

export function shape(f,p,axes,diameters,material,n=10,m=6){
  const bands=[]
  const [a,b,c]=diameters.map(v=>v*.5)
  const [u,v,w]=axes
  for(let i=0;i<=m;i++){
    const lat=Math.PI*(i/m-.5)
    const r=Math.max(.004,Math.cos(lat)),s=Math.sin(lat)
    const band=[]
    for(let j=0;j<n;j++){
      const co=Math.cos(j*Math.PI*2/n),si=Math.sin(j*Math.PI*2/n)
      const x=r*co,y=s,z=r*si
      const pos=p.map((q,k)=>q+u[k]*a*x+v[k]*b*y+w[k]*c*z)
      const normal=p.map((_,k)=>u[k]*x/a+v[k]*y/b+w[k]*z/c)
      const norm=len(normal)
      band.push({pos,n:normal.map(q=>q/norm)})
    }
    bands.push(band)
  }
  for(let i=0;i<m;i++)for(let j=0;j<n;j++){
    const k=(j+1)%n
    const quad=[bands[i][j],bands[i+1][j],bands[i+1][k],bands[i][k]]
    f.face(...quad.map(q=>q.pos),material,0,
      [[j/n,i/m],[j/n,(i+1)/m],[(j+1)/n,(i+1)/m],[(j+1)/n,i/m]],quad.map(q=>q.n))
  }
}
