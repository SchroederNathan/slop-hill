// Stressed aluminium wing. Use the same airfoil on the standing panels,
// exposed ribs and the length of wing folded against the flooded street.
import {PI,TAU,X,Y,Z,add,sub,unit,mix,clamp,random,mat} from './build.js'
import {loft,trim,cap} from './form.js'
import {stencil} from './lettering.js'
import {ochre,cream,oxide,alu,sections} from './flight.js'
import {rubber,frame} from './objects.js'

const steel=mat('plate',0x563e28,.897)
const insulator=mat('cement',0x262126,.726)
const tip=9.727
const split=5.029,angle=1.147
const cuts=[0,.328,.696,1.052,1.427,1.927,2.443,2.984,3.503,4.211,4.661,4.843,
  5.406,5.714,6.315,6.97,7.527,8.011,8.414,8.668,8.931,9.266,9.479,9.603,9.681,tip]

function skin(s,u,side){
  const t=Math.abs(s)
  const end=clamp((t-9.135)/.608)
  const ratio=Math.sqrt(1-end*end)
  const length=(3.433-t*.089)*ratio
  const lead=.25+length*.5-.031*t
  const h=5*.132*length*(.2969*Math.sqrt(u)-.126*u-.3516*u*u+.2843*u**3-.1015*u**4)
  const y=4.051+t*.0327+.083*4*u*(1.-u)+.067*(.5-u)+h*side
  return [s,y,lead-u*length]
}
function bend([x,y,z]){
  const theta=-angle
  const u=x-split,h=y-4.184
  return [split+.098+u*Math.cos(theta)-h*Math.sin(theta),
    4.075+u*Math.sin(theta)+h*Math.cos(theta),z-.156*(x-split)]
}
const bendIf=(side,t,p)=>side>0&&t>split?bend(p):p
function foil(side,t,damaged=true){
  return sections(27,j=>{
    const theta=TAU*j*27/28
    return bendIf(damaged?side:0,t,skin(side*t,.5-.5*Math.cos(theta),theta>PI?-1:1))
  })
}
function exposed(f,side,t,broken){
  const rib=foil(side,t)
  const dir=broken?[Math.cos(angle),-Math.sin(angle),0]:X
  const spine=bendIf(side,t,skin(t,.411,0))
  const inner=rib.map(a=>mix(a,spine,.187))
  const underside=inner.map(a=>add(a,dir,broken?.071:-.071))
  loft(f,[rib,inner,underside],frame,{closed:true})
  trim(f,rib,.016,alu,6,true,dir)
  for(let k=3;k<13;k++){
    f.beam(inner[k],inner[28-k],.041,.046,steel,dir)
    f.beam(inner[k],inner[27-k],.026,.026,alu,dir)
  }
  for(let u of [.19,.381,.669,.757]){
    const p=bendIf(side,t,skin(t,u,0)),q=add(p,dir,broken?-.165:.327)
    f.beam(p,q,.037,.21,steel,Z)
    for(let s of [-1,1])f.beam(add(p,Y,s*.085),add(q,Y,s*.085),.098,.023,alu,Z)
  }
}

function segment(f,side,stations,damaged=false){
  const span=stations.map(s=>foil(side,s,damaged))
  const rng=random(582104)
  if(damaged){
    const breakAt=stations[0]>split?0:span.length-1
    const dir=breakAt===0?[-Math.cos(angle),Math.sin(angle),0]:X
    const edge=span[breakAt]
    for(let j=0;j<edge.length;j++){
      const p=edge[j]
      const q=add(p,dir,rng(-.06,.187))
      edge[j]=add(q,j<14?Y:Z,rng(-.073,.082))
      if(j%2){
        const a=edge[j-1],b=edge[j]
        const t=add(mix(a,b,rng(.11,.87)),dir,rng(.063,.427))
        f.face(a,b,add(t,Y,rng(-.136,.129)),null,rng()<.5?alu:ochre)
      }
    }
  }
  loft(f,span,(_,j)=>{
    const u=stations[j]
    return u>=8.931?oxide:u>=8.668?cream:u>=8.414?oxide:ochre
  },{closed:true,span:1.847})
  for(let j=1;j<span.length-1;j++){
    if(stations[j]<1.162)continue
    trim(f,span[j],.0074,steel,4,true)
  }
  if(stations.at(-1)===tip){
    const p=bendIf(damaged?side:0,tip,skin(side*tip,.5,0))
    const axis=unit(sub(p,span.at(-2)[7]))
    cap(f,p,span.at(-1),oxide,axis)
  }
  // Anti-icing boot along the leading edge and a recessed flap seam aft.
  for(let i=0;i<span.length-1;i++){
    if(stations[i]<1.052||stations[i]>9.266)continue
    const a=span[i],b=span[i+1]
    const pad=(p,j)=>add(p,[0,.0041*j,.008],1)
    for(let j=-2;j<2;j++){
      const k=(j+28)%28,l=(j+29)%28
      f.face(pad(a[k],j),pad(a[l],j+1),pad(b[l],j+1),pad(b[k],j),insulator)
    }
    for(let j of [9,19])f.tube(a[j],b[j],.013,rubber,5)
    const q=add(a[19],Y,-.049)
    f.box(q,[.059,.137,.168],frame)
    f.beam(q,add(a[16],Y,-.041),.025,.037,alu,X)
  }
  f.detail(44,()=>{
    for(let j=1;j<span.length-1;j++){
      const a=span[j]
      if(stations[j]<1.067||stations[j]>9.433)continue
      for(let k=0;k<a.length;k++){
        if(k===14)continue
        const p=add(a[k],X,.019)
        f.box(p,[.018,.018,.018],alu)
        if(k===4||k===8||k===19)f.box(add(p,X,.036),[.019,.02,.019],frame)
      }
    }
  })
}

function tornSkin(f){
  exposed(f,1,4.893,false)
  exposed(f,1,5.353,true)
  for(let j=0;j<6;j++){
    const a=skin(4.691,.258+j*.104,-1)
    const b=bend(skin(5.603,.258+j*.104,-1))
    f.cable(a,b,j===1?1.972:.23+.397*(j%3),.013,j%2?rubber:steel,11)
  }
}

export function wings(f){
  segment(f,-1,cuts)
  if(f.flying){
    segment(f,1,cuts)
    stencil(f,'floatID',20,9,(u,v)=>add(skin(8.033-5.798*u,.213+.531*v,-1),Y,-.019))
  }else{
    segment(f,1,cuts.filter(s=>s<split),true)
    segment(f,1,cuts.filter(s=>s>split),true)
    tornSkin(f)
  }
  stencil(f,'floatID',20,9,(u,v)=>add(skin(-7.976+4.742*u,.188+.39*v,1),Y,.017))
  stencil(f,'flyingPost',20,9,(u,v)=>add(skin(-4.487-3.27*u,.218+.385*v,-1),Y,-.018))
  for(const a of [-1,1]){
    for(const z of [1.219,-.587]){
      const p=[a*1.082,1.751,.744+z*.203]
      const q=[a*4.526,4.031,z]
      f.beam(p,q,.081,.126,ochre,Z)
      f.beam(p,mix(p,q,.11),.104,.145,alu,Z)
      f.cable([a*1.218,.711,1.741],q,.032,.011,steel)
      f.beam(mix(p,q,.537),[a*2.94,4.011,z],.044,.071,alu,Z)
      f.obstacle([a*2.765,2.881,.388+z*.57],[4.014,.097,.23],frame,0,0,a*.583)
    }
    if(a<0)f.obstacle([-5.014,4.245,.156],[9.184,.27,2.914],ochre)
    else f.obstacle([2.849,4.187,.116],[4.176,.279,3.057],ochre)
  }
  f.obstacle(bend([7.417,4.346,0]),[4.242,.297,2.574],ochre,0,0,-angle)
  f.tube([0,4.249,.326],[0,4.737,.326],.023,alu,8)
}
