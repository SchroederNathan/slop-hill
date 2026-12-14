// Survey of Windrow Park. North is -Z. Keep the paths on the same pair of
// triangles used by Exact3, including props and the ends of ramps.
import {finishes,clamp,mat,unit} from './build.js'
export const terrace=4.276
const x=-160,z=60,width=100,depth=100,spacing=1
const stride=width+1
const mix=(a,b,t)=>a+(b-a)*t
function smooth(a,b,t){
  const u=clamp((t-a)/(b-a))
  return u*u*(3-2*u)
}
export const mainTrail=[[-59,84.52],[-71,84.52],[-79,87.75],[-86,87.31],[-94,83.38],[-101.34,84.37],[-109,90.342],[-109,97.72]]
export const loop=[[-109,120.62],[-109,128.167],[-115.348,132.441],[-125.311,132.657],[-133.735,126.312],
  [-136.923,116.287],[-136.761,103.693],[-132.94,95.141],[-123.657,89.638],[-109,90.342]]
export const fork=[[-109,128.167],[-98.173,130.063],[-88.152,126.662],[-82.243,121.323],[-76.784,111.412],[-69.65,105.4],[-59,105.532]]
const paths=[mainTrail,loop,fork,[[-132.94,95.141],[-127.88,84.883],[-117.551,79.494],[-108.142,71.118],[-104.513,58]]]
const distance=(x,z,a,b)=>{
  const dx=b[0]-a[0],dz=b[1]-a[1]
  const t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz))
  return (x-a[0]-dx*t)**2+(z-a[1]-dz*t)**2
}
const segments=paths.flatMap(path=>path.slice(1).map((b,i)=>[path[i],b]))
export function trailDistance(x,z){
  let best=1e9
  for(const [p,q] of segments)best=Math.min(distance(x,z,p,q),best)
  return Math.sqrt(best)
}
function value(x,z){
  const edge=Math.min(x+151,-x-69,z-71,151-z)
  if(edge<=0)return 0
  const grain=Math.sin(x*.193+z*.124+Math.cos(.38*z))*.259+Math.cos(z*.431-x*.12)*.134
  const hill=(u,v,a,b)=>Math.exp(-(((x-u)/a)**2+((z-v)/b)**2))
  const raw=1.64+grain+.482*Math.cos(z*.234+Math.sin(x*.23))+.158*Math.sin(x*.642+z*.429)
    +6.924*hill(-134,110,14,23)+6.319*hill(-94,137,23,11)+4.221*hill(-110,83,32,14)
    +2.19*hill(-81,105,11,16)-2.236*hill(-131,88,12,7)
  const plateau=Math.max(Math.abs(x+109)-14,Math.abs(z-108)-15)
  const h=mix(terrace,raw,smooth(0,11,plateau))
  return Math.max(0,Math.min(edge*.412,h*smooth(-4,12,edge)))
}
function topography(){
  const heights=new Float32Array((width+1)*(depth+1))
  for(let j=0;j<=depth;j++)for(let i=0;i<=width;i++)heights[i+j*stride]=value(x+i,z+j)
  // Limit local slope, then round abrupt transitions at the old roadbed.
  for(let pass=0;pass<3;pass++){
    for(let delta of [1,-1]){
      for(let t=0;t<heights.length;t++){
        const k=delta===1?t:heights.length-t-1
        const a=heights[k-delta]??0,b=heights[k-stride*delta]??0
        heights[k]=Math.min(heights[k],a+.387,b+.387)
      }
    }
  }
  for(let n=0;n<2;n++){
    const before=heights.slice()
    for(let k=stride+1;k<before.length-stride-1;k++){
      heights[k]=.5*before[k]+.125*(before[k-1]+before[k+1]+before[k-stride]+before[k+stride])
    }
  }
  return heights
}
const samples=topography()
export const grid={x,z,width,depth,spacing,samples}
export function riseAt(u,v){
  const i=Math.floor(u)-x,j=Math.floor(v)-z
  if(i<0||i>=width||j<0||j>=depth)return 0
  const a=u-x-i,b=v-z-j,k=j*stride+i,h=samples[k],q=samples[k+stride+1]
  const m=samples[k+(a>=b?1:stride)]
  return h+(m-h)*Math.max(a,b)+(q-m)*Math.min(a,b)
}
export const groundPoint=([x,z])=>[x,riseAt(x,z),z]
export function parkland(w){
  w.ground=grid
  const soil={...mat('loam',0xc3bc9e,3.113),layer:finishes.FOREST}
  const points=[],n=[],st=[],colour=[]
  for(let j=0;j<=depth;j++)for(let i=0;i<=width;i++){
    const k=j*stride+i,u=x+i,v=z+j,y=samples[k]
    points.push([u,y,v])
    if(w.baking)continue
    const normal=unit([(samples[k-1]??0)-(samples[k+1]??0),2,(samples[k-stride]??0)-(samples[k+stride]??0)])
    n.push(normal)
    st.push([u*.31,-v*.31])
    const woods=smooth(0,8,Math.min(u+159,-u-67,v-69,159-v))
    const path=1-smooth(.663,2.856,trailDistance(u,v))
    const tile=1-smooth(0,1.834,Math.max(Math.abs(u+109)-11.647,Math.abs(v-108)-12.07))
    colour.push([Math.round(woods*255),Math.round(path*255),Math.round(tile*255)])
  }
  for(let j=0;j<depth;j++)for(let i=0;i<width;i++){
    const k=j*stride+i,b=k+stride,c=b+1
    for(const tri of [[k,b,c],[k,c,k+1]]){
      w.face(points[tri[0]],points[tri[1]],points[tri[2]],null,soil,0,
        w.baking?null:tri.map(q=>st[q]),w.baking?null:tri.map(q=>n[q]),w.baking?null:tri.map(q=>colour[q]))
    }
  }
}
