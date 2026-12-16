import {reelFrames} from './reel-frames.js'

self.onmessage=async({data})=>{
  self.onmessage=null
  try{
    const reel=await reelFrames(data)
    self.postMessage(reel,reel.frames.map(frame=>frame.buffer))
  }catch{
    // The worker may lack ImageBitmap or a 2D canvas. Retry on the page.
    self.postMessage(null)
  }
}
