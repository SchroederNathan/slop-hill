// Each 4 metre cube owns the finite lights intersecting it. The table lives in
// the unused prefix of the same float texture as the fire BVHs. Mirrors and the
// main camera therefore agree on every source, even across a room threshold.
export const lightGrid={origin:[-168,-12,-176],dims:[84,13,86],step:4}
const {origin,dims,step}=lightGrid
const volume=dims[0]*dims[1]*dims[2]
export const base=Math.ceil(volume/4)
export const limit=32

export function lighting(lamps){
  const bins=new Array(volume)
  const data=new Array(4*base).fill(0)
  for(let i=0;i<lamps.length;i++){
    const {p,radius,colour,station}=lamps[i]
    data.push(...p,radius,...colour,station)
    const min=p.map((a,k)=>Math.floor((a-radius-origin[k])/step))
    const max=p.map((a,k)=>Math.floor((a+radius-origin[k])/step))
    if(min.some(v=>v<0)||max.some((v,k)=>v>=dims[k]))throw Error('Light outside cluster volume '+i)
    const d2=(j,k)=>Math.max(0,Math.abs(origin[k]+(j+.5)*step-p[k])-.5*step)**2
    for(let z=min[2];z<=max[2];z++)for(let y=min[1];y<=max[1];y++)for(let x=min[0];x<=max[0];x++){
      if(d2(x,0)+d2(y,1)+d2(z,2)>radius*radius)continue
      const cell=x+dims[0]*(y+dims[1]*z)
      const bin=bins[cell]??=[]
      bin.push(i)
    }
  }
  for(let i=0;i<volume;i++){
    const ids=bins[i]
    if(!ids)continue
    // A float exactly represents all 24 bits. Six low bits are the length.
    if(ids.length>limit||data.length>=1<<20)throw Error('Light cluster overflow')
    data[i]=data.length*16+ids.length
    data.push(...ids)
    while(data.length%4)data.push(-1)
  }
  return data
}

export function lightDefines(){
  return [
    '#define GRID_ORIGIN vec3('+origin.map(x=>x+'.')+')',
    '#define GRID_SHAPE ivec3('+dims+')',
    '#define CELL_WIDTH '+step+'.',
    '#define FIRST_LAMP '+base,
    '#define MAX_LAMPS '+limit,
  ]
}
