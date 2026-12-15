// Load the production bundle from disk without a server. Deliberately
// truncate a light page and corrupt one full-size mesh page. Only those pieces should retry.
import {assetPages} from './asset-pages.mjs'
import {readFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {chromium} from 'playwright'

const parts=assetPages()
parts.verify('dist')
const blobs=Object.values(parts.index).flat()
const counts=new Map(blobs.map(([url])=>[url,0]))
const broken=parts.index['/light/probes.png'][1][0]
const [wrong,size]=parts.index['/cast/Toller.glb'][2]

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
  const page=await browser.newPage({viewport:{width:910,height:580}})
  const errors=[]
  const models=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
  await page.route('**/*',route=>{
    const url=new URL(route.request().url())
    assert.equal(url.host,'localhost')
    const key=url.pathname==='/'?'/index.html':url.pathname
    if(/\.glb$/.test(key))models.push(key)
    if(counts.has(key)){
      counts.set(key,counts.get(key)+1)
      if(key===wrong&&counts.get(key)===1)return route.fulfill({body:Buffer.alloc(size)})
      if(key===broken&&counts.get(key)===1)return route.fulfill({body:Buffer.alloc(487)})
    }
    return route.fulfill({path:'dist'+key})
  })
  await page.goto('http://localhost/')
  await page.waitForFunction(()=>document.documentElement.dataset.ready||!document.getElementById('retry').hidden)
  assert.deepEqual(errors,[])
  assert.deepEqual(models,[])
  assert(await page.evaluate(()=>document.documentElement.dataset.ready&&window.lab===undefined))
  for(const [url,hits] of counts)assert.equal(hits,1+Number(url===broken||url===wrong),url)
  console.log(counts.size,'production lighting and rig pages reconstructed after truncation and corruption')
}finally{await browser.close()}
