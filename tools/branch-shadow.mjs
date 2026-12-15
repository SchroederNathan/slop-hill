// Estimate the fraction of the sky each shoot can see within its own
// tree. Integrate optical depth in a common density field for all LODs.
// This is the missing scale between the leaf normal and the town-wide GI.
import {clamp} from '../world/build.js'

export function crownLight(points,radius){
  const n=32,plane=n*n,volume=plane*n
  const density=new Float32Array(volume),visible=new Float32Array(volume)
  const base=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity]
  for(let i=0;i<points.length;i++){
    base[i%3]=Math.min(base[i%3],points[i])
    high[i%3]=Math.max(high[i%3],points[i])
  }
  const scale=(n-5)/Math.max(...high.map((q,k)=>q-base[k]))
  const coord=(x,d)=>clamp(2+(x-base[d])*scale,0,n-1.01)
  function sample(grid,x,y,z,add){
    const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z)
    x-=i;y-=j;z-=k
    const offset=i+n*j+plane*k
    let result=0
    for(let b=0;b<8;b++){
      const l=offset+(b&1)+((b&2)?n:0)+((b&4)?plane:0)
      const w=(b&1?x:1-x)*(b&2?y:1-y)*(b&4?z:1-z)
      if(add)grid[l]+=add*w
      else result+=w*grid[l]
    }
    return result
  }
  // Two dominant sprays per point, with roughly 25% alpha coverage and
  // a mean cosine of 0.5. Half the projected area falls in the other spray.
  for(let i=0;i<points.length;i+=3){
    sample(density,coord(points[i],0),coord(points[i+1],1),coord(points[i+2],2),.534*(radius*scale)**2)
  }
  const samples=48
  const directions=Array.from({length:samples},(_,j)=>{
    const phi=j*2.3999632297
    const y=(j+.5)/samples
    const r=Math.sqrt(1-y*y)
    return [Math.sin(phi)*r,y,Math.cos(phi)*r]
  })
  for(let i=0;i<volume;i++){
    const x=i%n,y=(i/n|0)%n,z=i/plane|0
    let v=0
    for(const [u,a,w] of directions){
      let tau=0
      for(let t=.71;t<52;t+=1.164){
        const X=x+u*t,Y=y+a*t,Z=z+w*t
        if(X<0||Y<0||Z<0||X>=n-1||Y>=n-1||Z>=n-1)break
        tau+=1.164*sample(density,X,Y,Z,0)
        if(tau>6.)break
      }
      v+=Math.exp(-tau)
    }
    visible[i]=v/samples
  }
  return (x,y,z)=>sample(visible,coord(x,0),coord(y,1),coord(z,2),0)
}
