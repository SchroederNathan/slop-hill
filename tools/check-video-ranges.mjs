// Test the actual media bytes and headers, including the two-byte request
// WebKit makes to decide whether a large movie can seek.
import {strict as assert} from 'node:assert'
import {readFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {partSize,hdPartSize,nativePath} from './film-pages.mjs'

const origin=process.env.BASE||'https://slop-hill.pages.dev/'
const master=process.env.MASTER||'exports/SLOP-HILL.mp4'
const editions=[['/trailer.mp4','public/trailer.mp4']]
if(existsSync(master))editions.push([nativePath,master])

async function test(route,path){
  const url=new URL(route,origin)
  const movie=readFileSync(path),size=movie.byteLength
  const head=await fetch(url,{method:'HEAD'})
  assert.equal(head.status,200)
  assert.equal(head.headers.get('accept-ranges'),'bytes')
  assert.equal(head.headers.get('content-type'),'video/mp4')
  assert.equal(+head.headers.get('content-length'),size)
  const etag=head.headers.get('etag')
  assert.equal(etag,'"'+createHash('sha256').update(movie).digest('hex')+'"')
  const cached=await fetch(url,{headers:{'If-None-Match':etag}})
  assert.equal(cached.status,304)
  const joins=[]
  const step=route===nativePath?partSize:hdPartSize
  for(let at=step;at<size-387;at+=step){
    joins.push([(at-207)+'-'+(at+387),at-207,at+387])
  }
  // Chromium reopens an unbounded range when a user scrubs the HD stream.
  if(route==='/trailer.mp4'){
    const offset=Math.floor(size*.59)
    joins.push([offset+'-',offset,size-1])
  }
  for(const [range,start,end] of [
    ...joins,['0-1',0,1],['1000-1023',1000,1023],['131059-150000',131059,150000],
    ['-115',size-115,size-1],[(size-42)+'-',size-42,size-1],[(size-5)+'-'+(size+10),size-5,size-1],
  ]){
    const r=await fetch(url,{headers:{'Range':'bytes='+range,'If-Range':etag}})
    const bytes=Buffer.from(await r.arrayBuffer())
    assert.equal(r.status,206,range)
    assert.equal(r.headers.get('content-range'),'bytes '+start+'-'+end+'/'+size)
    assert.equal(r.headers.get('content-length'),String(end-start+1))
    assert.equal(r.headers.get('content-type'),'video/mp4')
    assert.equal(r.headers.get('access-control-allow-origin'),'*')
    assert.equal(r.headers.get('etag'),etag)
    assert(bytes.equals(movie.subarray(start,end+1)),range)
  }
  const invalid=await fetch(url,{headers:{Range:'bytes='+size+'-'}})
  assert.equal(invalid.status,416)
  assert.equal(invalid.headers.get('content-range'),'bytes */'+size)
  assert.equal((await invalid.arrayBuffer()).byteLength,0)
  const stale=await fetch(url,{headers:{'Range':'bytes=0-1','If-Range':'"different-file"'}})
  assert.equal(stale.status,200)
  assert.equal(+stale.headers.get('content-length'),size)
  await stale.body.cancel()
  const first=await fetch(url,{headers:{Range:'bytes=0-'}})
  assert.equal(first.status,206)
  assert.equal(first.headers.get('content-range'),'bytes 0-'+(size-1)+'/'+size)
  let pos=0
  for await(const piece of first.body){
    assert(movie.subarray(pos,pos+piece.length).equals(piece),'Corrupt byte at offset '+pos)
    pos+=piece.length
  }
  assert.equal(pos,size)
  console.log(url.href,size,'bytes,',joins.length,'seek ranges, HEAD, prefix, middle, suffix, open, overlong, invalid, stale and full ranges passed')
}
for(const [route,path] of editions)await test(route,path)
