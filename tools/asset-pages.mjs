// Keep the original GLB and PNG streams intact across independently cached requests.
// The browser can download pages concurrently and re-request a single page.
import {readFileSync,writeFileSync,unlinkSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {strict as assert} from 'node:assert'

const span=1280*1024
export function assetPages(){
  const sources=new Map(),pages=new Map(),index={}
  for(const path of [
    '/light/atlas.png','/light/probes.png',
    '/cast/Clerk.glb','/cast/Creel.glb','/cast/Toller.glb','/cast/Kit.glb',
  ]){
    const prefix=path.slice(0,path.lastIndexOf('.'))
    const bytes=readFileSync('public'+path)
    sources.set(path,bytes)
    const parts=index[path]=[]
    for(let start=0;start<bytes.length;start+=span){
      const chunk=bytes.subarray(start,start+span)
      const id=createHash('sha256').update(chunk).digest('hex').slice(0,16)
      const key=prefix+'-'+id+'.bin'
      pages.set(key,chunk)
      parts.push([key,chunk.length])
    }
  }
  function verify(dir){
    for(const [path,bytes] of sources){
      const decoded=Buffer.concat(index[path].map(([key])=>readFileSync(join(dir,key))))
      assert(decoded.equals(bytes),'Incomplete asset in '+dir+path)
    }
  }
  function emit(dir){
    assert.notEqual(resolve(dir),resolve('public'))
    for(const [key,bytes] of pages)writeFileSync(join(dir,key),bytes)
    verify(dir)
    // Remove only the duplicate copies from Vite's production output.
    for(const [path,bytes] of sources){
      const copy=join(dir,path)
      assert(readFileSync(copy).equals(bytes))
      unlinkSync(copy)
    }
  }
  return {index,emit,verify}
}
