// The web edition is always in the checkout. A release with the matching
// 4K master gets a second, seekable edition without re-encoding the file.
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,existsSync,statSync,openSync,closeSync,readSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'

export const partSize=12*1024*1024
export const hdPartSize=2*1024*1024
export const nativePath='/SLOP-HILL-4K.mp4'
const digest=bytes=>createHash('sha256').update(bytes).digest('hex')
const proof='tools/trailer-hashes.json'

export function filmPages(master='exports/SLOP-HILL.mp4',ledger=proof){
  const web=readFileSync('public/trailer.mp4')
  const hd={size:web.length,hash:digest(web),whole:'/trailer.mp4'}
  const films={'/trailer.mp4':hd}
  const source=readFileSync('edge/trailer.js','utf8')
  const hashes=existsSync(ledger)&&JSON.parse(readFileSync(ledger))
  const native=hashes&&existsSync(master)
  const bytes=native?statSync(master).size:0
  // Never pair an old master with the new web edition.
  if(hashes)assert.equal(hashes.hd,hd.hash,'Refresh trailer hashes with trailer-edit.py site')
  function assemble(dir,verify){
    assert.equal(digest(readFileSync(join(dir,'trailer.mp4'))),hd.hash)
    const segment=(edition,chunk)=>{
      const key='/trailer/'+edition+'-'+digest(chunk).slice(0,24)+'.bin'
      const path=join(dir,key)
      if(verify)assert(readFileSync(path).equals(chunk),'Corrupt movie segment '+key)
      else writeFileSync(path,chunk)
      return [key,chunk.length]
    }
    // Keep the single HD asset for immediate startup. A seek deep into the
    // file should never require the Function to consume the entire prefix.
    hd.parts=[]
    for(let p=0;p<web.length;p+=hdPartSize){
      hd.parts.push(segment('hd',web.subarray(p,p+hdPartSize)))
    }
    if(native){
      const file=openSync(master,'r')
      const hash=createHash('sha256'),parts=[]
      try{
        for(let p=0;p<bytes;p+=partSize){
          const chunk=Buffer.alloc(Math.min(partSize,bytes-p))
          assert.equal(readSync(file,chunk,0,chunk.length,p),chunk.length)
          hash.update(chunk)
          parts.push(segment('4k',chunk))
        }
      }finally{closeSync(file)}
      assert.equal(hash.digest('hex'),hashes.native,'The local master belongs to a different release')
      assert(parts.length>0&&parts.length<48)
      films[nativePath]={size:bytes,hash:hashes.native,parts}
    }
    // Only retired entry URLs need the compatibility handler. A current
    // launch must work even if the Pages Functions quota is exhausted.
    const current=readdirSync(join(dir,'assets')).map(file=>'/assets/'+file).sort()
    const style=current.find(file=>/^\/assets\/index-[\w-]+\.css$/.test(file))
    assert(style&&current.some(file=>/^\/assets\/index-[\w-]+\.js$/.test(file)))
    const handler=source.replace('__MOVIES__',JSON.stringify(films))
      .replace('__GAME_STYLE__',JSON.stringify(style))
    const worker=join(dir,'_worker.js')
    const routes=join(dir,'_routes.json')
    const config={version:1,include:[...Object.keys(films),'/assets/*'],exclude:current}
    if(verify){
      assert.equal(readFileSync(worker,'utf8'),handler,'Rebuild the movie handler before uploading')
      assert.deepEqual(JSON.parse(readFileSync(routes)),config)
      const html=readFileSync(join(dir,'trailer/index.html'),'utf8')
      assert(html.includes('data-native-bytes="'+bytes+'"'),'Mismatched edition selector')
    }else{
      writeFileSync(worker,handler)
      writeFileSync(routes,JSON.stringify(config,null,2)+'\n')
    }
  }
  return {bytes,emit:dir=>assemble(dir,false),verify:dir=>assemble(dir,true)}
}
