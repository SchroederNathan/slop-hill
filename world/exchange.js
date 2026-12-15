// The roof of the municipal call box has survived. Its folding door is
// gone. The stone shelf keeps the coin mechanism clear of standing water.
import {District,mat,M,Y,Z,PI,TAU,add,mix,rot,plus,finishes,random,glass} from './build.js'
import {Frame} from './frame.js'
import {turn,cap,rim,loft,trim} from './form.js'
import {brass} from './postal.js'
import {sections,paint,alu} from './flight.js'
import {rubber,frame,green} from './objects.js'
import {turf} from './reclamation.js'

export const square=[12.423,0,89.677],azimuth=-1.94
export const kiosk=p=>plus(square,rot(p,azimuth))
export const caller=kiosk([-.054,0,1.703])
export const telephone=kiosk([-.231,1.566,.342])
const sides=[-1,1]
const vermilion=paint(0xa72d17),deep=paint(0x611d17),patina=mat('grime',0x57706b,.881)
const wood=mat('boards',0x805737,1.527)
const ebony=paint(0x21201c)
const bakelite=mat('grime',0x20211e,.394)
const ringing={...M.grime,layer:finishes.CALL}

function receiver(f){
  // A single curved handle between two bell-shaped earpieces. The cord
  // continues into the base with tighter coils where its weight is supported.
  const path=sections(17,t=>[-.346-.026*Math.sin(PI*t),-.179+.358*t,.227+.029*Math.sin(t*PI)])
  trim(f,path,i=>.039+.026*(2*i/17-1)**4,ebony,11)
  for(const s of sides){
    const p=[-.345,s*.173,.223]
    const axis=[-.777,s*.245,.58]
    const cups=turn(f,p,axis,[[.042,-.047],[.069,-.018],[.081,.038],[.089,.054],[.094,.072],[.083,.079]],ebony,22)
    cap(f,add(p,axis,.08),cups.at(-1),bakelite,axis)
    trim(f,cups[4],.0054,brass,6,true,axis)
    for(let i=0;i<9;i++){
      const a=TAU*i/9,x=.037*Math.cos(a),y=.037*Math.sin(a)
      const tip=add(add(p,[.598,0,.801],x),[-.196*s,-.969,.146*s],y)
      f.tube(add(tip,axis,.079),add(tip,axis,.081),.007,rubber,6,.006,true)
    }
    f.box([-.249,s*.123,.162],[.17,.041,.081],brass)
    f.box([-.291,s*.123,.212],[.019,.042,.059],brass)
  }
  const start=[-.345,-.204,.228],end=[-.172,-.373,.108]
  const wire=t=>{
    const p=mix(start,end,t)
    p[0]-=.062*Math.sin(t*TAU)
    p[1]-=.512*Math.sin(t*PI)
    p[2]+=.098*Math.sin(t*PI)
    return p
  }
  trim(f,sections(41,wire),.011,rubber,6)
  f.detail(13,()=>{
    const coil=sections(237,t=>add(wire(t),[Math.cos(t*TAU*36),0,Math.sin(t*TAU*36)],.014))
    trim(f,coil,.006,bakelite,5)
  })
}
function station(f){
  f.box([0,0,-.035],[.909,1.422,.106],wood)
  f.box([0,0,.092],[.516,.816,.199],ebony)
  const housing=[[.534,.847,.102],[.521,.833,.18],[.496,.796,.224],[.431,.741,.236]]
    .map(([w,h,z])=>rim(w,h,.052,5).map(([x,y])=>[x,y,z]))
  loft(f,housing,green,{closed:true})
  cap(f,[0,0,.236],housing.at(-1),green,Z)
  trim(f,housing[0],.011,brass,6,true,Z)
  // Twin gongs and the two coin slots.
  for(const s of sides){
    const p=[.119*s,.284,.24]
    const gong=turn(f,p,Z,[[.082,0],[.083,.027],[.077,.039],[.056,.059],[.011,.073]],brass,20)
    cap(f,add(p,Z,.073),gong.at(-1),frame,Z)
    f.tube(add(p,Z,.069),add(p,Z,.085),.014,frame,7,.011,true)
    f.box([s*.089,.428,.143],[.109,.069,.099],brass)
    f.box([s*.089,.464,.143],[.071,.004,.013],rubber)
  }
  f.tube([0,.184,.262],[0,.184,.298],.018,alu,9,.017,true)
  f.box([0,.147,.253],[.17,.047,.018],ringing)
  const dial=[0,-.067,.234]
  const ring=turn(f,dial,Z,[[.191,0],[.197,.009],[.188,.028],[.169,.035],[.165,.045]],ebony,36)
  cap(f,add(dial,Z,.045),ring.at(-1),ebony,Z)
  trim(f,ring[1],.008,brass,6,true,Z)
  trim(f,ring[4],.006,alu,6,true,Z)
  f.sign('switchboard',add(dial,Z,.047),.326,.326)
  f.detail(20,()=>{
    turn(f,dial,Z,[[.068,.046],[.071,.055],[.079,.053],[.081,.046]],alu,24)
  })
  f.beam([.099,-.149,.311],[.157,-.197,.311],.013,.021,brass,Z)
  f.tube([.157,-.197,.21],[.157,-.197,.31],.016,brass,9,.017,true)
  f.box([0,-.307,.257],[.203,.086,.037],brass)
  f.box([0,-.301,.278],[.167,.041,.009],bakelite)
  f.box([0,-.331,.292],[.181,.017,.046],alu)
  receiver(f)
  f.signal(35,[-.231,0,.258])
}

// The brass finger stop is fixed to the case. Ten punched holes turn
// above a stationary number plate. Worn edges roll down into each hole.
export function fingerWheel(){
  const w=new District()
  const point=(a,r,h)=>[r*Math.cos(a),r*Math.sin(a),h]
  const cast=mat('rust',0xa88d57,.392)
  const plate=paint(0x55412d)
  for(let slot=0;slot<12;slot++){
    const a=.39+PI*slot/6
    const origin=point(a,.1175,0)
    const outer=[],inner=[],bead=[]
    for(let q=0;q<32;q++){
      const t=(q-4)*TAU/32,u=Math.cos(t),v=Math.sin(t)
      const extent=.5/Math.max(Math.abs(u),Math.abs(v))
      const phi=a+v*extent*PI/6
      outer.push(point(phi,.1175+.074*u*extent,.009))
      inner.push(plus(origin,point(a+t,.0267,.009)))
      bead.push(plus(origin,point(a+t,.0252,.006)))
    }
    for(let i=0;i<32;i++){
      const j=(i+1)%32
      if(slot<10){
        w.face(outer[i],outer[j],inner[j],inner[i],plate)
        w.face(inner[i],inner[j],bead[j],bead[i],cast)
        w.face(bead[i],bead[j],add(bead[j],Z,-.006),add(bead[i],Z,-.006),cast)
      }else w.face(outer[i],outer[j],add(origin,Z,.009),null,plate)
    }
    if(slot<10)trim(w,inner,.00174,brass,6,true,Z)
  }
  for(const r of [.081,.154])turn(w,[0,0,0],Z,[[r,.001],[r,.009],[r-.0014,.011]],brass,96)
  return w.finish()
}
export function hammer(){
  const w=new District()
  w.tube([0,0,0],[0,.084,.001],.008,alu,9)
  w.tube([0,.074,0],[0,.115,.001],.023,alu,14,.017,true)
  return w.finish()
}
function crown(f){
  // Four seams meet at the centre of a pressed, convex copper crown.
  const roof=(x,z)=>[x,2.851+.256*(1-(x/.784)**2)*(1-(z/.784)**2),z]
  const rows=sections(14,t=>sections(14,u=>roof((t-.5)*1.568,(u-.5)*1.568)))
  loft(f,rows,patina)
  for(const s of sides){
    trim(f,sections(23,t=>roof((t-.5)*1.568,(t-.5)*1.568*s)),.023,patina,6)
    trim(f,sections(23,t=>roof(s===1?(t-.5)*1.563:0,s===1?0:(t-.5)*1.563)),.017,patina,6)
  }
  turn(f,[0,3.098,0],Y,[[.146,0],[.136,.018],[.116,.04],[.069,.086],[.043,.152],[.007,.188]],brass,16)
  f.box([0,2.799,0],[1.559,.106,1.559],deep)
  f.box([0,2.737,0],[1.48,.054,1.48],vermilion)
  f.box([0,2.531,0],[1.405,.373,1.405],vermilion)
  f.box([0,2.327,0],[1.469,.089,1.469],deep)
  for(let j=0;j<4;j++){
    const side=new Frame(f,[0,2.534,0],j*PI/2)
    side.box([0,0,.702],[1.213,.338,.033],brass)
    side.sign('exchange',[0,0,.721],1.173,.305)
    for(const s of sides)side.box([s*.643,0,.706],[.037,.342,.047],deep)
  }
  f.box([0,2.263,.293],[.628,.071,.384],ebony)
  f.box([0,2.226,.293],[.573,.031,.343],ringing)
  f.light([.063,2.096,.39],[.816,.504,.221],3.731,35)
}

export function exchange(w){
  const f=new Frame(w,square,azimuth)
  const stone=mat('cement',0x877b68,1.683)
  f.box([0,.049,0],[1.59,.174,1.61],stone,true)
  f.box([0,.176,0],[1.456,.114,1.447],deep,true)
  f.box([0,.257,0],[1.374,.057,1.395],vermilion)
  f.obstacle([0,1.428,-.123],[1.368,2.486,1.041],deep)
  f.obstacle([0,.735,.332],[1.321,.929,.78],deep)
  for(const s of sides)f.obstacle([.644*s,1.749,.519],[.087,1.159,.396],vermilion)
  f.box([0,.568,0],[1.318,.661,1.343],vermilion)
  f.box([0,.511,.666],[1.241,.384,.027],deep)
  f.box([0,.518,.681],[1.184,.321,.026],vermilion)
  f.box([0,.911,.279],[1.343,.094,.929],wood)
  f.box([0,.924,.742],[1.323,.057,.023],alu)
  // Write-up shelf with old directory and a stub of pencil.
  f.box([.238,.999,.479],[.439,.076,.298],green,false,-.163)
  f.sign('district1',[.238,1.039,.452],.326,.151,-.163,'paper',-PI/2)
  f.tube([-.289,.969,.547],[-.062,.969,.687],.009,brass,6)
  const pane={...glass,lookout:f.lookout([0,1.582,.038])}
  for(let i=1;i<4;i++){
    const wall=new Frame(f,[0,0,0],i*PI/2)
    for(let j=-1;j<=1;j++)for(let k=0;k<6;k++){
      const x=j*.377,y=.512+k*.317
      if(j<1)wall.box([x+.1885,y,.654],[.04,.318,.052],deep)
      wall.box([x,y+.155,.654],[.378,.043,.065],vermilion)
      if(k<2||i===2&&k===3&&j===1||i===3&&j===0&&k===5)continue
      wall.rect([x-.183,y-.156,.647],[.366,0,0],[0,.312,0],pane)
    }
    wall.box([0,2.211,.646],[1.276,.155,.083],vermilion)
  }
  for(const a of sides)for(const b of sides){
    const x=a*.631,z=b*.643
    f.box([x,1.294,z],[.122,2.224,.119],vermilion)
    f.box([x+a*.031,1.282,z+b*.043],[.082,2.257,.061],deep)
    f.box([x,.273,z],[.158,.144,.143],deep)
    for(const y of [.369,2.134,2.212])f.box([x,y,z],[.152,.041,.144],vermilion)
  }
  crown(f)
  station(new Frame(f,[0,1.566,.084]))
  f.cable([0,2.016,.113],[-.362,2.187,-.58],.186,.017,bakelite,9)
  f.cable([0,2.053,-.041],[.611,2.288,-.423],.227,.011,brass,9)
  // Wires enter the crossarm overhead, then disappear into the exchange.
  w.cable(f.at([.491,2.833,-.544]),[7.93,6.614,92.18],.477,.021,bakelite)
  const rng=random(7196)
  for(const s of sides)turf(w,f.at([s*.971,0,.343]),.372,6,rng)
}
