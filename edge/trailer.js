// The production build embeds byte lengths, entity tags and asset paths.
// Current game assets bypass this Function. It serves the two movies
// and handles old, cached documents asking for retired entry files.
const movies=__MOVIES__
const style=__GAME_STYLE__

async function oldEntry(request,env){
  const asset=await env.ASSETS.fetch(request)
  if(asset.status!==404&&!asset.headers.get('Content-Type')?.startsWith('text/html'))return asset
  await asset.body?.cancel()
  if(new URL(request.url).pathname.endsWith('.css'))return Response.redirect(new URL(style,request.url),302)
  // An older page has no knowledge of /play/. Return a tiny ES module
  // so the browser gets a matching document, script and styles together.
  const jump=`if (new URL(import.meta.url).origin === location.origin && location.pathname !== '/play/')
    location.replace('/play/' + location.search + location.hash)`
  return new Response(request.method==='HEAD'?null:jump,{headers:{
    'Content-Type':'application/javascript; charset=utf-8','Cache-Control':'no-store',
    'X-Content-Type-Options':'nosniff',
  }})
}

function interval(range,size){
  const m=/^bytes=(\d*)-(\d*)$/i.exec(range||'')
  // Unsupported units and multipart ranges fall back to a normal GET.
  if(!m||!m[1]&&!m[2])return null
  const first=m[1]?Number(m[1]):Math.max(0,size-Number(m[2]))
  const last=m[1]&&m[2]?Math.min(size-1,Number(m[2])):size-1
  return first>last?false:{first,last}
}

// Pages can ignore Range on a static file. Trim only the two ends of a
// seek. Interior assets are piped directly, with stream backpressure.
async function section(body,output,first,last){
  const reader=body.getReader(),writer=output.getWriter()
  let at=0
  try{
    while(at<=last){
      const {value,done}=await reader.read()
      if(done)throw new Error('Short movie asset')
      const next=at+value.byteLength
      if(next>first)await writer.write(value.subarray(Math.max(0,first-at),last-at+1))
      at=next
    }
  }finally{
    writer.releaseLock()
    await reader.cancel().catch(()=>{})
  }
}

// Some Pages locations can still be warming up after a deployment.
// A failed subrequest must not close an otherwise valid media response.
async function source(env,url){
  for(let pass=0;pass<2;pass++){
    let asset
    try{asset=await env.ASSETS.fetch(url)}
    catch(e){if(pass)throw e;continue}
    if(asset.status===200&&asset.body)return asset.body
    await asset.body?.cancel()
    if(asset.status<500)break
  }
  throw new Error('Missing movie asset')
}

async function send(request,env,output,parts,first,last){
  let base=0
  try{
    for(const [path,length] of parts){
      const start=base
      base+=length
      if(base<=first)continue
      if(start>last)break
      // Do not forward the client's range or validators to a single part.
      const body=await source(env,new URL(path,request.url).href)
      if(first<=start&&last>=base-1)await body.pipeTo(output,{preventClose:true})
      else await section(body,output,Math.max(0,first-start),Math.min(length-1,last-start))
    }
    await output.close()
  }catch(error){
    // A new seek may cancel a still-active response.
    await output.abort(error).catch(()=>{})
  }
}

export default {
  async fetch(request,env,ctx){
    const path=new URL(request.url).pathname
    if(!['GET','HEAD'].includes(request.method))return env.ASSETS.fetch(request)
    if(/^\/assets\/index-[\w-]{8}\.(?:js|css)$/.test(path))return oldEntry(request,env)
    if(!Object.hasOwn(movies,path))return env.ASSETS.fetch(request)
    const {size,hash,parts,whole}=movies[path]
    const etag='"'+hash+'"'
    const headers=new Headers({
      'Content-Type':'video/mp4','Accept-Ranges':'bytes','ETag':etag,
      'Access-Control-Allow-Origin':'*','Cache-Control':'public, max-age=0, must-revalidate',
    })
    if(request.headers.get('If-None-Match')===etag)return new Response(null,{headers,status:304})
    if(request.method==='HEAD'){
      headers.set('Content-Length',size)
      return new Response(null,{headers})
    }
    const tag=request.headers.get('If-Range')
    const part=(!tag||tag===etag)?interval(request.headers.get('Range'),size):null
    if(part===false){
      headers.set('Content-Range','bytes */'+size)
      return new Response(null,{status:416,headers})
    }
    const {first,last}=part??{first:0,last:size-1},n=last-first+1
    headers.set('Content-Length',n)
    if(part)headers.set('Content-Range','bytes '+first+'-'+last+'/'+size)
    const {readable,writable}=new FixedLengthStream(n)
    const assets=whole&&first===0?[[whole,size]]:parts
    ctx.waitUntil(send(request,env,writable,assets,first,last))
    return new Response(readable,{status:part?206:200,headers})
  },
}
