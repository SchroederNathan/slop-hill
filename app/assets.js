import * as T from 'three'
import {grid} from '../world/lighting.js'
import {envelopes} from './airspace.js'
import {apron,silt} from './silt.js'
import {layers} from '../world/build.js'
import pools from '../world/pools.js'
import {layersPerPage,packDepths} from './lamp-depth.js'
import {streetLayers} from '../world/texture-sets.js'

const assetPages=import.meta.env.PROD?__ASSET_PAGES__:{}
const texturePages=import.meta.env.PROD?__TEXTURE_PAGES__:{}

async function complete(url,data,length){
  if(data.size!==length)return false
  // Secure contexts can also detect a same-size stale response.
  if(!globalThis.crypto?.subtle)return true
  const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',await data.arrayBuffer()))
  const hex=Array.from(hash.subarray(0,8),b=>b.toString(16).padStart(2,'0')).join('')
  // Mesh pages use seven hash bytes. Lighting, texture and cast pages use eight.
  return url.endsWith('-'+hex+'.bin')||url.endsWith('-'+hex.slice(0,14)+'.bin')
}

export async function download(url,length){
  // Only immutable, hash-checked files can skip the network on a return
  // visit. A failed check always bypasses a stale cache entry on retry.
  const cache=length&&globalThis.crypto?.subtle?'force-cache':'default'
  for(let attempt=0;;attempt++){
    try{
      const res=await fetch(url,{cache:attempt?'reload':cache})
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

// Start all compressed pages for the selected size together. Decoding
// stays bounded to three layers per array. Slices share the original Blob.
function sheets(pages){
  const slices=new Map(),loading=[]
  for(const [url,total,entries] of pages||[]){
    const request=download(url,total)
    loading.push(request)
    let offset=0
    for(const [key,length] of entries){
      const start=offset
      offset+=length
      slices.set(key,async()=>(await request).slice(start,start+length,'image/webp'))
    }
  }
  return {slices,loading}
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

export async function stack(r,size,suffix,progress,keys=layers,dir="surface",depths=[]){
  const pixels=size*size*4
  // Reserve immutable storage on the GPU. A complete CPU-side copy of
  // all six arrays at once would require hundreds of MiB more.
  // Context loss checkpoints the game and reloads all textures.
  const tex=new T.DataArrayTexture(null,size,size,keys.length)
  tex.generateMipmaps=true
  tex.mipmapsAutoUpdate=false
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.anisotropy=4
  tex.source.dataReady=false
  tex.needsUpdate=true
  // Keep the source on the CPU. The three decoders finish out of order,
  // so build the mip chain on the last upload, regardless of its index.
  const slice=new T.DataTexture(null,size,size),offset=new T.Vector3()
  let uploaded=0
  function upload(n,data){
    slice.image.data=data
    tex.mipmapsAutoUpdate=++uploaded===keys.length
    r.copyTextureToTexture(slice,tex,null,offset.set(0,0,n))
    slice.image.data=null
    // WebGL has consumed this layer's private buffer. Release it now on
    // supporting browsers so earlier decodes don't wait for the next GC.
    data.buffer.transfer?.(0)
    progress()
  }
  const {slices,loading}=sheets(texturePages[dir+suffix+'-'+size])
  // Start all requests together. Align decoder boundaries so each light
  // page is decoded once and only one is held per decoder at a time.
  if(depths.length*layersPerPage>Math.min(layers.length,keys.length))throw Error('Too many lamp ranges')
  const charts=depths.map(key=>asset('/light/'+key,'image/png'))
  const group=charts.length?layersPerPage:1
  const stride=group*Math.ceil(keys.length/(3*group))
  async function fill(first){
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=size
    const ctx=canvas.getContext('2d',{willReadFrequently:true})
    let chart
    for(let n=first;n<Math.min(first+stride,keys.length);n++){
      if(typeof keys[n]==='function'){
        const source=new Uint8Array(pixels)
        keys[n](size,source)
        upload(n,source)
        continue
      }
      if(charts.length&&n%group===0){
        chart?.buffer.transfer?.(0)
        chart=null
        if(n/group<charts.length){
          const map=await createImageBitmap(await charts[n/group],{premultiplyAlpha:'none',colorSpaceConversion:'none'})
          ctx.clearRect(0,0,size,size)
          ctx.imageSmoothingEnabled=false
          ctx.drawImage(map,0,0,size,size)
          map.close()
          chart=ctx.getImageData(0,0,size,size).data
          progress()
        }
      }
      const url='/'+dir+'/'+keys[n]+suffix+'.webp'
      const image=await bitmap(url,slices.get(String(keys[n])))
      ctx.clearRect(0,0,size,size)
      ctx.imageSmoothingEnabled=true
      ctx.drawImage(image,0,0,size,size)
      const source=ctx.getImageData(0,0,size,size).data
      if(chart)packDepths(source,n%group,size,chart)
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
      image.close()
      upload(n,new Uint8Array(source.buffer,source.byteOffset,source.byteLength))
    }
    chart?.buffer.transfer?.(0)
  }
  // Observe early failures even if the decoder for that page is busy.
  await Promise.all([...loading,...charts,fill(0),fill(stride),fill(2*stride)])
  return tex
}

// Pack each coefficient as a separate run of heights in a volume texture.
// The source is six columns by fourteen rows of horizontal slices.
function lightVolume(r,atlas){
  const [w,h,d]=grid.dims
  if(atlas.image.width!==w*6||atlas.image.height!==h*d)throw Error('Unexpected light probe grid')
  const field=new T.Data3DTexture(null,w,d,h*6)
  field.source.dataReady=false
  field.minFilter=field.magFilter=T.LinearFilter
  field.needsUpdate=true
  r.initTexture(field)
  const part=new T.Box2(),at=new T.Vector3()
  for(let band=0;band<6;band++)for(let row=0;row<h;row++){
    part.min.set(band*w,row*d)
    part.max.set((band+1)*w,(row+1)*d)
    r.copyTextureToTexture(atlas,field,part,at.set(0,0,band*h+row))
  }
  atlas.dispose()
  return field
}

export async function materials(r,world,reduced,progress){
  const {day,firstReflection,siltIndex,roomIndex,billIndex,insertIndex}=
    streetLayers((n,data)=>silt(world,n,data))
  let done=0
  function advance(){progress(++done/(day.length+pools.length+layers.length+8))}
  const [diffuseMaps,normalMaps,grainMap,sky,atlas,probes,letters,relief,treeline,soles,range,noise]=await Promise.all([
    stack(r,reduced?512:1024,'',advance,day,'surface',pools),stack(r,reduced?256:512,'-n',advance),
    ...['surface/noise.webp','surface/sky.webp','light/atlas.png','light/probes.png','surface/lettering.webp','surface/relief.webp','surface/treeline.webp','cast/soles.png'].map(async(path,i)=>{
      // The three skies share a panorama. The shader wraps the azimuth
      // but always samples level zero, never a mip across the seams.
      const sky=path==='surface/sky.webp'
      const t=await picture('/'+path,i===0||i>=4)
      if(sky)t.wrapS=t.wrapT=T.RepeatWrapping
      if(i===4)t.anisotropy=4
      // These maps never change. Upload each one as it arrives so the
      // decoded sky, lettering and light maps can be released immediately.
      r.initTexture(t)
      const map=path==='light/probes.png'?lightVolume(r,t):t
      t.image.close()
      advance()
      return map
    }),
    fetch('/surface/range.bin').then(r=>r.arrayBuffer()),
    fetch('/surface/spindrift.bin').then(r=>r.arrayBuffer()),
  ])
  const groundChart=new T.Vector4(...apron)
  return {...envelopes(world.rooms,noise),insertIndex,siltIndex,roomIndex,billIndex,groundChart,diffuseMaps,normalMaps,grainMap,sky,atlas,probes,letters,relief,treeline,soles,range,firstReflection}
}
