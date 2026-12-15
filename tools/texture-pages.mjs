// Group WebP layers into independently checked downloads. Keep the
// original WebP streams at full resolution. Resize only the reduced set
// at build time, before any phone has to download or decode the images.
import {createHash} from 'node:crypto'
import {mkdirSync,readFileSync,unlinkSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {images} from '../world/catalogue.js'
import {layers} from '../world/build.js'
import {castLayers,streetLayers} from '../world/texture-sets.js'

const limit=1280*1024
const salvage=Array.from({length:images},(_,i)=>String(i))
const webp=streetLayers().day.filter(name=>name&&!name.endsWith('.png'))
const groups=[
  ['surface','',webp,1024],['surface','-n',layers,512],
  ['cast','',[...castLayers,'dial'],1024],['cast','-n',castLayers,1024],
  ['salvage','',salvage,512],['salvage','-n',salvage,256],
]

async function reduced(bytes,size,fields){
  const image=sharp(bytes).resize(size,size,{kernel:'linear'})
  if(!fields)return image.webp({quality:90,alphaQuality:100,smartSubsample:true,effort:4}).toBuffer()
  // In material maps, RGB encodes independent fields such as tangent
  // normals and roughness. Chroma subsampling would bleed one into the
  // other. Quantise each field independently, keeping flat normals at
  // 128 and the original eight-bit relief in alpha.
  const {data,info:{channels}}=await image.raw().toBuffer({resolveWithObject:true})
  for(let i=0;i<data.length;i+=channels){
    for(let k=i;k<i+3;k++)data[k]=Math.min(255,Math.round(data[k]/8)*8)
  }
  return sharp(data,{raw:{width:size,height:size,channels}}).webp({lossless:true,effort:3}).toBuffer()
}

export async function texturePages(){
  const index={},packed=new Map(),sources=new Map()
  async function group([dir,suffix,names,size]){
    const originals=names.map(name=>{
      const path='/'+dir+'/'+name+suffix+'.webp'
      const bytes=readFileSync('public'+path)
      assert.equal(bytes.toString('ascii',8,12),'WEBP',path)
      sources.set(path,bytes)
      return bytes
    })
    function split(width,streams){
      const label=dir+suffix+'-'+width
      const list=index[label]=[]
      let batch=[],length=0,records=[]
      function flush(){
        const data=Buffer.concat(batch)
        const digest=createHash('sha256').update(data).digest('hex').slice(0,16)
        const path='/textures/'+label+'-'+digest+'.bin'
        packed.set(path,data)
        list.push([path,data.length,records])
        batch=[]
        records=[]
        length=0
      }
      for(const [i,bytes] of streams.entries()){
        assert(bytes.length<=limit)
        if(length+bytes.length>limit)flush()
        batch.push(bytes)
        records.push([names[i],bytes.length])
        length+=bytes.length
      }
      if(length)flush()
    }
    split(size,originals)
    if(size===256)return
    const half=[]
    for(const [i,bytes] of originals.entries()){
      const fields=suffix==='-n'||(dir==='cast'&&names[i]!=='dial')
      half.push(await reduced(bytes,size/2,fields))
    }
    split(size/2,half)
  }
  await Promise.all(groups.map(group))
  return {
    index:Object.fromEntries(Object.keys(index).sort().map(k=>[k,index[k]])),
    emit(dir){
      assert.notEqual(resolve(dir),resolve('public'))
      mkdirSync(join(dir,'textures'),{recursive:true})
      for(const [path,data] of packed){
        writeFileSync(join(dir,path),data)
        assert(readFileSync(join(dir,path)).equals(data))
      }
      // Grime is also a CSS background on paper documents.
      for(const [path,data] of sources){
        const file=join(dir,path)
        assert(readFileSync(file).equals(data))
        if(path!=='/surface/grime.webp')unlinkSync(file)
      }
    }
  }
}
