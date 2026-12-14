import * as T from 'three'
import {layers} from '../world/build.js'

async function bitmap(url){
  const res=await fetch(url)
  if(!res.ok)throw Error('Could not load '+url+' ('+res.status+')')
  return createImageBitmap(await res.blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'})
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

async function stack(size,suffix,progress){
  const pixels=size*size*4
  const data=new Uint8Array(pixels*layers.length)
  let i=0
  async function fill(){
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=size
    const ctx=canvas.getContext('2d',{willReadFrequently:true})
    while(i<layers.length){
      const n=i++
      const image=await bitmap('/surface/'+layers[n]+suffix+'.webp')
      ctx.drawImage(image,0,0,size,size)
      data.set(ctx.getImageData(0,0,size,size).data,n*pixels)
      image.close()
      progress()
    }
  }
  await Promise.all(Array.from({length:3},()=>fill()))
  const tex=new T.DataArrayTexture(data,size,size,layers.length)
  tex.generateMipmaps=true
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.anisotropy=4
  tex.needsUpdate=true
  return tex
}

export async function materials(mobile,progress){
  let done=0
  function advance(){progress(++done/(2*layers.length+4))}
  const [diffuseMaps,normalMaps,grainMap,sky,atlas,probes]=await Promise.all([
    stack(mobile?512:1024,'',advance),stack(mobile?256:512,'-n',advance),
    ...['surface/noise.webp','surface/sky.webp','light/atlas.png','light/probes.png'].map(async(path,i)=>{
      const t=await picture('/'+path,i<2)
      advance()
      return t
    }),
  ])
  return {diffuseMaps,normalMaps,grainMap,sky,atlas,probes}
}
