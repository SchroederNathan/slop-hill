// Test the actual media bytes and headers, including the two-byte request
// WebKit makes to decide whether a large movie can seek.
import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'

const url=new URL('/trailer.mp4',process.env.BASE||'https://the-bell-below.pages.dev/')
const movie=readFileSync('public/trailer.mp4'),size=movie.byteLength
const head=await fetch(url,{method:'HEAD'})
assert.equal(head.status,200)
assert.equal(head.headers.get('accept-ranges'),'bytes')
assert.equal(head.headers.get('content-type'),'video/mp4')
assert.equal(+head.headers.get('content-length'),size)
const etag=head.headers.get('etag')
assert(etag)
for(const [range,start,end] of [
  ['0-1',0,1],['1000-1023',1000,1023],['131059-150000',131059,150000],
  ['-115',size-115,size-1],[(size-42)+'-',size-42,size-1],[(size-5)+'-'+(size+10),size-5,size-1],
]){
  const r=await fetch(url,{headers:{'Range':'bytes='+range,'If-Range':etag}})
  const bytes=Buffer.from(await r.arrayBuffer())
  assert.equal(r.status,206,range)
  assert.equal(r.headers.get('content-range'),'bytes '+start+'-'+end+'/'+size)
  assert.equal(r.headers.get('content-length'),String(end-start+1))
  assert.equal(r.headers.get('content-type'),'video/mp4')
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
assert(Buffer.from(await first.arrayBuffer()).equals(movie))
console.log(url.hostname,'HEAD, prefix, middle, suffix, open, overlong, invalid, stale and full ranges passed')
