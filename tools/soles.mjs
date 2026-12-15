// Orthographic contact sheets from the underside of each highest-detail skin.
// Project in the space of one ankle. All six articulated pads share one stamp.
import {strict as assert} from 'node:assert'
import {writeFileSync} from 'node:fs'
import {crc32,deflateSync} from 'node:zlib'
import {character} from './character.mjs'
import {random,clamp} from '../world/build.js'

const actors=['Kit','Clerk','Toller','Creel']
const scale=500,width=128,height=256,stride=width*actors.length
const pixels=Buffer.alloc((stride+1)*height)
const randomValue=random(3559)
const smooth=(low,high,v)=>{
  const t=clamp((v-low)/(high-low))
  return t*t*(3-2*t)
}
function raster(map,a,b,c){
  const dx=b.x-a.x,dy=b.z-a.z,sx=c.x-a.x,sy=c.z-a.z
  const area=dx*sy-dy*sx
  if(Math.abs(area)<1e-6)return
  const x0=Math.max(0,Math.ceil(Math.min(a.x,b.x,c.x))),x1=Math.min(width-1,Math.max(a.x,b.x,c.x))
  const z0=Math.max(0,Math.ceil(Math.min(a.z,b.z,c.z))),z1=Math.min(height-1,Math.max(a.z,b.z,c.z))
  for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
    const u=((i-a.x)*sy-(j-a.z)*sx)/area,v=((j-a.z)*dx-(i-a.x)*dy)/area
    if(u<0||v<0||u+v>1)continue
    const k=i+j*width
    map[k]=Math.min(map[k],a.y+u*(b.y-a.y)+v*(c.y-a.y))
  }
}

async function sole(name){
  const {pose,lods}=await character(name)
  const pad=name==='Creel'
  const mark=pose.reset().fk().at(pad?'Pad0L':'Ankle_L')
  const theta=pad?Math.atan2(mark.x*.82,mark.z*1.347):0
  const cos=Math.cos(theta),sin=Math.sin(theta)
  const mesh=lods[0].geometry
  const pos=mesh.attributes.position,triangles=mesh.index.array
  const floor=new Float32Array(width*height).fill(.25)
  const cloud=[]
  for(let k=0;k<pos.count;k++){
    const y=pos.getY(k),x=pos.getX(k)-mark.x,z=pos.getZ(k)-mark.z
    if(y>.089||x*x+z*z>.39*.39)continue
    cloud[k]={x:(x*cos-z*sin)*scale+63.5,z:(z*cos+x*sin)*scale+87.5,y}
  }
  for(let k=0;k<triangles.length;k+=3){
    const a=cloud[triangles[k]],b=cloud[triangles[k+1]],c=cloud[triangles[k+2]]
    if(a&&b&&c)raster(floor,a,b,c)
  }
  return floor
}

for(const [index,name] of actors.entries()){
  const floor=await sole(name)
  const crab=name==='Creel',wide=name==='Toller'
  let black=0
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const k=j*width+i,h=floor[k]
    const x=(i-63.5)/scale,z=(j-87.5)/scale
    const contact=1-smooth(.006,crab?.038:.024,h)
    const r=Math.abs(x+.003)
    const seam=Math.sin((z+.56*r)*211)+.143*Math.sin(x*180)
    const gap=1-smooth(.019,.048,Math.abs(z-.031))
    let weight=1
    if(!crab){
      const rim=[-4,-4*width,4,4*width].some(o=>floor[k+o]>.05)
      // A grooved rubber tread, a worn heel, and a timber overshoe.
      if(index===0)weight=.226+.774*smooth(-.61,-.12,seam)*smooth(.003,.012,r)
      if(index===1)weight=.514+.486*smooth(-.47,.03,Math.cos(342*z+1.56*Math.sin(135*x)))
      if(wide)weight=.711+.289*Math.sin(539*x+.61*Math.sin(z*73))
      weight=(rim?.986:weight)*(1.-gap*(wide?.49:.817))
      weight*=1.-.68*smooth(.073,.134,z)*smooth(.008,.052,-x)*smooth(.184,.128,z)
    }
    const p=clamp(contact*weight*randomValue(.712,1.19))
    if(p>.23)black++
    pixels[j*(stride+1)+1+index*width+i]=Math.round(255*p)
  }
  console.log(name,black*4,'mm² in contact')
  assert(black>(crab?700:3000)&&black<18000)
}

// Store the exact linear masks, one byte per sample, without colour conversion.
function word(n){const b=Buffer.alloc(4);b.writeUInt32BE(n);return b}
function chunk(tag,bytes){
  const record=Buffer.concat([Buffer.from(tag),bytes])
  return Buffer.concat([word(bytes.length),record,word(crc32(record))])
}
writeFileSync('public/cast/soles.png',Buffer.concat([
  Buffer.from('89504e470d0a1a0a','hex'),
  chunk('IHDR',Buffer.concat([word(stride),word(height),Buffer.from([8,0,0,0,0])])),
  chunk('IDAT',deflateSync(pixels,{level:9})),chunk('IEND',Buffer.alloc(0))
]))
