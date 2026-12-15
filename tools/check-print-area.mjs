// Check all the saved formats without a browser or a GPU. Every point at
// the edge of a section must give the same scene ray as the complete lens.
import {strict as assert} from 'node:assert'
import {PerspectiveCamera,Vector3} from 'three'
import {printArea,printTiles} from '../app/print-frame.js'

const ratios={cinema:20/9,wide:16/9,classic:4/3,square:1,portrait:4/5,tall:9/16}
const frames=[[1280,720],[393,853],[1779,911],[680,680],[3440,1440],[320,568],[916,433]]
let cases=0,checks=0
for(const [w,h] of frames)for(const [crop,ratio] of Object.entries({screen:w/h,...ratios})){
  for(const size of ['screen','high','ultra']){
    const area=printArea(w,h,w/h,crop,size)
    const {width,height,x,y}=area
    assert(x===1||y===1)
    assert(x>0&&y>0&&x<=1&&y<=1)
    assert(Math.abs(width-height*ratio)<=Math.max(1,ratio))
    if(size==='screen')assert(width<=w&&height<=h)
    if(size==='high')assert(Math.max(width,height)<=1920)
    if(size==='ultra')assert(Math.max(width,height)<=3840)
    // Allow for a fraction of a pixel of rounding when sizing a print.
    const view=new PerspectiveCamera(61,(width/x)/(height/y),.05,560)
    const section=view.clone()
    const tiles=printTiles(area,size==='ultra')
    assert.equal(tiles.length,size==='ultra'?4:1)
    let total=0
    for(const [i,t] of tiles.entries()){
      const {fullW,fullH,u,v,tw,th,sx,sy,dx,dy,w:sw,h:sh}=t
      if(size!=='screen')assert(tw*th<=2400000)
      assert(sx>=0&&sy>=0&&sx+sw<=tw&&sy+sh<=th)
      assert(dx>=0&&dy>=0&&dx+sw<=width&&dy+sh<=height)
      for(const other of tiles.slice(0,i))assert(
        dx>=other.dx+other.w||other.dx>=dx+sw||dy>=other.dy+other.h||other.dy>=dy+sh)
      total+=sw*sh
      section.setViewOffset(fullW,fullH,u,v,tw,th)
      for(const px of [0,sw/2,sw])for(const py of [0,sh/2,sh]){
        const part=new Vector3(2*(sx+px)/tw-1,1-2*(sy+py)/th,0)
        const whole=new Vector3((2*(dx+px)/width-1)*x,(1-2*(dy+py)/height)*y,0)
        assert(part.unproject(section).distanceTo(whole.unproject(view))<1e-10)
        checks++
      }
    }
    assert.equal(total,width*height)
    cases++
  }
}
console.log(cases,'frames,',checks,'edge and centre rays agree, no gaps or overlaps')
