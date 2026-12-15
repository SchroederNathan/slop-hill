// Confirm the Full pages reconstruct the source WebPs, and that every
// Reduced layer has the right size, channels and matching material.
import {createHash} from 'node:crypto'
import {readFileSync,readdirSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import sharp from 'sharp'
import {texturePages} from './texture-pages.mjs'

const {index}=await texturePages()
const files=new Set(readdirSync('dist/textures').map(name=>'/textures/'+name))
const originals=new Set(),smaller=new Set()
let biggest=0,fullBytes=0,smallBytes=0
for(const [label,pages] of Object.entries(index)){
  const [,dir,suffix,width]=/^(\w+)(-n)?-(\d+)$/.exec(label)
  const size=Number(width)
  for(const [path,length,entries] of pages){
    assert(files.delete(path),path)
    const data=readFileSync('dist'+path)
    assert.equal(data.length,length)
    assert(path.endsWith('-'+createHash('sha256').update(data).digest('hex').slice(0,16)+'.bin'))
    let start=0
    for(const [name,n] of entries){
      const source='public/'+dir+'/'+name+(suffix||'')+'.webp'
      const slice=data.subarray(start,start+n)
      start+=n
      const original=readFileSync(source)
      const layer=await sharp(slice).metadata()
      const ref=await sharp(original).metadata()
      assert.equal(layer.format,'webp')
      assert.equal(layer.width,size)
      assert.equal(layer.height,size)
      assert.equal(layer.hasAlpha,ref.hasAlpha,source)
      if(ref.width===size){
        assert(!originals.has(source))
        originals.add(source)
        assert(slice.equals(original),source)
        fullBytes+=n
        if(label==='salvage-n-256')smallBytes+=n
      }else{
        assert.equal(ref.width,2*size)
        assert(!smaller.has(source))
        smaller.add(source)
        smallBytes+=n
        const a=await sharp(original).resize(size,size,{kernel:'linear'}).ensureAlpha().raw().toBuffer()
        const b=await sharp(slice).ensureAlpha().raw().toBuffer()
        const fields=suffix==='-n'||(dir==='cast'&&name!=='dial')
        let sum=0,max=0
        for(let j=0;j<a.length;j+=4){
          if(a[j+3]!==b[j+3])throw Error(source+' lost its alpha channel')
          const weight=a[j+3]/255
          for(let k=j;k<j+3;k++){
            const d=Math.abs(a[k]-b[k])
            sum+=weight*d
            max=Math.max(max,d)
          }
        }
        const error=sum/(size*size*3)
        if(fields)assert(max<=4,source+' channel error '+max)
        assert(error<5.5,source+' average error '+error)
        biggest=Math.max(biggest,error)
      }
    }
    assert.equal(start,length)
  }
}
assert.equal(files.size,0)
assert.equal(originals.size,351)
assert.equal(smaller.size,227)
assert([...smaller].every(name=>originals.has(name)))
assert(smallBytes<.5*fullBytes)
console.log({sources:originals.size,reduced:smaller.size,fullBytes,smallBytes,worstAverage:biggest})
