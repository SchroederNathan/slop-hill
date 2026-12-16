// The shadow and rain passes only write depth. WebGL 2 can attach
// that texture on its own. Keep the ordinary render target available
// as a fallback if a driver rejects the depth-only framebuffer.
export function setupDepth(r,target,width=target.width,height=width){
  target.setSize(width,height)
  if(!r.setRenderTargetFramebuffer)return r.initRenderTarget(target)
  const gl=r.getContext(),depth=target.depthTexture
  depth.image.width=target.width
  depth.image.height=target.height
  depth.needsUpdate=true
  r.initTexture(depth)
  // Three r187 can bind an external framebuffer, but its allocator
  // requires a colour texture. Only borrow the handle of the depth
  // texture. Three still owns the sampler, storage and texture lifetime.
  const id=r.properties.get(depth).__webglTexture
  if(!id)return r.initRenderTarget(target)
  const fbo=gl.createFramebuffer()
  if(!fbo)return r.initRenderTarget(target)
  const prior=r.getRenderTarget()
  let ready=false
  try{
    r.setRenderTargetFramebuffer(target,fbo)
    r.setRenderTarget(target)
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,id,0)
    gl.drawBuffers([gl.NONE])
    gl.readBuffer(gl.NONE)
    ready=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE
  }finally{
    r.setRenderTarget(prior)
    if(!ready)release()
  }
  // setSize dispatches dispose. Keep the same DepthTexture object in
  // every sampler and give it fresh storage on the next allocation.
  function release(){
    target.removeEventListener('dispose',release)
    r.properties.remove(target)
    gl.deleteFramebuffer(fbo)
    depth.dispose()
  }
  if(ready)target.addEventListener('dispose',release)
  else r.initRenderTarget(target)
}
