// The four tower faces stopped at 4:05. The bell is still on its gudgeons.
import {M,X,Y,Z,PI,TAU,mat,tar,steel,add,rot,scale,plus,mix,random,District} from './build.js'
import {Frame,steps} from './frame.js'
import {timber,limestone,ashlar,wet,soot,lead,zinc,stone,lancet,piers} from './lancet.js'
import {drape} from './reclamation.js'
import {wallLamp,furniture} from './objects.js'
import {lens} from './receivers.js'

const copper=mat('plate',0x47635c,1.148)
const bellMetal=mat('rust',0xb09152,1.827)
const gilt=mat('grime',0xdcb578,.612)
const dark=mat('iron',0x4d453b,.532)
const enamel=mat('grime',0xe1bb79,.613)
const plank=mat('boards',0x967558,1.587)
const corner=mat('panel',0xb9b5a1,2.031)
const slate=mat('roofing',0x5e7372,2.663)
const rope=mat('wood',0xd5b782,.222)

export const towerAt=[-15.53,0,-11.834]
const half=3.983,spacing=2.657,width=1.751,span=spacing*2-width
const flight=2.186,rises=14,base=.177,thickness=.569
export const landing=rises*flight+base
export const pull=[1.062,landing+1.265,.665]
export const atCorner=i=>rot([-spacing,base+flight*i,-spacing],i*PI/2)
// Leave the gap over the final flight, and rail the perimeter of this well.
function flightDeck(q,i){
  const f=new Frame(q,atCorner(i),PI+i*PI/2)
  const z=-width*.5
  steps(f,0,0,z,width,flight,11,span/11,plank,[-1])
  for(let side of [-1,1]){
    const x=side*(width*.5-.068)
    f.beam([x,-.114,z],[x,flight-.107,z-span],.218,.138,timber,X)
    f.tube([x,1.023,z],[x,flight+1.016,z-span],.051,brass,7)
    for(let j=0;j<=10;j+=2){
      const y=(j+.717)*flight/11,d=z-(j+.44)*span/11
      f.tube([x,y,d],[x,y+.996,d],.024,timber,7)
    }
  }
  for(let j=0;j<11;j++){
    const y=(j+1)*flight/11
    f.box([0,y+.003,z-j*span/11-.033],[width,.017,.054],j===0||j===10?enamel:timber)
  }
  if(i===rises-1)return
  const deck=new Frame(q,atCorner(i+1),i*PI/2)
  deck.box([0,-.103,0],[width,.206,width],plank,true,0,4.13)
  deck.box([0,-.284,0],[width+.201,.158,.262],timber)
  deck.box([0,-.292,0],[.214,.174,width+.143],timber)
  deck.tube([width*.5,0,-width*.5],[width*.5,1.116,-width*.5],.091,timber,8,.071,true)
  if(i%2===0){
    const light=new Frame(deck,[-.924,0,.266],PI/2)
    wallLamp(light,[.265,1.907,.012],[.39,.253,.127])
  }
}
const brass=mat('rust',0xd19f61,.809)
function staircase(f){
  f.box([0,.038,0],[7.826,.278,7.826],M.cobbles,true,0,3.182)
  for(let side of [-1,1])for(let a of [-1,1]){
    const x=side*span*.5,z=a*span*.5
    f.box([x,landing*.5,z],[.184,landing,.174],timber,true)
    for(let j=0;j<4;j++){
      f.box([x,3.76+j*5.339,z],[.238,.217,.237],steel)
    }
  }
  for(let i=0;i<rises;i++)flightDeck(f,i)
  // The last flight climbs from (-x,+z) to (+x,+z).
  const end=3.76
  f.box([0,landing-.127,(span*.5-end)*.5],[2*end,.254,span*.5+end],M.boards,true,0,3.387)
  // The opening begins over the penultimate landing. Clipping it to the
  // top flight itself would catch the crown of the head on the first riser.
  f.box([(end+span*.5)*.5,landing-.123,(end+span*.5)*.5],[end-span*.5,.246,end-span*.5],M.boards,true,0,3.351)
  const q=new Frame(f,[0,landing,span*.5])
  const edge=end+span*.5,centre=(span*.5-end)*.5
  for(let y of [.496,1.053]){
    q.box([centre,y,-.012],[edge+.156,.108,.112],plank)
  }
  q.obstacle([centre,.514,0],[edge+.131,1.028,.123],timber)
  for(let j=0;j<=11;j++)q.box([centre+(j/11-.5)*edge,.526,0],[.066,1.052,.073],timber)
  furniture(f,'wooden_crate_02',[-2.747,landing,-3.042],1.27,1.09)
  f.prop('metal_toolbox',[-2.747,landing+.537,-2.941],1.762,1.128)
  f.prop('vintage_oil_lamp',[-2.041,landing,-2.991],-.129,1.1)
}
function dial(f){
  const r=2.278,n=60
  const q=new Frame(f,[0,15.677,.328])
  const p=(i,r,z)=>[r*Math.sin(i*TAU/n),r*Math.cos(i*TAU/n),z]
  q.tube([0,0,-.017],[0,0,.167],2.664,copper,48,2.664,true)
  q.sign('parishclock',[0,0,.178],4.664,4.664)
  for(let i=0;i<n;i++){
    const k=i+1
    const square=j=>{
      const [x,y]=p(j,1,0),d=2.476/Math.max(Math.abs(x),Math.abs(y))
      return [x*d,y*d,.231]
    }
    q.face(p(i,r,.229),p(k,r,.229),square(k),square(i),copper)
    for(let [a,b,h,m] of [[2.277,2.464,.287,lead],[2.459,2.71,.252,copper],[2.706,2.879,.169,limestone]]){
      q.face(p(i,a,h),p(k,a,h),p(k,b,h),p(i,b,h),m)
      q.face(p(i,a,h),p(k,a,h),p(k,a,.11),p(i,a,.11),m)
    }
    if(i%5===0){
      q.tube(p(i,2.613,.242),p(i,2.613,.315),.068,brass,8,.057,true)
      q.beam(p(i,2.434,.368),p(i,2.828,.354),.044,.069,lead)
    }
  }
  // Power to the tower and the West Shore clock failed at 04.17.
  for(let [a,l] of [[TAU*(4+17/60)/12,1.182],[TAU*17/60,1.671]]){
    const u=t=>[t*Math.sin(a),t*Math.cos(a),.243]
    q.beam(u(-.232),u(l),.134,.045,soot)
    q.beam(u(.023),u(l*.93),.022,.09,brass)
  }
  q.tube([0,0,.22],[0,0,.43],.176,copper,16,.156,true)
  q.tube([0,0,.42],[0,0,.449],.079,brass,12,.071,true)
}
function side(f,k){
  // +Z faces outward. Solid jambs and the stone beneath each lancet stop
  // the player, while the tops stay open to the wind.
  const a=new Frame(f,rot([0,0,half],PI+k*PI/2),PI+k*PI/2)
  const w=half+thickness*.5
  const pi=r=>{
    for(let s of [-1,1]){
      const span=w-r
      a.box([s*(w-span*.5),5.479,0],[span,10.958,thickness],k%2?wet:stone,true,0,1.93)
      a.box([s*(w-span*.5),1.185,.013],[span,2.337,.691],wet)
      a.box([s*(w-span*.5),2.327,.02],[span,.251,.879],ashlar)
    }
  }
  if(k===0){
    pi(1.11)
    lancet(a,1.11,2.886,10.958,thickness)
    for(let s of [-1,1])wallLamp(new Frame(a,[s*1.956,0,.362]),[0,2.988,0],[.19,.124,.069])
    a.box([0,.082,.76],[2.631,.172,1.246],limestone,true)
  }else{
    pi(.613)
    lancet(a,.613,8.803,10.958,thickness,3.09)
    a.box([0,6.438,0],[.098,6.736,.144],limestone)
    for(let y of [4.17,5.464,6.728,8.064])a.box([0,y,0],[1.279,.064,.097],lead)
  }
  a.box([0,16.499,0],[2*w,11.082,thickness],stone,true,0,2.911)
  const upper=new Frame(a,[0,22.04,0])
  const height=landing-22.04
  const r0=.963
  lancet(upper,r0,6.139,height,thickness,1.12)
  for(let s of [-1,1]){
    upper.box([s*(r0+w)*.5,height*.5,0],[w-r0,height,thickness],stone,true,0,1.966)
    upper.box([s*2.071,height*.5,.342],[.312,height,.329],wet)
    upper.box([s*.51,3.453,0],[.073,4.747,.089],lead)
  }
  for(let j=0;j<8;j++)upper.box([0,1.511+j*.673,0],[1.93,.064,.089],lead)
  upper.box([0,8.143,.009],[w*2+.318,.244,1.013],limestone)
  upper.box([0,8.591,.011],[w*2+.652,.245,1.296],zinc)
  for(let [y,h,d,m] of [[10.81,.42,.87,ashlar],[11.27,.571,1.11,wet],[11.66,.175,1.213,zinc],[12.063,.181,.847,limestone],
    [19.432,.334,.997,ashlar],[20.214,.224,.832,lead],[21.017,.451,1.098,ashlar],[21.638,.451,1.413,zinc]]){
    a.box([0,y,.025],[2*w+.439,h,d],m)
  }
  dial(a)
  const b=new Frame(a,[0,landing,0])
  const r=2.058,h=7.622
  lancet(b,r,3.524,h,.572,1.044)
  for(let s of [-1,1]){
    b.box([s*(w+r)*.5,h*.5,0],[w-r,h,.572],wet,true,0,1.726)
    b.box([s*(r+.562),3.114,.34],[.246,6.228,.246],ashlar)
    b.box([s*(r+.562),2.614,-.331],[.238,5.228,.196],limestone)
  }
  for(let j=0;j<5;j++)b.box([0,5.027+j*.419,0],[3.196-j*.556,.198,.463],copper)
  b.box([0,.823,0],[4.486,.263,.881],zinc)
  b.box([0,h-.183,0],[8.971,.716,1.216],limestone)
  b.box([0,h+.173,0],[9.377,.131,1.442],copper)
  for(let j=-7;j<=7;j++)b.box([j*.521,h-.564,.259],[.274,.584,.533],ashlar)
  const rng=random(k*543+80818)
  drape(a,[(k%2?1:-1)*1.837,11.789,.668],0,3.871,6.755,rng)
  drape(a,[(k%2?-1:1)*2.571,21.859,.747],0,2.125,4.144,rng)
  for(let s of [-1,1])if(k%2)piers(a,s*3.948,landing+7.695,.128,1.046,1.056,corner)
}


function cap(f){
  const eave=landing+7.767
  const n=8
  const profile=[[0,6.17],[1.527,4.276],[1.683,4.661],[1.921,4.657],[2.124,4.041],[4.393,3.948],[4.628,4.639],[5.061,4.519],[5.743,3.41],[11.363,.245]]
  const prev=(k,j)=>rot([0,eave+profile[k][0],profile[k][1]],(j+.5)*TAU/n)
  f.box([0,eave-.086,0],[9.241,.187,9.245],timber)
  for(let j=0;j<n;j++){
    for(let i=1;i<profile.length;i++){
      const a=prev(i-1,j),b=prev(i-1,j+1),c=prev(i,j+1),d=prev(i,j)
      f.face(a,b,c,d,i===9||i===1?slate:i===5?lead:copper)
      f.beam(a,d,.116,.131,copper)
      if(i===9||i===1)for(let k=1;k<4;k++){
        const p=mix(a,b,k*.25),q=mix(d,c,k*.25)
        f.beam(p,q,.058,.072,lead)
      }
    }
    const f1=new Frame(f,rot([0,eave+3.221,3.697],j*TAU/n),j*TAU/n)
    f1.box([0,0,0],[2.488,1.946,.391],soot)
    for(let k=-3;k<=3;k++)f1.box([0,.238*k,.152],[2.537,.119,.486],zinc)
    for(let x of [-1.417,0,1.417])f1.box([x,.05,.12],[.169,2.411,.417],copper)
  }
  const vane=new Frame(f,[0,eave+11.017,0])
  vane.tube([0,0,0],[0,2.575,0],.116,copper,8,.068,true)
  vane.tube([0,.269,0],[0,.742,0],.291,gilt,10,.228,true)
  vane.beam([-.956,1.672,-.431],[1.037,1.672,.492],.082,.041,lead)
  vane.face([-.876,1.3,-.371],[-.269,1.638,-.104],[-.876,2.106,-.371],null,bellMetal)
  vane.tube([0,2.388,0],[0,2.691,0],.103,brass,8,.01,true)
  for(let x of [-1,1])for(let z of [-1,1]){
    const t=new Frame(f,[x*4.053,eave-.34,z*4.053])
    t.box([0,.284,0],[1.29,.759,1.316],ashlar)
    t.box([0,.766,0],[1.402,.237,1.399],limestone)
    t.tube([0,.871,0],[0,3.591,0],.728,zinc,8,.041,true)
    t.tube([0,3.274,0],[0,3.612,0],.105,brass,8,.063,true)
  }
}
function frame(f){
  const u=new Frame(f,[0,landing,0])
  for(let s of [-1,1]){
    u.box([s*1.857,5.213,-.674],[.435,4.24,.474],timber)
    u.box([0,5.776,s*1.29-.674],[7.992,.432,.388],timber)
    u.box([s*1.858,5.731,0],[.414,.467,7.83],timber)
    u.beam([s*1.857,3.41,-.676],[s*1.851,5.654,1.523],.281,.278,timber,X)
    u.beam([s*1.857,3.418,-.681],[s*1.863,5.641,-3.116],.248,.269,timber,X)
    u.box([s*1.854,4.467,-.673],[.531,.694,.826],dark)
    u.tube([s*1.336,4.422,-.673],[s*2.219,4.422,-.673],.181,brass,13,.183,true)
  }
  u.box([0,4.953,-.673],[4.316,.218,.591],timber)
  u.tube([0,6.457,0],[0,7.843,0],.095,zinc,8)
  u.tube([1.064,5.128,-.634],[1.063,5.067,.656],.052,lead,8)
  f.tube([pull[0],landing+1.391,pull[2]],[1.065,landing+5.086,.662],.023,rope,8)
  f.tube(add(pull,Y,-.437),add(pull,Y,.381),.049,enamel,9,.048,true)
  for(let i=0;i<18;i++){
    const h=-.437+i*.042
    f.tube(add(pull,Y,h),add(pull,Y,h+.026),.057,i%5===2?brass:rope,8)
  }
  for(let j=0;j<12;j++){
    const p=i=>add(pull,[.153*Math.cos(TAU*i/12),.192*Math.sin(TAU*i/12)-.613,0],1)
    f.tube(p(j),p(j+1),.02,rope,6)
  }
  f.tube(add(pull,Y,-.455),add(pull,Y,-.365),.072,lens(7),9,.066,true)
  f.light(add(pull,X,.187),[.153,.111,.056],2.557)
  f.signal(26,pull,2**15)
}
export function bellTower(w,f){
  const q=new Frame(f,towerAt)
  for(let k=0;k<4;k++)side(q,k)
  staircase(q)
  cap(q)
  frame(q)
  w.peal={p:f.at(q.at([0,landing+4.422,-.673])),yaw:f.yaw}
  w.rooms.push({name:'stairs',p:f.at(q.at([0,landing*.5,0])),half:[4.38,landing*.5,4.38],yaw:f.yaw})
}
export function bell(){
  const a=new District()
  const profile=[[.08,.181],[.18,.312],[.44,.43],[.639,.611],[.829,.639],[1.103,.693],
    [1.256,.716],[1.39,.747],[1.494,.773],[1.575,.824],[1.661,.899],[1.715,.974],[1.793,1.103],
    [1.852,1.125],[1.93,1.152],[1.921,.988],[1.836,.927],[1.767,.814],[1.493,.66],[.701,.521],[.535,.371],[.46,.062]]
  const point=([y,r],i)=>rot([0,-y,r],TAU*i/42)
  for(let j=1;j<profile.length;j++)for(let i=0;i<42;i++){
    const q=(id,n)=>point(profile[id],n)
    a.face(q(j-1,i),q(j,i),q(j,i+1),q(j-1,i+1),j>14?dark:bellMetal)
  }
  for(let [h,r] of [[.647,.614],[.686,.634],[.939,.671],[1.393,.751],[1.444,.762],[1.85,1.127]])a.tube([0,-h-.019,0],[0,-h+.014,0],r+.021,brass,36,r+.019)
  a.box([0,.111,0],[3.563,.358,.36],timber)
  for(let x of [-1.477,-.615,-.089,.089,.615,1.477])a.box([x,.117,0],[.091,.439,.54],dark)
  a.tube([0,-.606,0],[0,.361,0],.116,dark,10,.124,true)
  return a.finish()
}
export function clapper(){
  const a=new District()
  a.tube([0,0,0],[0,-1.518,0],.052,dark,8,.083)
  a.tube([0,-1.126,0],[0,-1.322,0],.093,brass,11,.198)
  a.tube([0,-1.322,0],[0,-1.507,0],.198,bellMetal,11,.124,true)
  a.tube([0,-1.489,0],[0,-1.783,0],.078,dark,10,.059,true)
  return a.finish()
}

