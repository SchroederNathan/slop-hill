import {grid,riseAt} from './parkland.js'

// The debris band on the second storeys fixes the level on Wexler's roll.
export const crest=5.736
export const span=352
export const wake=5.25
// Streets replace the harbour as the shoreline. Project a horizontal
// slice through each collision solid and take the minimum distance to
// the resulting walls and piles. The depth of the paper boats is tiny.
export function soundings(blocks,n){
  const field=new Uint8Array(n*n).fill(255),step=span/n
  const tile=x=>Math.max(0,Math.min(n,Math.round((x+span*.5)/step)))
  for(const [x,y,z,w,h,d,yaw,pitch,roll] of blocks){
    const c=Math.cos(yaw),s=Math.sin(yaw)
    const a=Math.cos(pitch),b=Math.sin(pitch),e=Math.cos(roll),f=Math.sin(roll)
    const halfWidth=(w*e+h*Math.abs(f))*.5
    const halfDepth=(a*d+Math.abs(b)*(h*e+w*Math.abs(f)))*.5
    const height=(h*e+w*Math.abs(f))*a+Math.abs(b)*d
    if(Math.abs(y-crest)>height*.5+.145)continue
    const rx=halfWidth*Math.abs(c)+halfDepth*Math.abs(s)+wake
    const rz=halfDepth*Math.abs(c)+halfWidth*Math.abs(s)+wake
    const left=tile(x-rx),right=tile(x+rx),top=tile(z-rz),bottom=tile(z+rz)
    for(let j=top;j<bottom;j++){
      const dz=(j+.5)*step-span*.5-z
      for(let i=left;i<right;i++){
        const dx=(i+.5)*step-span*.5-x
        const u=dx*c-dz*s,v=dx*s+dz*c
        const ex=Math.max(0,Math.abs(u)-halfWidth),ez=Math.max(0,Math.abs(v)-halfDepth)
        const dy=a*e*(crest-y)-u*f+v*b*e
        const fall=Math.max(0,Math.abs(dy)-.5*h-.124)
        const q=Math.sqrt(ex*ex+ez*ez+fall*fall)
        const k=i+j*n
        field[k]=Math.min(field[k],Math.round(255*q/wake))
      }
    }
  }
  // The park is not a box. In shallow water the contours of the hill
  // determine where the wavelets begin to break.
  for(let j=tile(grid.z);j<tile(grid.z+grid.depth);j++){
    for(let i=tile(grid.x);i<tile(grid.x+grid.width);i++){
      const y=riseAt((i+.5)*step-span*.5,(j+.5)*step-span*.5)
      const k=i+j*n
      field[k]=Math.min(field[k],Math.max(0,Math.round(255*(crest-y)/1.04)))
    }
  }
  return field
}
