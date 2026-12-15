// The rain field lives on a periodic pane. Distances are millimetres,
// velocities mm/s, volume in units of one drop with a 1 mm contact radius.
// Gravity unpins the large drops. Their moving rims collect smaller ones,
// lose water to the trail and eventually stick again.
import {random} from '../world/build.js'

export const paneWidth=768
export const paneHz=60
const pitch=12,side=paneWidth/pitch
const bins=side*side
const wrap=x=>x<0?x+paneWidth:x>=paneWidth?x-paneWidth:x
const nearest=x=>x-paneWidth*Math.round(x/paneWidth)
const maxDrops=10976,maxTrail=12544
export const maxBeads=(maxDrops+maxTrail)*4

export class Runoff {
  constructor(seed=528113){
    this.rng=random(seed)
    this.beads=[]
    this.head=new Int32Array(bins)
    this.traces=new Float32Array(4*maxTrail)
    this.writer=0
    this.clock=0
    this.joined=0
  }
  impact(x,y,r){
    const {rng,beads}=this
    if(beads.length>=maxDrops)return
    beads.push({x,y,r,mass:r*r*r,dx:0,dy:0,life:0,pin:rng(2.755,3.621),next:-1})
  }
  populate(){
    // Start with the adhered drops left from the last shower.
    const r=this.rng
    for(let i=0;i<5810;i++)
      this.impact(r(0,paneWidth),r(0,paneWidth),.478+1.937*r()**1.53)
    for(let i=0;i<12;i++)this.tick()
  }
  tick(flux=1){
    const {beads,head,rng:r,traces}=this
    this.clock++
    const arrivals=Math.floor(14.86*flux+r())
    for(let i=0;i<arrivals;i++)
      this.impact(r(0,paneWidth),r(0,paneWidth),.636+2.21*r()**1.85)
    head.fill(-1)
    let total=0
    for(let i=0;i<beads.length;i++){
      const a=beads[i]
      if(a.mass<.067)continue
      const cell=Math.floor(a.x/pitch)+side*Math.floor(a.y/pitch)
      a.next=head[cell]
      head[cell]=total
      beads[total++]=a
    }
    beads.length=total
    for(let i=0;i<total;i++){
      const a=beads[i]
      if(a.mass<=0)continue
      if(a.dy>0||a.life===0){
        // At terminal speed a drop advances under 4.5 mm in one tick.
        // Search the neighbouring buckets, including across the tile seam.
        const x=Math.floor(a.x/pitch)+side,y=Math.floor(a.y/pitch)+side
        for(let u=x-1;u<=x+1;u++)for(let v=y-1;v<=y+1;v++){
          let j=head[u%side+side*(v%side)]
          for(;j>=0;j=beads[j].next){
            const b=beads[j]
            if(i===j||b.mass<=0)continue
            const dx=nearest(b.x-a.x),dy=nearest(b.y-a.y)
            const reach=(a.r+b.r)*.953
            if(dx*dx+dy*dy>reach*reach)continue
            const mass=a.mass+b.mass
            const fraction=b.mass/mass
            a.x=wrap(a.x+dx*fraction)
            a.y=wrap(a.y+dy*fraction)
            a.dx+=(b.dx-a.dx)*fraction+dx*.69
            a.dy+=(b.dy-a.dy)*fraction
            a.mass=mass
            a.r=Math.cbrt(mass)
            b.mass=0
            this.joined++
          }
        }
      }
      a.life++
      const u=a.dy>0?2.214:a.pin
      if(a.r>u){
        const speed=Math.min(266,34+145*(a.r-u))
        a.dy+=(speed-a.dy)*.184
        a.dx=.887*a.dx+r(-5.2,5.2)
        const drop=a.dy/paneHz
        const nx=a.dx/paneHz
        const steps=Math.ceil(drop*.643)
        const width=Math.min(1.76,.384*a.r)
        for(let j=0;j<steps;j++){
          const t=j/steps,k=this.writer
          traces[k]=wrap(a.x+t*nx)
          traces[k+1]=wrap(a.y-t*drop)
          traces[k+2]=width*r(.763,1.014)
          traces[k+3]=this.clock
          this.writer=(k+4)%traces.length
        }
        a.x=wrap(a.x+nx)
        a.y=wrap(a.y-drop)
        a.mass=Math.min(103,a.mass)-drop*width*width*.313
      }else{
        a.dx=a.dy=0
        a.mass-=.00091+.0006*a.r
      }
      a.r=Math.cbrt(Math.max(0,a.mass))
    }
  }
  // Pack one stream for the instanced raster pass. Negative radii denote
  // the thin wet trail, where the contact angle is much smaller.
  pack(out){
    let k=0
    const point=(x,y,r,stretch)=>{
      out[k++]=x;out[k++]=y;out[k++]=r;out[k++]=stretch
    }
    const emit=(x,y,r,stretch)=>{
      const w=1.22*Math.abs(r),h=w*stretch
      point(x,y,r,stretch)
      const ox=x<w?paneWidth:x>paneWidth-w?-paneWidth:0
      const oy=y<h?paneWidth:y>paneWidth-h?-paneWidth:0
      if(ox)point(x+ox,y,r,stretch)
      if(oy)point(x,y+oy,r,stretch)
      if(ox&&oy)point(x+ox,y+oy,r,stretch)
    }
    for(const a of this.beads)if(a.mass>.067)
      emit(a.x,a.y,a.r,1+.00217*a.dy)
    const t=this.traces
    for(let i=0;i<t.length;i+=4){
      const age=this.clock-t[i+3]
      if(t[i+2]>.01&&age<72)emit(t[i],t[i+1],-t[i+2]*(1-age/79),1.47)
    }
    return k/4
  }
}
