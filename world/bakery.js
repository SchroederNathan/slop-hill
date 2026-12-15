import {M,mat,PI,TAU,X,Y,Z,add,steel,tar,glass,random,unit,scale,rot,sub,cross} from './build.js'
import {Frame} from './frame.js'
import {cream,frame,rubber,lamp,wallLamp,mug,letter,furniture,sheet,chart,board,dark,litter} from './objects.js'
import {cashier,packet,shelf,jar} from './stock.js'
import {lens} from './receivers.js'

const floor=.152
const beech=mat('boards',0xbd8c61,1.697)
const tomato=mat('grime',0x8a3826)
const copper=mat('iron',0xaf7553)
const hearth=mat('red',0xae7564,1.654)
const toast=mat('grime',0xcc843f,.419)
const cut=mat('grime',0xf8d887,.419)
const soot=mat('brick',0x422422,.824)

// Scored boule. A shaped cross section widens toward the middle, with
// three oblique splits in the flour-dusted top.
function loaf(w,p,yaw=0,size=1){
  const f=new Frame(w,p,yaw)
  const slices=28,n=14
  const point=(i,j)=>{
    const t=i/slices,q=(t*2-1),a=TAU*j/n
    const r=Math.sqrt(Math.max(.0001,1-q**2))
    const v=Math.cos(a),u=Math.sin(a)
    const marks=Math.pow(Math.max(0,Math.cos(PI*(6.87*t-u*.381-1.46))),5)*Math.max(0,v)*r
    const x=.119*r*u
    const y=.067+.092*r*v-.026*marks
    return {pos:[x*size,Math.max(y,.003)*size,q*.239*size],norm:unit([u*r,v*r,.391*q**3]),marks}
  }
  for(let i=0;i<slices;i++)for(let j=0;j<n;j++){
    const vertices=[point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1)]
    f.face(...vertices.map(v=>v.pos),vertices[0].marks>.24?cut:toast,0,null,vertices.map(v=>v.norm))
  }
}
function oven(w,x,lit){
  const a=new Frame(w,[x,floor,-10.369])
  a.box([0,.481,-.576],[3.334,.976,2.203],hearth,true,0,6)
  a.box([0,1.016,-.404],[3.504,.105,2.562],M.stone,true,0,6)
  a.box([0,1.584,-1.46],[3.318,2.712,.322],soot,true)
  a.box([0,2.735,-.563],[3.337,.837,2.214],hearth,true)
  a.box([0,3.176,-.579],[3.466,.198,2.289],M.cement)
  a.box([0,3.688,-.689],[1.395,1.471,1.297],M.red)
  for(const side of [-1,1]){
    a.box([1.31*side,1.64,-.441],[.718,1.624,1.956],M.red,true)
    a.tube([side*1.474,.354,.62],[side*1.474,3.007,.62],.064,tar,7)
    a.box([1.478*side,2.719,.593],[.278,.074,.117],steel)
  }
  const pt=(j,r,z)=>[Math.cos(PI*j/19)*r,1.547+.715*Math.sin(PI*j/19)*r,z]
  for(let i=0;i<19;i++){
    const a0=i+.025,a1=i+.978
    const m=i===9?M.stone:i%2?hearth:M.red
    const p=pt(a0,.963,.683),q=pt(a1,.963,.683)
    a.face(p,q,pt(a1,1.287,.685),pt(a0,1.287,.685),m)
    a.face(q,p,pt(a0,.963,-1.36),pt(a1,.963,-1.36),soot)
    a.face(pt(a0,1.287,.685),pt(a1,1.287,.685),pt(a1,1.287,.483),pt(a0,1.287,.483),m)
  }
  for(const side of [-1,1])for(let i=0;i<3;i++)
    a.box([side*1.124,1.139+.169*i,.575],[.312,.161,.231],hearth)
  a.box([0,.479,.541],[1.94,.558,.117],rubber)
  for(let i=0;i<11;i++)a.tube([-.883+i*.177,.234,.62],[-.883+i*.177,.734,.62],.022,frame,6)
  for(let i=0;i<6;i++){
    const p=[-.356+i*.114,1.093+(i%2)*.054,-.359]
    a.tube(p,add(p,[.159,.061,.429],1),.078,rubber,6,.064,true)
    if(lit)a.tube(p,add(p,[.143,.076,.205],1),.061,lens(),6,.051,true)
  }
  a.box([0,2.783,.623],[2.092,.556,.219],tomato)
  a.sign('bread',[0,2.791,.743],1.783,.395)
  if(lit){
    a.fire([.084,1.136,-.151],.763,1.017)
    a.light([0,1.397,.729],[.138,.026,.003],3.994)
  }
  for(let j=0;j<2;j++){
    const p=[-1.385+j*.272,0,.981]
    a.beam(p,add(p,[.38,2.467,-.356],1),.046,.058,beech)
    a.box(add(p,[.066,.324,-.015],1),[.219,.448,.049],M.boards)
  }
}
function bakeryShelf(w,p,yaw,i){
  const a=new Frame(w,p,yaw)
  a.obstacle([0,.857,0],[1.688,1.656,.647],beech)
  for(const side of [-1,1])a.box([side*.857,.957,0],[.058,1.916,.573],beech)
  a.box([0,.896,-.317],[1.68,1.78,.047],M.wood)
  const r=random(18461+i)
  for(let j=0;j<4;j++){
    const y=.256+j*.453
    a.box([0,y,0],[1.708,.049,.698],beech)
    a.box([0,y+.046,.341],[1.711,.131,.047],beech)
    for(let k=0;k<5;k++)if(r()<.344)packet(a,[k*.281-.646,y+.026,r(-.13,.167)],r(-.3,.213),i%2+4,1.632)
  }
}
function cases(w,door){
  const f=cashier(w,[door+.167,floor,-4.818],0,5.198,tomato)
  letter(f,12,[.577,.981,.204],.173)
  mug(f,[-.217,.976,-.157])
  f.prop('carved_wooden_plate',[1.662,.973,.237],.241,1.414)
  f.prop('food_apple_01',[1.648,1.013,.192],.841,1.122)
  for(let j=0;j<6;j++)packet(f,[-1.058+.146*j,.976,-.271],-.073,4+j%2,1.056)
  f.sign('fresh',[.423,.458,.486],2.007,.474)
  const c=new Frame(w,[1.537,floor,-4.81])
  c.box([0,.388,0],[4.971,.76,1.169],beech,true,0,5)
  c.box([0,.76,0],[5.058,.09,1.194],cream)
  for(let i=0;i<=4;i++){
    const x=-2.451+i*1.224
    c.box([x,1.126,.563],[.046,.716,.047],copper)
    c.box([x,1.126,-.562],[.047,.716,.047],copper)
    c.box([x,1.451,0],[.063,.057,1.179],frame)
    if(i<4){
      c.rect([x,.811,.559],[1.219,0,0],[0,.614,0],glass)
      c.rect([x,1.452,.554],[1.219,0,0],[0,0,-1.14],glass)
    }
  }
  for(const y of [.826,1.157,1.449])c.box([0,y,.553],[4.992,.042,.064],frame)
  c.obstacle([0,1.114,0],[4.958,.688,1.13],frame)
  c.box([0,1.151,-.013],[4.951,.042,.944],cream)
  for(let i=0;i<4;i++)c.box([-.6+i*1.176-1.184,.812,.084],[1.121,.033,.819],metalTray)
  if(!w.baking)c.detail(17,()=>{
    for(const x of [-2.099,-1.811,-1.536,-.953])loaf(c,[x,.831,.153],-.136,1.032)
    loaf(c,[-2.021,1.176,.143],.344,1.162)
    for(let i=0;i<3;i++)loaf(c,[1.126+i*.336,1.177,.092],.514-.193*i,.951)
  })
}
const metalTray=mat('grime',0x766f64,.768)

export function bakery({w,depth,door}){
  const r=random(14714)
  oven(w,-3.764,true)
  oven(w,.018,false)
  cases(w,door)
  for(let j=0;j<4;j++)bakeryShelf(w,[-7.84,floor,-2.124-j*1.796],PI/2,j)
  furniture(w,'CoffeeCart_01',[6.361,floor,-2.143],-1.991)
  w.prop('metal_trash_can',[7.582,floor,-4.619],.097,.969)
  w.prop('wall_clock',[-7.924,2.861,-4.714],PI/2,1.663)
  board(w,[7.97,1.992,-5.878],-PI/2,2.667,1.55)
  for(let i=0;i<3;i++)shelf(w,[3.834+i*1.317,floor,-11.68],0,368+i,'food')
  w.prop('industrial_wall_lamp',[7.473,2.538,-11.974],0,1.4)
  w.box([5.276,.625,-8.141],[4.794,.954,1.454],beech,true,0,5)
  w.box([5.276,1.096,-8.141],[4.969,.099,1.554],M.wood,true)
  for(let i=0;i<11;i++){
    const x=3.346+.369*i
    if(i%3===0)packet(w,[x,1.147,-8.471],r(-.438,.42),4,1.827)
    else if(i<7)jar(w,[x,1.149,-7.849],r(.979,1.582),i%3)
    else w.prop('carved_wooden_plate',[x,1.149,-7.851],r(-.3,.3),1.072)
  }
  w.tube([4.171,1.22,-8.391],[4.481,1.22,-8.363],.073,beech,12,.073,true)
  w.tube([4.051,1.22,-8.403],[4.6,1.22,-8.353],.029,beech,9,.029,true)
  sheet(w,'note3',[3.413,1.145,-7.786],-.598)
  furniture(w,'industrial_storage_cart',[-6.704,floor,-10.035],PI*.5,.953)
  furniture(w,'plastic_crate_01',[-6.921,floor,-1.992],-.652,1.19)
  for(let j=0;j<3;j++){
    const x=-4.748+3.34*j
    lamp(w,[x,2.425,-4.831],.312,1.964,j===2?null:[.633,.374,.151])
    if(j!==1)lamp(w,[x,3.14,-8.312],.261,1.238,null)
  }
  w.box([-1.213,3.524,-5.218],[10.753,.839,.286],beech)
  w.box([-1.213,3.901,-5.218],[10.819,.093,.4],copper)
  w.sign('bakery',[-1.212,3.502,-5.057],9.796,.624)
  w.light([-4.627,2.349,-7.212],[.426,.257,.126],5.69)
  w.light([1.344,2.629,-8.657],[.186,.261,.249],6.16)
  lamp(w,[5.613,2.787,-7.984],.313,1.559,[.434,.387,.237])
  wallLamp(w,[door-1.247,2.345,.291],[.297,.176,.063])
  w.light([1.473,2.304,-3.231],[.382,.27,.181],6.191)
  litter(w,[-4.717,.155,-3.029],[2.58,1.249],r,14)
  litter(w,[3.026,.154,-5.624],[2.439,2.621],r,9)
}
