// Mail was sorted out on the tarmac for as long as the high road stayed
// clear. The district labels follow the order of the pigeonholes in the hut.
import {Frame} from './frame.js'
import {M,mat,Y,Z,PI,TAU,add,mix,random,steel} from './build.js'
import {loft,trim,cap} from './form.js'
import {fabric} from './cloth.js'
import {green,cream,label,red,rubber,frame,dirty,sheet,furniture,litter} from './objects.js'
import {scatter} from './fragments.js'
import {turf,bed,drape} from './reclamation.js'
import {supplyPile} from './stock.js'
import {lens} from './receivers.js'
import {drum} from './beacons.js'

const sides=[-1,1]
const canvas={...mat('grime',0xd2b891,.512),layer:53}
const sackRed={...mat('grime',0xaa391f,.417),layer:53}
const canvasBlue={...mat('grime',0x17606a,.523),layer:53}
const cord=mat('boards',0xaf9764,.34)
const plank=mat('wood',0xc2a477,.927)
const count=23
export function postbag(w,p,yaw,seed){
  const r=random(seed)
  const f=new Frame(w,p,yaw),s=r(.72,1.179),lean=r(-.114,.149)
  const body=[[.005,.167],[.073,.253],[.258,.259],[.425,.239],[.541,.186],
    [.65,.084],[.687,.069],[.723,.119],[.814,.177]]
  const segments=Array.from({length:count},(_,i)=>{
    const a=TAU*i/count,b=r(.881,1.12)
    return [Math.cos(a)*b,Math.sin(a)*b,r(.37,2.6)]
  })
  const rows=body.map(([h,rad],j)=>segments.map(([x,z,d],i)=>{
    const fold=1+.079*Math.sin(h*d*8+i*1.92)+.104*Math.cos(i*2.94+.465*h+d*.765)
    const top=j===8?r(-.071,.047):0
    return [lean*h+rad*x*fold,(h+top)*s,.842*rad*z*fold]
  }))
  loft(f,rows,(i,j)=>j<5&&(i===2||i===3||i===8||i===9||i===16||i===17)?seed%2?sackRed:canvasBlue:canvas,
    {closed:true,span:.4})
  cap(f,[lean*.147,.006,0],rows[0],canvas,Y)
  trim(f,rows[5],.021,cord,6,true,Y)
  trim(f,rows[6],.014,cord,5,true,Y)
  trim(f,rows[8],.008,canvas,4,true,Y)
  const tie=rows[6][6]
  f.cable(tie,add(tie,[.092,-.151,.087],1),.035,.009,cord)
  const tag=add(tie,[.036,-.12,.157],1)
  f.box(tag,[.113,.078,.018],label)
  f.sign('ticket'+seed%6,add(tag,Z,.013),.106,.064)
  f.obstacle([0,.253*s,0],[.364,.484*s,.353],M.boards)
}
function cabinet(f){
  const g=new Frame(f,[-.531,0,-1.559])
  g.box([0,.408,0],[3.491,.816,.73],M.wood,true)
  g.box([0,1.414,.192],[3.581,1.842,.386],M.boards)
  g.box([0,1.623,0],[3.633,1.628,.75],M.boards,true)
  g.box([0,1.602,.374],[3.566,1.522,.053],rubber)
  for(let j=0;j<7;j++){
    const x=-1.482+j*.494
    g.box([x-.238,1.631,.521],[.032,1.597,.383],plank)
    g.sign(j===5?'west':j===6?'outer':'district'+j,[x,2.353,.728],.439,.092)
  }
  g.box([1.72,1.627,.517],[.051,1.635,.398],plank)
  for(let j=0;j<5;j++)g.box([0,.88+.363*j,.533],[3.544,j===4?.14:.043,.371],plank)
  const r=random(753)
  g.detail(31,()=>{
    for(let j=0;j<7;j++)for(let k=0;k<4;k++){
      if(r()<.348)continue
      for(let a=0;a<2;a++){
        const x=-1.482+j*.494+r(-.043,.067)
        const y=.96+.363*k+a*.115
        const parcel=new Frame(g,[x,y,.574],r(-.279,.213))
        parcel.box([0,0,0],[.268,.111,.271],a?cream:dirty)
        parcel.box([0,0,.002],[.031,.119,.294],r()<.57?green:red)
        if((k+j)%2===0)parcel.sign('ticket'+(k+j)%6,[.072,.002,.14],.089,.041)
        if(r()<.661)break
      }
    }
  },true)
  g.box([0,.848,.648],[3.642,.087,.766],M.wood)
  g.obstacle([0,.839,.666],[3.65,.089,.729],M.wood)
  for(let j=-1;j<=1;j++)g.box([j*1.607,.414,.936],[.067,.827,.074],green,true)
  for(const s of sides)g.detail(39,()=>{
    g.prop('plastic_crate_01',[s*1.437,.902,.821],.049*s,.91)
    g.prop('cardboard_box_01',[s*.871,.894,.798],1.572,.65)
    g.prop('can_rusted',[s*.49,.897,.832],.843*s,.782)
  })
  sheet(g,'manifest',[.084,.887,.853],-.169,1.033)
  g.tube([-.234,.903,.803],[-.089,.903,.951],.01,red,6)
  g.sign('express',[0,.471,.485],1.142,.514)
}
export const sortAt=[110.412,0,39.992],sortYaw=PI+.091
export function mailPost(w){
  const f=new Frame(w,sortAt,sortYaw)
  for(const s of sides){
    const x=s*3.337
    const l=[x,2.348,-2.097],u=[x,2.411,2.094]
    const m=[0,3.463,-2.097],n=[0,3.47,2.094]
    for(const p of [l,u,m,n]){
      if(!p[0]&&s===-1)continue
      const q=[p[0],0,p[2]]
      if(p[0]||p[2]<0){
        f.tube(q,p,.066,green,9,.056,true)
        f.obstacle(add(q,Y,1.196),[.12,2.397,.12],M.iron)
        f.box([q[0],.119,q[2]],[.364,.245,.421],M.cement,true)
        f.tube(add(p,Y,-.18),add(p,Y,.121),.082,frame,10,.048,true)
      }
    }
    f.tube(l,u,.049,frame,8)
    f.tube(l,m,.056,green,8)
    f.tube(u,n,.061,green,8)
    fabric(f,l,m,u,n,0x254b48,.112,.029,6)
    fabric(f,l,u,[x,.269,-2.049],[x,.091,1.366],0x30514a,.056,.032,7,
      s===1?{panels:11,stripe:0x30514a,tear:.689}:null)
    const peg=[x*1.281,.13,2.816]
    f.cable(u,peg,.043,.018,cord)
    f.tube([peg[0],0,peg[2]],add(peg,Y,.143),.028,steel,7)
    f.tube([0,3.167,1.71],[s*2.739,2.354,1.582],.027,rubber,6)
    for(let i=1;i<=4;i++){
      const p=mix([0,3.167,1.71],[s*2.739,2.354,1.582],i/4.33)
      f.tube(p,add(p,Y,-.103),.038,green,7)
      f.tube(add(p,Y,-.104),add(p,Y,-.207),.046,lens(),9,.068,true)
    }
    f.light([s*1.839,2.331,1.554],[.462,.221,.064],4.817)
  }
  f.tube([0,3.477,-2.227],[0,3.477,2.263],.073,green,8)
  f.cable([0,3.24,-1.966],[0,3.181,2.087],.434,.023,rubber)
  f.tube([0,2.832,-.328],[0,2.426,-.328],.027,rubber,7)
  f.tube([0,2.456,-.328],[0,2.602,-.328],.264,green,12,.046,true)
  f.tube([0,2.443,-.328],[0,2.46,-.328],.221,lens(),12,.223,true)
  f.light([0,2.303,-.33],[1.02,.641,.277],4.77)
  f.box([0,2.872,2.118],[2.442,.681,.084],plank)
  f.sign('airMail',[0,2.872,2.163],2.391,.647)
  for(const s of sides){
    f.tube([s*.627,3.177,2.112],[s*.627,3.31,2.083],.016,steel,6)
    f.tube([s*.628,3.097,2.09],[s*.628,3.097,2.181],.032,steel,7,.031,true)
  }
  cabinet(f)
  for(let k=0;k<5;k++){
    postbag(f,[1.766+.473*(k%3),0,-.674+.526*Math.floor(k/3)],.152*k-.244,22+k)
  }
  supplyPile(f,[-2.693,0,-.411],1.401,3)
  furniture(f,'hand_truck',[-2.372,0,1.273],.716,.978)
  furniture(f,'SchoolChair_01',[.437,0,.573],-2.396,1.126)
  f.prop('rubber_boots',[.814,0,.776],-1.232,.981)
  f.prop('can_rusted',[1.086,0,1.181],.132,.844)
  drum(f,[4.787,0,3.382],1.076,2.146)
  furniture(f,'industrial_storage_cart',[5.758,0,1.586],-1.899,1.036)
  f.prop('cardboard_box_01',[5.639,.276,1.526],.433,.971)
  postbag(f,[2.681,0,2.809],-.141,51)
  const r=random(1786)
  for(let j=0;j<5;j++){
    f.prop('cardboard_box_01',[-.764-j*.523,.011,1.917+.541*(j%3)],r(-.66,.27),r(.67,1.038))
  }
  if(w.baking)return
  scatter(w,f.at([.173,0,2.611]),[6.461,2.146],246,.147,r,[4,6,8,9,11])
  litter(w,f.at([1.611,0,2.671]),[2.621,2.477],r,14)
  for(let j=0;j<22;j++){
    const p=f.at([r(-2.678,2.812),.021,r(-.31,4.464)])
    w.sign('letter'+j%3,p,.236,.142,r(0,TAU),'paper',-PI*.5)
  }
  for(const s of sides){
    bed(w,f.at([s*4.131,0,-.997]),[.827,1.419],r,1.303)
    turf(w,f.at([s*3.561,0,.148]),.614,23,r,true)
  }
  drape(w,f.at([-2.983,2.481,2.15]),sortYaw,.683,1.406,r)
}
