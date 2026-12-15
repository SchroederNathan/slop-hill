import * as T from 'three'
import {envelopes} from './airspace.js'
import {apron,silt} from './silt.js'
import {layers} from '../world/build.js'
import {streetLayers} from '../world/texture-sets.js'

const assetPages=import.meta.env.PROD?__ASSET_PAGES__:{}
const texturePages=import.meta.env.PROD?__TEXTURE_PAGES__:{}

async function complete(url,data,length){
  if(data.size!==length)return false
  // Secure contexts can also detect a same-size stale response.
  if(!globalThis.crypto?.subtle)return true
  const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',await data.arrayBuffer()))
  const hex=Array.from(hash.subarray(0,8),b=>b.toString(16).padStart(2,'0')).join('')
  return url.endsWith('-'+hex+'.bin')
}

async function download(url,length){
  for(let attempt=0;;attempt++){
    try{
      const res=await fetch(url,attempt?{cache:'reload'}:undefined)
      if(!res.ok)throw Error('Could not load '+url+' ('+res.status+')')
      const data=await res.blob()
      if(length&&!(await complete(url,data,length)))throw Error('Corrupt asset page '+url)
      return data
    }catch(error){
      if(!length||attempt>=2)throw error
      await new Promise(done=>setTimeout(done,240*(attempt+1)))
    }
  }
}

export async function asset(url,type){
  const pages=assetPages[url]
  if(!pages)return download(url)
  return new Blob(await Promise.all(pages.map(([path,n])=>download(path,n))),{type})
}

async function bitmap(url,slice){
  const source=await (slice?slice():asset(url,'image/png'))
  return createImageBitmap(source,{premultiplyAlpha:'none',colorSpaceConversion:'none'})
}

// Only the requested texture size is in this queue. Each array has its
// own cache, released after upload. Slices share the compressed Blob.
function sheets(pages){
  const slices=new Map()
  for(const [url,total,entries] of pages||[]){
    let request,offset=0
    for(const [key,length] of entries){
      const start=offset
      offset+=length
      slices.set(key,async()=>{
        request??=download(url,total)
        return (await request).slice(start,start+length,'image/webp')
      })
    }
  }
  return slices
}

export async function picture(url,repeat=false){
  const img=await bitmap(url)
  const t=new T.Texture(img)
  t.flipY=false
  if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping
  else{t.generateMipmaps=false;t.minFilter=T.LinearFilter}
  t.needsUpdate=true
  return t
}

export async function stack(size,suffix,progress,keys=layers,dir="surface"){
  const pixels=size*size*4
  const data=new Uint8Array(pixels*keys.length)
  const packed=sheets(texturePages[dir+suffix+'-'+size])
  const stride=Math.ceil(keys.length/3)
  async function fill(first){
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=size
    const ctx=canvas.getContext('2d',{willReadFrequently:true})
    for(let n=first;n<Math.min(first+stride,keys.length);n++){
      if(typeof keys[n]==='function'){
        keys[n](size,data.subarray(n*pixels,(n+1)*pixels))
        progress()
        continue
      }
      const depths=typeof keys[n]==='string'&&keys[n].endsWith('.png')
      const url=depths?'/light/'+keys[n]:'/'+dir+'/'+keys[n]+suffix+'.webp'
      const image=await bitmap(url,packed.get(String(keys[n])))
      ctx.clearRect(0,0,size,size)
      ctx.imageSmoothingEnabled=!depths
      ctx.drawImage(image,0,0,size,size)
      const source=ctx.getImageData(0,0,size,size).data
      if(dir==='salvage'&&!suffix){
        // Generate coverage-weighted mips. Reconstruct the mean colour of
        // the surviving leaf texels at sample time, including on narrow tips.
        for(let i=0;i<pixels;i+=4){
          if(source[i+3]===255)continue
          const coverage=source[i+3]/255
          source[i]*=coverage
          source[i+1]*=coverage
          source[i+2]*=coverage
        }
      }
      data.set(source,n*pixels)
      image.close()
      progress()
    }
  }
  await Promise.all([fill(0),fill(stride),fill(2*stride)])
  const tex=new T.DataArrayTexture(data,size,size,keys.length)
  tex.generateMipmaps=true
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipmapLinearFilter
  // Static arrays are immutable. Resizes reuse the same GPU textures.
  // On context loss the game checkpoints before reloading all resources.
  tex.onUpdate=t=>{t.image.data=null;t.onUpdate=null}
  tex.anisotropy=4
  tex.needsUpdate=true
  return tex
}

export async function materials(world,reduced,progress){
  const {day,firstReflection,siltIndex,roomIndex,billIndex,insertIndex}=
    streetLayers((n,data)=>silt(world,n,data))
  let done=0
  function advance(){progress(++done/(day.length+layers.length+8))}
  const [diffuseMaps,normalMaps,grainMap,sky,atlas,probes,letters,relief,treeline,soles,range,noise]=await Promise.all([
    stack(reduced?512:1024,'',advance,day),stack(reduced?256:512,'-n',advance),
    ...['surface/noise.webp','surface/sky.webp','light/atlas.png','light/probes.png','surface/lettering.webp','surface/relief.webp','surface/treeline.webp','cast/soles.png'].map(async(path,i)=>{
      const t=await picture('/'+path,i<2||i>=4)
      if(i===4)t.anisotropy=4
      advance()
      return t
    }),
    fetch('/surface/range.bin').then(r=>r.arrayBuffer()),
    fetch('/surface/spindrift.bin').then(r=>r.arrayBuffer()),
  ])
  const groundChart=new T.Vector4(...apron)
  return {...envelopes(world.rooms,noise),insertIndex,siltIndex,roomIndex,billIndex,groundChart,diffuseMaps,normalMaps,grainMap,sky,atlas,probes,letters,relief,treeline,soles,range,firstReflection}
}
