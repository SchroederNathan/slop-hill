// Compare every shipped object to the build that produced the Pages
// manifest. This includes low-frequency recordings and alternate LODs.
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {setTimeout as delay} from 'node:timers/promises'

const config=JSON.parse(readFileSync('wrangler.jsonc','utf8').replace(/^\s*\/\/.*$/gm,''))
const {manifest,files}=JSON.parse(readFileSync('.work/pages.json','utf8'))
const types=new Map(files.map(x=>[x.key,x.metadata.contentType.split(';')[0]]))
const origin=process.env.BASE||'https://'+config.name+'.pages.dev/'
const entries=Object.entries(manifest)
const failures=[]
let cursor=0,bytes=0,retried=0
async function get(key,hash){
  const url=new URL(key==='/index.html'?'/':key,origin)
  assert.equal(url.origin,new URL(origin).origin)
  const expected=readFileSync(join(config.pages_build_output_dir,key))
  for(let i=0;i<3;i++){
    try{
      const response=await fetch(url,{signal:AbortSignal.timeout(24000)})
      const actual=Buffer.from(await response.arrayBuffer())
      assert.equal(response.status,200)
      assert.equal(response.headers.get('content-type')?.split(';')[0],types.get(hash))
      assert.equal(actual.length,expected.length)
      assert(actual.equals(expected),'Unexpected content')
      bytes+=actual.length
      return
    }catch(error){
      if(i===2){failures.push([key,error.message.slice(0,225)]);return}
      retried++
      await delay(800*(i+1))
    }
  }
}
async function read(){
  while(cursor<entries.length)await get(...entries[cursor++])
}
await Promise.all(Array.from({length:5},read))
console.log({origin,objects:entries.length,bytes,retried,failed:failures.length})
if(failures.length)console.error(failures.slice(0,12))
assert.equal(failures.length,0)
