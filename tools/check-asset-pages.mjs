// Load the production bundle from disk without a server. Deliberately
// truncate a light page and corrupt both mesh and texture pages. Only
// damaged pieces should retry. Neither preset may load the other one's textures.
import {assetPages} from './asset-pages.mjs'
import {readFileSync,readdirSync,statSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {chromium} from 'playwright'

const parts=assetPages()
parts.verify('dist')
const blobs=Object.values(parts.index).flat()
const pages=readdirSync('dist/textures').map(name=>'/textures/'+name)
const broken=parts.index['/light/probes.png'][1][0]
const [wrong]=parts.index['/cast/Toller.glb'][2]

if(process.env.BASE){
  for(const [url,n] of blobs){
    const response=await fetch(new URL(url,process.env.BASE))
    assert.equal(response.status,200)
    const bytes=Buffer.from(await response.arrayBuffer())
    assert.equal(bytes.length,n)
    assert(bytes.equals(readFileSync('dist'+url)),url)
  }
  console.log(blobs.length,'public resource pages byte verified')
}
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  for(const reduced of [false,true]){
    const page=await browser.newPage({viewport:{width:910,height:580}})
    const materials=reduced?['surface-512','surface-n-256','cast-512','cast-n-512','salvage-256']:
      ['surface-1024','surface-n-512','cast-1024','cast-n-1024','salvage-512']
    materials.push('salvage-n-256')
    const textures=pages.filter(name=>materials.some(prefix=>name.startsWith('/textures/'+prefix+'-')))
    const damaged=textures.find(name=>name.includes('/salvage-n-'))
    const counts=new Map([...blobs.map(([url])=>url),...textures].map(url=>[url,0]))
    const errors=[]
    let bytes=0,requests=0
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
    await page.route('**/*',route=>{
      const url=new URL(route.request().url())
      assert.equal(url.host,'localhost')
      const key=url.pathname==='/'?'/index.html':url.pathname
      const size=statSync('dist'+key).size
      if(key.endsWith('.glb')||key.endsWith('.mp4')||key.startsWith('/textures/')&&!counts.has(key))errors.push(key)
      if(!counts.get(key)){
        bytes+=size
        requests++
      }
      if(counts.has(key)){
        counts.set(key,counts.get(key)+1)
        if(counts.get(key)===1){
          if(key===wrong||key===damaged)return route.fulfill({body:Buffer.alloc(size)})
          if(key===broken)return route.fulfill({body:Buffer.alloc(487)})
        }
      }
      return route.fulfill({path:'dist'+key})
    })
    await page.goto('http://localhost/'+(reduced?'?quality=performance':''))
    await page.waitForFunction(()=>document.documentElement.dataset.ready||!document.getElementById('retry').hidden)
    assert.deepEqual(errors,[])
    assert(await page.evaluate(()=>document.documentElement.dataset.ready&&window.lab===undefined))
    for(const [url,hits] of counts)assert.equal(hits,1+Number([broken,wrong,damaged].includes(url)),url)
    console.log(reduced?'Reduced':'Full',{requests,bytes,texturePages:textures.length},'recovered correctly')
    await page.close()
  }
}finally{await browser.close()}
