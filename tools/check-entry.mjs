// Exercise the production game, including failure before the first line of
// the application. No server, cleared storage or second origin needed.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {driver,launchRenderer} from './render-driver.mjs'
import worker from '../dist/_worker.js'

const home='http://localhost'
const html=readFileSync('dist/index.html','utf8')
const stale=html.replace(/src="\/assets\/index-[\w-]+\.js"/,'src="/assets/index-expired1.js"')
assert.notEqual(html,stale)
const legacy=stale.replace(/<script id="entry-recovery">[\s\S]*?<\/script>/,'')
assert.notEqual(legacy,stale)
const suffix='?quality=performance&from=share#night'
const routes=JSON.parse(readFileSync('dist/_routes.json'))
assert(routes.include.includes('/assets/*'))
assert(routes.exclude.includes(html.match(/src="(\/assets\/index-[\w-]+\.js)"/)[1]))
const pages={ASSETS:{fetch:async()=>new Response(html,{headers:{'Content-Type':'text/html; charset=UTF-8'}})}}
const css=await worker.fetch(new Request(home+'/assets/index-expired1.css'),pages)
assert.equal(css.status,302)
assert(routes.exclude.includes(new URL(css.headers.get('location')).pathname))
const browser=await launchRenderer()

async function simulate(test){
  const page=await browser.newPage({viewport:{width:950,height:500}})
  page.setDefaultTimeout(60000)
  const scripts=[],errors=[],documents=[]
  let runtime=0
  page.on('pageerror',e=>{
    // WebKit also reports the deliberately stale script as a page error.
    if(test==='stale'&&e.message.includes('not a valid JavaScript MIME type')&&
      e.message.includes('/assets/index-expired1.js'))return
    errors.push(e.message)
  })
  await page.addInitScript(offline=>{
    if(offline)Object.defineProperty(navigator,'onLine',{value:false})
    if(location.pathname==='/'){
      localStorage.setItem('the-bell-below/settings',JSON.stringify({volume:0,sensitivity:117}))
      localStorage.setItem('the-bell-below/1',JSON.stringify({pose:[4.18,0,85.9,-2.01,.015],progress:0,health:83}))
    }
  },test==='offline')
  await page.route('**/*',async route=>{
    const url=new URL(route.request().url())
    if(url.protocol==='blob:'||url.protocol==='data:')return route.continue()
    assert.equal(url.origin,home)
    if(route.request().isNavigationRequest()){
      documents.push(url.pathname)
      if(documents.length>2)return route.abort()
      if(test==='stale'&&url.pathname==='/')return route.fulfill({body:stale,contentType:'text/html'})
      if(test==='legacy'&&url.pathname==='/')return route.fulfill({body:legacy,contentType:'text/html'})
      if(test==='missing-backup'&&url.pathname==='/play/')return route.fulfill({body:html,contentType:'text/html'})
    }
    if(url.pathname.endsWith('.wasm'))runtime++
    if(url.pathname.startsWith('/assets/')){
      assert(url.pathname.endsWith('.js'))
      scripts.push(url.href)
      if(test==='legacy'){
        const res=await worker.fetch(new Request(url),pages)
        assert.equal(res.headers.get('cache-control'),'no-store')
        return route.fulfill({headers:Object.fromEntries(res.headers),body:await res.text()})
      }
      if(test==='interrupt'&&scripts.length===1)return route.abort('connectionreset')
      if(test==='blocked'||test==='offline')return route.abort('failed')
      if(test==='stale'||test==='missing-backup')return route.fulfill({body:html,contentType:'text/html'})
    }
    return route.fulfill({path:'dist'+url.pathname+(url.pathname.endsWith('/')?'index.html':'')})
  })
  try{
    const direct=test==='direct'
    await page.goto(home+(direct?'/play/':'/')+suffix,{waitUntil:'commit'})
    if(test==='offline'||test==='missing-backup'){
      await page.waitForSelector('#retry')
      assert.equal(runtime,0)
      if(test==='missing-backup'){
        assert.deepEqual(documents,['/','/play/'])
        assert.equal(await page.textContent('#load'),'Could not load the game')
        console.log(driver,test,'automatic navigation bounded')
        return
      }
      assert.match(await page.textContent('#load'),/Offline/)
      assert.deepEqual(documents,['/'])
      await page.click('#retry')
    }
    await page.waitForSelector('#enter')
    const fallback=['blocked','stale','offline','legacy'].includes(test)
    assert.equal(page.url(),home+(fallback||direct?'/play/':'/')+suffix.replace('quality=performance&',''))
    assert.deepEqual(documents,direct?['/play/']:fallback?['/','/play/']:['/'])
    assert.equal(scripts.length,direct?0:['normal','offline','legacy'].includes(test)?1:2)
    assert.equal(new Set(scripts).size,scripts.length)
    assert.equal(runtime,1)
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('the-bell-below/settings')||'{}').sensitivity),direct?undefined:117)
    if(!direct)assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('the-bell-below/1')).health),83)
    await page.click('#enter')
    await page.waitForFunction(()=>document.documentElement.dataset.mode==='play')
    assert.deepEqual(errors,[])
    console.log(driver,test,{documents,scripts:scripts.length,runtime,play:true})
  }finally{await page.close()}
}
try{
  const tests=process.argv.slice(2)
  for(const test of tests.length?tests:['normal','interrupt','stale','legacy','blocked','offline','missing-backup','direct'])await simulate(test)
}finally{await browser.close()}
