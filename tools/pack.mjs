import {crownLight} from './branch-shadow.mjs'
import {writeBundles} from './bundles.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {MeshoptEncoder as encoder,MeshoptSimplifier as simplify} from 'meshoptimizer'
import {add,clamp,scale,cross,unit,plus,sub,random,TAU} from '../world/build.js'

const file=(name)=>readFileSync('.work/salvage/'+name)
const read=(name,Type)=>{
  const data=file(name)
  return new Type(data.buffer,data.byteOffset,data.byteLength/Type.BYTES_PER_ELEMENT)
}
const data=JSON.parse(file('parts.json'))
await Promise.all([encoder.ready,simplify.ready])
const chunks=[]
let cursor=0
function packageData(bytes){
  const section=[cursor,bytes.length]
  chunks.push(bytes)
  cursor+=bytes.length
  return section
}
// Repeated cards all through a crown read as planes when viewed edge-on.
// Curl each near shoot back around its midrib. Retain the primary spray,
// angle and origin when simplifying the same cluster farther from the eye.
function crown(k,lod,indices,vertices){
  const centres=read(k+'.centres',Float32Array)
  const big=k==='jacaranda_tree',r=random(big?3287:2487)
  const layerBias=big?.774:k==='tree_small_02'?.383:k==='island_tree_01'?.87:.147
  for(let i=0;i<centres.length;i+=3){
    const p=[centres[i],centres[i+1],centres[i+2]]
    const direction=unit(sub(p,big?[0,9,0]:[0,2.18,.173]))
    const normal=unit(add(direction,[r(-.58,.58),r(.035,.923),r(-.58,.58)],.92))
    const angle=r(0,TAU)
    for(let j=0;j<2;j++){
      const a=angle+j*r(1.08,1.85),tilt=r(-1.12,1.16)
      const radius=(big?.589:.167)*[1,1.284,2.01][lod]*r(.794,1.293)
      const layer=r()<layerBias?33:34
      const u=unit([Math.cos(a),r(-.427,.483),Math.sin(a)])
      const axis=[-Math.sin(a)*Math.sin(tilt),Math.cos(tilt),Math.cos(a)*Math.sin(tilt)]
      const n=unit(cross(u,axis)),v=cross(n,u)
      const curl=r(-.531,.531),sag=r(-.241,.232)
      if((lod&&j)||(lod===2&&(i/3)%4))continue
      const base=vertices.length/9
      const place=(x,y,t)=>{
        const q=add(add(add(p,u,radius*x),v,radius*y),n,radius*t)
        const outward=unit(add(add(normal,u,.347*x),v,.276*y))
        vertices.push(...q,...outward,x*.5+.5,.5-y*.5,layer)
      }
      place(-1,-1,-sag)
      place(1,-1,sag)
      place(1,1,-sag)
      place(-1,1,sag)
      if(lod===0){
        place(0,0,curl)
        for(let s=0;s<4;s++)indices.push(base+s,base+(s+1)%4,base+4)
      }else indices.push(base,base+1,base+2,base,base+2,base+3)
    }
  }
}
// Replace millions of photographed twig triangles by crossed boughs at
// occupied sample cells. Keep the direction and lengths of the real crown.
function boughs(k,lod,indices,vertices){
  const centres=read(k+'.centres',Float32Array)
  const texture=Number(file(k+'.branch'))
  const r=random(30641)
  const step=[1,2,5][lod]
  const n=[3,2,1][lod]
  for(let i=0;i<centres.length;i+=3){
    const p=[centres[i],centres[i+1],centres[i+2]]
    const a=Math.atan2(p[2],p[0])+r(-.287,.287)
    const t=Math.max(.52,1-.52*(p[1]/19)**3)
    const outward=[Math.cos(a),0,Math.sin(a)]
    const tangent=[-Math.sin(a),0,Math.cos(a)]
    for(let j=0;j<3;j++){
      const size=r(.408,.841)*t*[1,1.26,1.92][lod]
      const pitch=r(-.79,.39)+(j===2?.741:0)
      const angle=r(-.53,.53)+(j===0?0:j===1?1.44:-1.132)
      if(i/3%step||j>=n)continue
      const v=add(scale(outward,Math.cos(pitch)),[0,1,0],Math.sin(pitch))
      const u=add(scale(tangent,Math.cos(angle)),cross(v,tangent),Math.sin(angle))
      const normal=unit(add(outward,[0,.479,0],1))
      const base=vertices.length/9
      for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        const q=add(add(p,u,x*size*.99),v,y*size)
        if(k==='pine_tree_01')vertices.push(...q,...normal,.123+x*.101,.244-y*.193,texture)
        else vertices.push(...q,...normal,.472+x*.167,.588-y*.19,texture)
      }
      indices.push(base,base+1,base+2,base,base+2,base+3)
    }
  }
}

const log={}
for(const [k,{parts,size}] of Object.entries(data)){
  const tree=k==='jacaranda_tree'||k==='tree_small_02'||k.startsWith('island_tree_')
  const needle=k==='fir_tree_01'||k==='pine_tree_01'
  const openness=tree||needle?crownLight(read(k+'.centres',Float32Array),
    needle?.523:k==='jacaranda_tree'?.589:.167):null
  const mesh=parts.map(([name,layer])=>({v:read(name+'.v',Float32Array),i:read(name+'.i',Uint32Array),layer}))
  const original=mesh.reduce((n,p)=>n+p.i.length/3,0)
  const budget=['grass_bermuda_01','flower_gazania','bark_debris_01','wild_rooibos_bush'].includes(k)?[1536,280,72]:tree?[17500,4060,800]:k==='fern_02'?[1280,340,70]:
    k==='nettle_plant'||k==='shrub_01'?[1320,340,116]:[14000,2370,438]
  const lods=[]
  for(let lod=0;lod<3;lod++){
    const vertices=[],indices=[]
    for(const m of mesh){
      const {v,i,layer}=m
      const target=Math.max(4,Math.round(i.length/3*Math.min([1,.31,.067][lod],budget[lod]/original)))
      const reduced=target*3>=i.length?i:simplify.simplify(i,v,8,target*3,tree?.35:[.005,.032,.087][lod],
        tree||lod>0?['Prune','Permissive']:['Prune'])[0]
      const used=new Map()
      for(const from of reduced){
        if(!used.has(from)){
          used.set(from,vertices.length/9)
          const q=from*8
          vertices.push(...v.subarray(q,q+8),layer)
        }
        indices.push(used.get(from))
      }
    }
    if(tree)crown(k,lod,indices,vertices)
    if(needle)boughs(k,lod,indices,vertices)
    const idx=Uint32Array.from(indices)
    const [remap,count]=encoder.reorderMesh(idx,true,true)
    const encoded=new ArrayBuffer(16*count),pack=new DataView(encoded)
    const factor=tree?1024:Math.max(...size)>7?512:Math.max(...size)>3.992?4096:8192
    for(let n=0;n<remap.length;n++){
      const i=remap[n]*16,j=n*9
      for(let a=0;a<3;a++){
        const scaled=Math.round(vertices[j+a]*factor)
        if(!Number.isFinite(scaled)||Math.abs(scaled)>32767)throw Error('bad vertex '+k+': '+scaled)
        pack.setInt16(i+2*a,scaled,true)
        pack.setInt8(i+6+a,Math.round(vertices[j+3+a]*127))
      }
      pack.setUint8(i+9,vertices[j+8])
      if(openness){
        // The last two bytes of the existing stride also travel in meshopt.
        // Avoid a zero tag even on a branch completely buried in the crown.
        const sky=clamp(openness(vertices[j],vertices[j+1],vertices[j+2]))
        pack.setUint8(i+14,Math.max(1,Math.round(255*sky)))
        pack.setUint8(i+15,Math.round(255*clamp(vertices[j+1]/size[1])))
      }
      for(let a=0;a<2;a++){
        const uv=vertices[j+6+a]
        pack.setInt16(i+10+a*2,Math.round((Math.abs(uv)>7.9?uv%1:uv)*4096),true)
      }
    }
    const vdata=encoder.encodeVertexBuffer(new Uint8Array(encoded),count,16)
    const idata=encoder.encodeIndexBuffer(new Uint8Array(idx.buffer),idx.length,4)
    lods.push({n:count,count:idx.length,factor,v:packageData(vdata),i:packageData(idata)})
  }
  log[k]={size:size.map(s=>Math.round(s*1000)/1000),lods}
  console.log(k,original,'to',lods.map(l=>l.count/3))
}
writeBundles(Buffer.concat(chunks))
writeFileSync('world/catalogue.js','// Generated by tools/pack.mjs\nexport const images='+ (Number(file('layer-count'))+1) +'\nexport default '+JSON.stringify(log)+'\n')
console.log('Mesh package',cursor,'bytes')
