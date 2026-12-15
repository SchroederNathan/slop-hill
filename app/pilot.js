import {active,nameOf} from './story.js'
import {distance} from './routes.js'
import {approach} from '../world/bearings.js'

export const feet=f=>[f[0],f[16],f[2]]
export function length(points){
  let sum=0
  for(let i=1;i<points.length;i++)sum+=distance(points[i-1],points[i])
  return sum
}
const flat=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2])
function offCourse(p,a,b){
  const x=b[0]-a[0],z=b[2]-a[2]
  const t=Math.min(1,Math.max(0,((p[0]-a[0])*x+(p[2]-a[2])*z)/(x*x+z*z||1)))
  return Math.hypot(p[0]-a[0]-x*t,p[2]-a[2]-z*t)>.53||
    p[1]>Math.max(a[1],b[1])+.67||p[1]<Math.min(a[1],b[1])-.67
}
const close=(a,b,r)=>flat(a,b)<r&&Math.abs(a[1]-b[1])<.52

// Distances to the next bend and the complete journey serve different
// purposes. The diamond points along the path, the top line counts down
// the route to the actual receiver, including ramps and changes of floor.
function instruction(id,p,q,last){
  if(last)return nameOf(id)
  const [x,y,z]=q,up=y-p[1]>.89,down=p[1]-y>.89
  if(x>17.83&&x<29.12&&z>91.52&&z<107.41){
    if(z>102)return 'Wet bench'
    if(z>99.33)return 'Behind the curtain'
    return id===42?'Darkroom door':'Wexler Photo'
  }
  if(x< -14&&x> -21&&z>5.9&&z<26.13)return 'Gull Line stairs'
  if(Math.abs(x+25.81)<2&&z> -2.3&&z<3.7&&y>6.2)return 'Boarding plank'
  if(y>7&&x< -14&&z> -11&&z< -1&&x> -26)return down?'Boarding plank':'Main deck'
  if(y>7&&z> -7&&z<9.3)return x>p[0]?'Eastbound track':'Westbound track'
  if(y>=10&&x<0&&z< -7){
    if(up||down)return 'Bridge stairs'
    if(y>17)return z< -51?'Bridge wing':'Pilot house'
    return id===10?'Foredeck':'Main deck'
  }
  if(x< -103&&z< -118){
    if(z> -126)return x< -131?'West landing':'Echo Rock span'
    if(z< -157)return 'Listening gallery'
    return z> -140?'Survey entrance':'Specimen hall'
  }
  if(z< -143&&x<62&&x>46)return 'Lighthouse stairs'
  if(z< -73&&x>82&&x<95)return 'East sea wall'
  if(z< -73&&x< -90&&x> -104)return 'West sea wall'
  if(x>104&&x<114&&z>96&&z<106)return 'Bell tower stairs'
  if(x>9&&x<13&&Math.abs(z-15.89)<1.87)return 'Diner entrance'
  if(x>31.68&&x<35.59&&z< -4.6&&z> -10.66)return 'Clinic entrance'
  if(x< -112&&x> -147&&z>10&&z<34){
    if(x< -141&&z>15)return 'Gallery stairs'
    return y>3?'West gallery':'Cold store'
  }
  if(x< -119&&x> -141&&z>40&&z<67)return 'Herring Row'
  if(up||down)return up?'Climb':'Descend'
  if(id===0&&z>19.7&&x>5&&x<10.2)return 'Diner corner'
  if(Math.abs(z-2)<6.15&&y<2)return 'Under the railway'
  const compass=['North','Northeast','East','Southeast','South','Southwest','West','Northwest']
  return compass[(Math.round(Math.atan2(x-p[0],p[2]-z)*4/Math.PI)+8)%8]
}

export class Pilot {
  constructor(world){
    this.map=world.harbour
    this.signals=world.signals
    this.reset()
  }
  reset(){
    this.path=null
    this.id=-1
    this.last=null
  }
  course(origin,id){
    const route=this.map.path(origin,approach[id])
    return route?.map(t=>t.p)??[origin,approach[id]]
  }
  update(p,id){
    const {path,map}=this
    // Trim a corner only if a straight walk really connects these floors.
    // A player can veer away, turn back, or arrive here from a roof.
    if(path&&this.id===id&&distance(p,this.last)<3.1){
      const here=map.nearest(p,1.5)
      if(here){
        for(let j=path.length-1;j>=1;j--){
          if(map.visible(here,path[j])||j===1&&close(p,path[j].p,.27)){
            const trim=close(p,path[j].p,.19)&&j<path.length-1?j+1:j
            if(trim!==1)this.path=[here,...path.slice(trim)]
            this.last=p
            return
          }
        }
        // A few centimetres of drift at a raster edge can briefly hide the
        // next portal. Keep the current leg while still on the same line.
        if(!offCourse(p,path[0].p,path[1].p)){
          this.last=p
          return
        }
      }
    }
    this.id=id
    this.last=p
    this.path=map.path(p,approach[id])
  }
  bearing(f,selected=-1){
    const id=active(f[12],selected)
    if(id<0)return null
    const p=feet(f)
    if(this.id!==id||!this.last||distance(this.last,p)>.095)this.update(p,id)
    // A fresh route from the far side of a narrow doorway may include
    // the threshold we just crossed. Never turn back for a few centimetres.
    while(this.path?.length>2&&close(p,this.path[1].p,.156))this.path.shift()
    const end=this.signals.find(a=>a[0]===id)
    const points=this.path?.slice(1).map(s=>s.p)??[approach[id]]
    const q=points[0],last=points.length===1
    // A receiver can be in range while the player is beside a window.
    // Keep pointing to the open side until they reach the approach.
    const final=last&&close(p,q,1.12)
    const point=final?end.slice(1,4):[q[0],q[1]+1.33,q[2]]
    const a=Math.atan2(p[0]-point[0],p[2]-point[2])-f[3]
    return {id,point,title:instruction(id,p,q,last),distance:length([p,...points]),
      leg:final?distance(f,point):distance(p,q),angle:Math.atan2(Math.sin(a),Math.cos(a))}
  }
}

