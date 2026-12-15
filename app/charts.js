// Six bedside pressure traces on a single, continuous roll. Time
// moves from left to right. The red register mark is at seventeen past.
import {paper,letter,stain} from './printshop.js'
import {random} from '../world/build.js'

const red='#95231d',ink='#22312e'
const gaussian=x=>Math.exp(-x*x)
function trace(c,bed,w,h){
  const r=random(5213+bed)
  const x=44,y=128,left=x,right=w-44,span=right-left
  const hh=270
  c.fillStyle='#f1dfbb'
  c.fillRect(0,0,w,h)
  for(let k=0;k<=80;k++){
    const point=left+k*span/80
    c.fillStyle=k%10?'#bc6e5157':'#a54939b8'
    c.fillRect(point,y,k%10?1:2,hh)
    if(k%10===0)letter(c,'13 14 15 16 17 18 19 20 21'.split(' ')[k/10],point,y-21,
      'bold 23px monospace',k===40?red:ink)
  }
  for(let k=0;k<=24;k++){
    c.fillStyle=k%4?'#bc6e5157':'#a54939b8'
    c.fillRect(left,y+hh*k/24,span,k%4?1:2)
  }
  c.fillStyle=ink
  c.fillRect(left,76,span,2)
  letter(c,'ST. IRENE    /    WARD  C',left,44,'bold 27px Georgia,serif',ink,'left',324)
  letter(c,'04  h',w*.5,44,'bold 23px monospace',ink)
  letter(c,'BED   0'+(bed+1),right,43,'bold 37px monospace',ink,'right')
  c.beginPath()
  let noise=0
  for(let i=0;i<=span*3;i++){
    const u=i/(span*3)
    const t=8*u
    const f=[1.85,3.53,1.79,2.26,2.92,1.46][bed]
    const q=(f*t+.058*Math.sin(t*3+bed)+bed*.166)%1
    const signal=1.09*gaussian((q-.206)/.097)+.46*gaussian((q-.356)/.181)+.212*gaussian((q-.633)/.107)
    const breathing=1+.104*Math.sin(6.271*u+.8)+.056*Math.cos(t*1.31)
    const active=bed===0?t<2.716:bed===1?true:bed===2?t<1.7||t>2.2:
      bed===3?t<1.843||t>4.813:bed===4?t<4.222:bed===5?t<.541:false
    const amplitude=(.81+r(-.012,.012))*(active?1:0)
    noise=.76*noise+r(-.95,.95)
    const dy=noise+(active?.806*Math.sin(u*112)+3.7*Math.cos(t*1.227):.17)
    const py=y+hh-42-dy-amplitude*signal*152*breathing
    c.lineTo(left+i/3,py)
  }
  c.lineJoin='round'
  c.strokeStyle='#071b21'
  c.lineWidth=5.82
  c.stroke()
  c.strokeStyle=red;c.lineWidth=3.72
  c.beginPath();c.moveTo(w*.5,117);c.lineTo(w*.5,411);c.stroke()
  c.fillStyle=red
  c.beginPath();c.moveTo(w*.5-12,116);c.lineTo(w*.5+12,116);c.lineTo(w*.5,142);c.fill()
  letter(c,'PRESSURE',left,449,'bold 22px monospace',ink,'left')
  letter(c,'04.17   /   ROLL',w*.5,449,'bold 28px monospace',red)
  letter(c,'mm Hg',right,449,'bold 22px monospace',ink,'right')
  for(const side of [0,w-19]){
    c.fillStyle='#291c1b'
    for(let i=0;i<16;i++)c.fillRect(side+5,11+i*h/16,9,11)
  }
}

export function records(){
  return paper(1024,3000,(c,w,height)=>{
    const h=height/6
    for(let i=0;i<6;i++){
      c.save()
      c.translate(0,i*h)
      trace(c,i,w,h)
      c.restore()
    }
    stain(c,w,height,32,.712)
  })
}
export function selector(){
  return paper(432,432,(c,w,h)=>{
    c.fillStyle='#322a25'
    c.fillRect(0,0,w,h)
    c.fillStyle='#e7d4ad'
    c.beginPath();c.arc(216,216,205,0,Math.PI*2);c.fill()
    for(let i=0;i<6;i++){
      const a=(i-2.5)*.9,x=Math.sin(a),y=-Math.cos(a)
      letter(c,i+1,216+x*161,216+y*161,'bold 50px Georgia,serif')
      for(let j=0;j<5;j++){
        if(i===5&&j>0)continue
        const q=a+j*.18
        c.beginPath()
        for(const r of [j?189:182,202])c.lineTo(216+Math.sin(q)*r,216-Math.cos(q)*r)
        c.strokeStyle='#35241f';c.lineWidth=j?2.6:6;c.stroke()
      }
    }
    stain(c,w,h,199)
  })
}
