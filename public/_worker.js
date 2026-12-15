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
    const size=Number(headers.get('Content-Length'))
    if(!Number.isSafeInteger(size)||!size||headers.has('Content-Encoding'))return asset
    headers.set('Accept-Ranges','bytes')
    const tag=request.headers.get('If-Range')
    const part=request.method==='GET'&&(!tag||tag===headers.get('ETag'))?
      interval(request.headers.get('Range'),size):null
    if(part===null)return new Response(asset.body,{headers})
    if(part===false){
      await asset.body.cancel()
      headers.delete('Content-Length')
      headers.set('Content-Range','bytes */'+size)
      return new Response(null,{status:416,headers})
    }
    const {first,last}=part,n=last-first+1
    headers.set('Content-Length',n)
    headers.set('Content-Range','bytes '+first+'-'+last+'/'+size)
    if(n===size)return new Response(asset.body,{status:206,headers})
    const {readable,writable}=new FixedLengthStream(n)
    ctx.waitUntil(section(asset.body,writable,first,last))
    return new Response(readable,{status:206,headers})
  },
}
