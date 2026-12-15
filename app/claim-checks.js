import * as T from 'three'
import {paper,letter,stain,plaque} from './printshop.js'
import {count,stubAt,issue} from '../world/luggage.js'

// The travelling copy is the part above the perforation. Its customer
// half is stamped with the same die but never carries the locker number.
const w=256,h=384
const stock=['#ecdaab','#ddbf8b','#f1d9b5','#edcf98']
const key='#302518'
function drawCheck(c,n,copy=false){
  const {ink,symbol,bands,notch,locker}=issue(n)
  c.save()
  c.beginPath()
  c.moveTo(6,46);c.lineTo(48,5);c.lineTo(w-48,5);c.lineTo(w-6,46)
  c.lineTo(w-6,h-6)
  c.lineTo(168,h-6)
  if(notch===0)c.lineTo(128,h-57)
  if(notch===1){c.lineTo(168,h-47);c.lineTo(88,h-47)}
  if(notch===2)c.arc(128,h-6,40,0,Math.PI,true)
  c.lineTo(88,h-6);c.lineTo(6,h-6);c.closePath()
  c.clip()
  c.fillStyle=stock[n%4]
  c.fillRect(0,0,w,h)
  c.strokeStyle='#624832';c.lineWidth=5
  c.stroke()
  c.strokeStyle='#473527a3';c.lineWidth=2
  for(const x of [15,241]){c.beginPath();c.moveTo(x,53);c.lineTo(x,368);c.stroke()}
  const disc=(x,y,r,colour)=>{
    c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=colour;c.fill()
  }
  disc(128,34,25,'#8e5a2e')
  disc(128,34,18,'#412917')
  disc(128,34,15,'#ebaf57')
  disc(128,34,11,'#120e0b')
  letter(c,'W  S',43,58,'bold 17px Georgia,serif',key)
  letter(c,'R  y',213,58,'bold 17px Georgia,serif',key)
  c.fillStyle=ink
  c.fillRect(19,77,218,111)
  const fill='#fff2ce'
  c.fillStyle=fill
  const cx=128,cy=132
  c.beginPath()
  if(symbol)for(let j=0;j<2*symbol;j++){
    const a=Math.PI*(j/symbol-.5),r=j%2?(symbol===4?17:24):51
    c.lineTo(cx+r*Math.cos(a),cy+r*Math.sin(a))
  }
  else{
    c.arc(cx,cy,42,0,2*Math.PI)
    c.moveTo(cx+19,cy);c.arc(cx,cy,19,2*Math.PI,0,true)
  }
  c.fill()
  c.strokeStyle=key
  c.strokeRect(19,198,218,69)
  if(copy){
    letter(c,'VALE',128,229,'bold 48px Georgia,serif',key)
  }else{
    letter(c,'LOCKER',76,223,'bold 21px monospace',key)
    letter(c,'Nº '+(42252+41*n),76,248,'17px monospace',key)
    letter(c,('0'+locker),179,236,'bold 68px Georgia,serif',key)
  }
  c.fillStyle=ink
  for(let i=0;i<bands;i++)c.fillRect(8,294+17*(i-(bands-1)/2),240,12)
  for(let j=0;j<19;j++)c.fillRect(16+12*j,320,6,2)
  for(let j=0;j<18;j++)c.fillRect(21+(j<9?0:103)+j*6,336,j%2?4:1,26)
  c.restore()
}

export function counterfoil(canvas){
  canvas.width=w;canvas.height=h
  const c=canvas.getContext('2d')
  drawCheck(c,0,true)
  stain(c,w,h,207,.91)
}

export function checks(view,group){
  const atlas=paper(w*8,h*5,(c,width,height)=>{
    for(let n=0;n<count;n++){
      c.save()
      c.translate(w*(n%8),h*(4-(n>>3)))
      drawCheck(c,n)
      c.restore()
    }
    stain(c,width,height,715,.94)
  })
  const sheet=plaque(view,group,[0,0,0],.178,.267,atlas,.29,.764,count)
  const offset=new T.Matrix4()
  const step=(i,mat,pitch)=>{
    const [x,y,z]=stubAt(i%8)
    const tilt=.088*Math.sin(277*i+1.81)+pitch*.347
    offset.makeRotationZ(tilt)
    offset.setPosition(x+.111*Math.sin(tilt),y,z)
    sheet.setMatrixAt(i,offset.premultiply(mat))
  }
  sheet.boundingSphere=new T.Sphere(new T.Vector3(0,4,0),12)
  return {sheet,step}
}
