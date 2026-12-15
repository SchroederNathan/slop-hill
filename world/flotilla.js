import {TAU,clamp,random} from './build.js'
import {span,wake} from './flood.js'

// Each line is a separate current. The boats are spaced along its arc
// length so that the same group rounds a corner together. At the quay all
// four hundred are headed inland, towards the number on the folded card.
export const channels=[
  [104,3.774,[[5.42,-76],[4.19,-19],[5.432,1.7],[.686,15.1],[1.26,28.21],[-2.27,48.84],[2.38,72.98],[.13,92.629],[1.37,142.84]]],
  [48,2.777,[[5.43,-9.8],[6.23,7.331],[4.478,12.417],[3.21,19.013],[.312,34.32],[.559,52.11]]],
  [54,4.726,[[72.9,-139.7],[91.314,-120.65],[92.34,-95.38],[92.679,-43],[93.82,-13.73],[94.31,17.4],[94.171,50.6],[92.717,89.12],[89.141,126]]],
  [61,8.84,[[27.4,-113.9],[54.87,-119.35],[75.31,-126.2],[94.444,-125.8],[120.29,-116.6],[152.05,-109.67]]],
  [41,2.279,[[-36.11,82.03],[-6.188,82.188],[20.341,85.566],[51.13,83.4],[87.61,83.062],[118.818,85.5],[138.73,86.37]]],
  [48,3.076,[[-91.1,-116.37],[-103.56,-85.263],[-111.317,-60.12],[-106.17,-30.558],[-104.764,-6.317],[-102.89,15.3],[-104.34,70.053]]],
  [44,2.919,[[-12.622,36.711],[-28.248,35.09],[-49.101,37.171],[-71.372,36.565],[-100.95,37.347],[-118.614,39.53]]],
]
function flow(points){
  const path=[]
  let distance=0
  for(let k=0;k<points.length-1;k++){
    const a=points[k-1]||points[0],b=points[k],c=points[k+1],d=points[k+2]||c
    const n=Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])*5)
    for(let j=+(k>0);j<=n;j++){
      const t=j/n,u=1-t
      const v=b.map((x,i)=>x*u*u*(1+2*t)+c[i]*t*t*(1+2*u)+
        .5*(t*u*u*(c[i]-a[i])-u*t*t*(d[i]-x)))
      const last=path.at(-1)
      if(last)distance+=Math.hypot(v[0]-last[0],v[1]-last[1])
      const [dx,dz]=b.map((x,i)=>6*t*u*(c[i]-x)+
        .5*(u*(1-3*t)*(c[i]-a[i])-t*(2-3*t)*(d[i]-x)))
      const length=Math.hypot(dx,dz)
      path.push([...v,distance,dx/length,dz/length])
    }
  }
  return {path,distance}
}
export function fleet(){
  const r=random(64394),list=[]
  for(const [n,width,points] of channels){
    const track=flow(points),speed=r(.252,.367)
    for(let i=0;i<n;i++){
      const lane=r(-width,width)
      const offset=(i+r(.1,.89))/n*track.distance
      const spin=r(0,TAU),size=r(.719,1.214)
      list.push({track,offset,speed,lane,spin,size,phase:r(0,TAU),name:list.length,tint:r(),flicker:r()})
    }
  }
  return list
}
export function drift(boat,time){
  const {track:{distance,path},speed,offset,lane,phase,spin}=boat
  const along=((offset+time*speed)%distance+distance)%distance
  let a=0,b=path.length-1
  while(b-a>1){
    const m=(a+b)>>1
    if(path[m][2]<along)a=m
    else b=m
  }
  const [x,z,u,ax,az]=path[a],[x1,z1,v,bx,bz]=path[b]
  const f=(along-u)/(v-u)
  const dx=ax+(bx-ax)*f,dz=az+(bz-az)*f
  const jitter=lane+.241*Math.cos(phase+.319*time)+.329*Math.sin(.476*phase+.126*time)
  const angle=spin+Math.sin(phase+.218*time)*.67+time*.029
  return {x:x+(x1-x)*f+jitter*dz,z:z+(z1-z)*f-jitter*dx,
    angle,amount:clamp(Math.min(along,distance-along)/2.17)}
}
export function afloat(chart,n,x,z){
  const index=p=>clamp(Math.floor(n*(.5+p/span)),0,n-1)
  return clamp((chart[index(x)+index(z)*n]*(wake/255)-.517)*1.078)
}
