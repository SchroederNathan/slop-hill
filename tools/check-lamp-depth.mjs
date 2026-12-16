// Compare each texel in every possible shadow filtering footprint
// against the original lookup, including both folds at the corners.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import sharp from 'sharp'
import pools from '../world/pools.js'
import {layers} from '../world/build.js'
import {layersPerPage,packDepths} from '../app/lamp-depth.js'

const {pointShadows}=JSON.parse(readFileSync('public/light/bake.json','utf8'))
assert.equal(pools.length,Math.ceil(pointShadows/48))
assert(layersPerPage*pools.length<=layers.length)
for(const width of [512,1024]){
  const side=width/4,pitch=side+2
  assert(3*pitch<=width)
  const surface=new Uint8Array(4*width*width)
  let count=0
  for(const [page,file] of pools.entries()){
    const src=await sharp('public/light/'+file).resize(width,width,{kernel:'nearest'}).ensureAlpha().raw().toBuffer()
    const sample=(id,x,y)=>{
      if(x<0||x>=side){x=x<0?-1-x:2*side-1-x;y=side-1-y}
      if(y<0||y>=side){x=side-1-x;y=y<0?-1-y:2*side-1-y}
      return src[4*(id%4*side+x+(Math.floor(id/4)%4*side+y)*width)+Math.floor(id%48/16)]
    }
    for(let layer=0;layer<layersPerPage;layer++){
      surface.fill(173)
      packDepths(surface,layer,width,src)
      for(let n=0;n<8;n++){
        const id=page*48+layer*8+n
        assert.equal(id>>3,page*layersPerPage+layer)
        const x0=(id%8)%3*pitch,y0=Math.floor(id%8/3)*pitch
        for(let y=-1;y<=side;y++)for(let x=-1;x<=side;x++){
          const index=4*((y0+y+1)*width+x0+x+1)
          if(surface[index+3]!==sample(id,x,y))throw Error('Shadow mismatch at '+[id,x,y])
          count++
        }
      }
      for(let i=0;i<surface.length;i+=4){
        if(surface[i]!==173||surface[i+1]!==173||surface[i+2]!==173)throw Error('Changed surface colour')
      }
    }
  }
  assert.equal(count,pools.length*48*pitch*pitch)
  console.log('Octahedral depth, folds and RGB match',{width,pointShadows,count})
}
