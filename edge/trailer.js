// Pages can return the entire static file for a byte-range request. Limit
// this Function to the movie, so loading or playing the game stays static.
function interval(range,size){
  const m=/^bytes=(\d*)-(\d*)$/i.exec(range||'')
  // Unsupported units and multipart ranges fall back to a normal GET.
  if(!m||!m[1]&&!m[2])return null
  const first=m[1]?Number(m[1]):Math.max(0,size-Number(m[2]))
  const last=m[1]&&m[2]?Math.min(size-1,Number(m[2])):size-1
  return first>last?false:{first,last}
}

// Consume only as far as the last requested byte. Don't keep a second
// copy of the movie in the isolate while the client plays or scrubs.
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
    await writer.close()
  }catch(error){
    // The browser can cancel the previous response on a new seek.
    await writer.abort(error).catch(()=>{})
  }finally{
    await reader.cancel().catch(()=>{})
  }
}

export default {
  async fetch(request,env,ctx){
    const asset=await env.ASSETS.fetch(request)
    if(new URL(request.url).pathname!=='/trailer.mp4'||asset.status!==200||
      !['GET','HEAD'].includes(request.method))return asset
    const headers=new Headers(asset.headers)
    // Pages adds the length outside the Function. Use the exact size of
    // the accompanying static MP4, supplied by the production build.
    const size=__TRAILER_BYTES__
    headers.set('Content-Length',size)
    headers.set('Accept-Ranges','bytes')
    const tag=request.headers.get('If-Range')
    const part=request.method==='GET'&&(!tag||tag===headers.get('ETag'))?
      interval(request.headers.get('Range'),size):null
    if(request.method==='HEAD')return new Response(null,{headers})
    if(part===false){
      await asset.body.cancel()
      headers.delete('Content-Length')
      headers.set('Content-Range','bytes */'+size)
      return new Response(null,{status:416,headers})
    }
    const {first,last}=part??{first:0,last:size-1},n=last-first+1
    if(part){
      headers.set('Content-Length',n)
      headers.set('Content-Range','bytes '+first+'-'+last+'/'+size)
    }
    // The runtime can omit a manual Content-Length on an unknown-length
    // body. A fixed stream also handles full downloads and stale If-Range.
    const {readable,writable}=new FixedLengthStream(n)
    if(n===size)ctx.waitUntil(asset.body.pipeTo(writable).catch(()=>{}))
    else ctx.waitUntil(section(asset.body,writable,first,last))
    return new Response(readable,{status:part?206:200,headers})
  },
}
