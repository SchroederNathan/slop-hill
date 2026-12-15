// Wexler measured the position of the tripod and the subject separately.
// Bearings vary a little as the photographer moves around the brass mark.
export const studio=38
export const tray=42
export const prints=[
  {id:39,title:'The call box',place:'Exchange Square',weather:'sunbreak',power:1,
    here:[10.21,0,86.442],subject:[12.53,1.823,89.699],mark:[10.723,.046,87.157]},
  {id:40,title:'The diner sign',place:'Gull Line break',weather:'moonlight',power:2,
    here:[-8.427,7.504,6.41],subject:[2.98,6.02,20.33],mark:[-8.238,8.55,6.987]},
  {id:41,title:'The wheel',place:'Glassy Point gallery',weather:'moonlight',power:1.35,
    here:[55.174,24.656,-149.514],subject:[126.331,11.179,-96.718],mark:[55.295,25.563,-148.928]},
]
export const latent=prints.reduce((bits,p)=>bits+2**p.id,0)
export const picture=id=>prints.find(p=>p.id===id)
export const proof=id=>'/studio/print-'+id+'.webp'
export function sight([x,y,z],subject){
  const dx=subject[0]-x,dz=subject[2]-z
  return [Math.atan2(-dx,-dz),Math.atan2(subject[1]-y,Math.hypot(dx,dz))]
}
export function contact(p){
  const [x,y,z]=p.here
  return [...p.here,...sight([x,y+1.62,z],p.subject)]
}
