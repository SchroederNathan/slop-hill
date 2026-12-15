// The Sounder IV is fitted to all four shore sets. Dimensions in metres.
// The face is the datum. Every moving part is registered to this same plane.
import {mat,finishes,District,TAU,X,Y,Z,add,scale,random} from './build.js'
import {rim,loft,turn,cap,trim} from './form.js'
import {inserts} from './inserts.js'

export const tuningAxis=[.045,.212,.009]
const paint=(layer,tint,span=.224)=>({...mat('plate',tint,span),layer})
const brass=paint(finishes.BRASS,0xd7a658)
const rimMetal=paint(finishes.NICKEL,0xd6d0b9)
const amber=paint(finishes.TIN,0xecac49)
const ivory=paint(finishes.TIN,0xefe3c5)
const rubber=mat('plate',0x393732,.339)
const black=paint(finishes.BAKELITE,0x292420)
const cord=paint(finishes.BAKELITE,0x3f382f,.31)
const plate=mat('grime',0xad9b64,.515)
const strip=mat('grime',0xe3d1a4,.246)

export function insert(key,type=0,id=0){
  const [x,y,w,h]=inserts[key]
  const m={...plate,t:[type,id,0],layer:finishes.INSERT}
  const uv=(s,t)=>[(x+.5+s*(w-1))/1024,(y+.5+t*(h-1))/1024]
  return {m,uv}
}

function sheet(f,key,[ox,oy,oz],w,h,type,id,angle=0){
  const {m,uv}=insert(key,type,id)
  const corners=[[0,1],[1,1],[1,0],[0,0]]
  const points=corners.map(([u,v])=>{
    const x=(u-.5)*w,y=(.5-v)*h
    return [ox+x*Math.cos(angle)-y*Math.sin(angle),oy+x*Math.sin(angle)+y*Math.cos(angle),oz]
  })
  f.face(...points,m,0,corners.map(q=>uv(...q)))
}
function section(x,y,z,w,h,r){
  return rim(w,h,r).map(([u,v])=>[x+u,y+v,z])
}
function bezel(f,name,x,y,w,h,type,id){
  const outline=(d,z,r)=>section(x,y,z,w+2*d,h+2*d,r)
  const rows=[outline(.013,0,.012),outline(.013,.011,.012),outline(.011,.015,.01),
    outline(.008,.017,.009),outline(.003,.017,.007),outline(-.001,.014,.004),outline(-.002,.006,.003)]
  loft(f,rows,(i,j)=>j===2?brass:black,{closed:true,span:.251})
  sheet(f,name,[x,y,.007],w,h,type,id)
}
function screw(f,x,y,z,theta){
  const p=[x,y,z]
  f.tube(p,add(p,Z,.0035),.00475,rimMetal,10,.0041,true)
  f.cuboid(add(p,Z,.00356),[[Math.cos(theta),Math.sin(theta),0],[-Math.sin(theta),Math.cos(theta),0],Z],
    [.0076,.0011,.00023],rubber)
}
function button(f,p,material,r,h){
  const rings=turn(f,p,Z,[[r,0],[r,h*.75],[r*.95,h*.91],[r*.79,h],[r*.56,h*1.046]],material,18)
  cap(f,add(p,Z,h*1.064),rings.at(-1),material,Z)
}

export function dial(){
  const w=new District(),o=[0,0,0]
  turn(w,o,Z,[[.054,0],[.057,.003],[.057,.013],[.056,.016],[.047,.019],[.044,.024]],black,64)
  turn(w,o,Z,[[.057,.008],[.0577,.009],[.0577,.011],[.057,.012]],rimMetal,64)
  const rings=turn(w,o,Z,[[.044,.024],[.044,.054],[.042,.059],[.037,.061],[.034,.062],[.028,.06]],black,48)
  cap(w,[0,0,.056],rings.at(-1),black,Z)
  turn(w,o,Z,[[.028,.059],[.028,.06],[.026,.0598],[.025,.059]],brass,40)
  for(let i=0;i<36;i++){
    const u=[Math.cos(TAU*i/36),Math.sin(TAU*i/36),0]
    w.tube(add([0,0,.022],u,.043),add([0,0,.056],u,.043),.0025,black,6,.0021,true)
  }
  // Narrow inlaid ivory index and the grub screw retaining the knob.
  w.box([0,.035,.062],[.004,.013,.0013],ivory)
  w.tube([0,.044,.024],[0,.044,.056],.0019,ivory,6,.0017,true)
  screw(w,0,0,.056,-.7)
  return w.finish()
}

function aerial(f){
  const p=[.074,.489,-.115]
  const pin=[.063,1.054,-.058],end=[.018,1.575,.054]
  turn(f,p,Y,[[.026,0],[.026,.018],[.021,.022],[.017,.026],[.014,.049]],black,18)
  for(let j=0;j<5;j++)f.tube(add(p,Y,.022+j*.005),add(p,Y,.025+j*.005),.019-j*.0007,brass,14)
  f.tube(add(p,Y,.044),pin,.0088,rimMetal,10,.0072,true)
  f.tube(pin,end,.0049,rimMetal,8,.0029,true)
  f.tube(add(end,Y,-.007),add(end,Y,.008),.0051,brass,10,.0059,true)
  // A bail with an insulating sleeve folds over the top when travelling.
  for(const side of [-1,1]){
    const x=side*.066
    f.box([x,.502,-.063],[.026,.014,.033],rimMetal)
    f.beam([x,.505,-.061],[x,.551,-.031],.013,.007,brass)
  }
  f.tube([-.071,.551,-.031],[.071,.551,-.031],.007,brass,10,.007,true)
  f.tube([-.054,.551,-.031],[.054,.551,-.031],.012,black,12,.012,true)
}
function controls(f,id,lit){
  bezel(f,'band',0,.345,.243,.061,1,id)
  bezel(f,'strength',-.066,.442,.108,.0621,2,id)
  bezel(f,'vents',-.073,.251,.081,.05,3,id)
  sheet(f,'badge',[.067,.41,.004],.101,.0248,0,id)
  button(f,[.067,.457,0],black,.025,.012)
  button(f,[.067,.457,.011],rimMetal,.0208,.008)
  button(f,[.067,.457,.018],lit,.0168,.014)
  turn(f,tuningAxis,Z,[[.065,-.009],[.065,.0002],[.062,.003],[.055,.003],[.053,0]],brass,44)
  for(let i=-13;i<=13;i++){
    const a=i*.17,s=Math.sin(a),c=Math.cos(a)
    f.cuboid([.045+.072*s,.212+.072*c,.002],[[c,-s,0],[s,c,0],Z],
      [.00165,i%3===0?.012:.006,.0015],i===0?amber:ivory)
  }
  for(const x of [-.1,-.052]){
    const z=.012
    button(f,[x,.167,0],rimMetal,.016,.0095)
    button(f,[x,.167,.009],black,.009,.0041)
    const start=[x,.167,z],end=[x,x<-.09?.194:.143,.042]
    f.tube(start,end,.0039,rimMetal,9,.005,true)
    f.tube(end,add(end,Z,.008),.0068,black,9,.0052,true)
  }
  sheet(f,'serial'+id,[.05,.117,.004],.106,.0225,0,id)
  const tilt=[-.064,.035,.099,-.102][id]
  sheet(f,'tape'+id,[-.003,.068,.005],.168,.0669,0,id,tilt)
  for(const x of [-.083,.08]){
    const s=Math.sign(x),a=-s*.186+tilt
    f.cuboid([x,.068+x*tilt,.0055],[[Math.cos(a),Math.sin(a),0],[-Math.sin(a),Math.cos(a),0],Z],
      [.016,.055,.0006],strip)
  }
}

export function instrument(frame,id,lit){
  const f=frame.toWorld([.523,0,.178])
  f.w.tuners[id]={p:f.p,yaw:f.yaw}
  const enamel=paint(finishes.COAT,[0x81836a,0x397e73,0x79503b,0x536872][id],.339)
  const outline=(d,z)=>section(0,.257,z,.296-2*d,.482-2*d,.023-d)
  f.detail(46,()=>{
    const body=[outline(.01,-.286),outline(.002,-.282),outline(0,-.276),outline(0,-.019),
      outline(.001,-.012),outline(.004,-.006),outline(.014,.0002)]
    loft(f,body,enamel,{closed:true,span:.463})
    cap(f,[0,.257,.0002],body.at(-1),enamel,Z)
    cap(f,[0,.257,-.286],body[0].reverse(),black,scale(Z,-1))
    aerial(f)
    for(const x of [-.104,.104]){
      for(const z of [-.038,-.254])f.tube([x,0,z],[x,.021,z],.019,black,10,.021,true)
    }
  },true)
  f.detail(13,()=>{
    const r=random(828+id)
    for(const z of [-.019,-.263]){
      trim(f,outline(-.0005,z),.0038,rimMetal,6,true,Z)
      trim(f,outline(-.0002,z-.006),.0021,rubber,5,true,Z)
    }
    for(const s of [-1,1]){
      for(const y of [.047,.127,.298,.475])screw(f,.124*s,y,.001,r(0,TAU))
      for(let j=0;j<13;j++){
        f.box([s*.148,.177+j*.015,-.154],[.0014,.008,.152],rubber)
        f.box([s*.15,.182+j*.015,-.154],[.0051,.0032,.153],enamel)
      }
    }
    controls(f,id,lit)
    // The leads reach the bench, then coil back to the battery terminals
    // behind the set. The spring is the strain relief for the audio jack.
    const wire=[[-.148,.115,-.046],[-.175,.108,-.046],[-.178,.044,-.035],
      [-.183,.014,-.054],[-.188,.007,-.102],[-.209,.009,-.127],[-.259,.036,-.116],[-.297,.061,-.092]]
    trim(f,wire,.0061,cord,7)
    f.tube(wire[0],wire[1],.011,brass,12,.009,true)
    trim(f,[[-.51,.16,-.373],[-.702,.132,-.441],[-.915,.049,-.473],
      [-1.092,.01,-.377],[-1.073,.009,-.287],[-.88,.011,-.313],[-.613,.011,-.469],[-.325,.024,-.485],
      [-.065,.043,-.401],[.037,.117,-.283]],.008,cord,8)
    const helix=[]
    for(let i=0;i<84;i++){
      const a=i*TAU/9
      helix.push([-.178+.009*Math.sin(a),.095-i*.00055,-.044+.009*Math.cos(a)])
    }
    trim(f,helix,.0013,rimMetal,4)
  })
}

