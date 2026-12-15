// Street-facing details are modelled, including the backs of the occupied
// shops. Far apartment windows use a single recessed glazing quad per bay.
import {photographicRooms,displayWindows} from './photo-shop.js'
import {mat,M,random,steel,tar,PI,TAU,X,Y,Z,rot,add,plus,scale} from './build.js'
import {Frame} from './frame.js'
import {trade,shade,oldPaint,shutter} from './trades.js'
import {dirty,frame,green,red,cream,wallLamp,furniture} from './objects.js'
import {drape,turf,bed} from './reclamation.js'
import {lens} from './receivers.js'

const chalk=mat('stone',0xd8cbb5,2.94)
const pitch=mat('pitch',0x474c51,1.76)
const sandstone=mat('grime',0xbaac90,2.93)
const moss=mat('moss',0x858884,3.278)
const teal=mat('plate',0x466460,1.78)
const chimney=mat('red',0x9c6f54,2.37)
const drain=mat('rust',0x7c8e8b,.631)
const shop=[mat('red',0x916c58),mat('brick',0xa29e8d),mat('panel',0x70776c),mat('ruin',0xb1a08b),mat('red',0x8c5f51),mat('brick',0x746f69),mat('stucco',0x92a595)]
const trim=[chalk,sandstone,teal,M.cement,M.stone,dirty]
const uv=[[0,1],[1,1],[1,0],[0,0]]
export function pane(w,x,y,z,width,h,k=0,m=69,lookout=0){
  // Only sealed rooms need a virtual interior. Supply a room number and the
  // aperture dimensions in centimetres / 2 using the spare tint bytes.
  const material={...M.grime,layer:m,lookout,t:[Math.abs(k)%252,Math.round(50*width),Math.round(50*h)]}
  w.rect([x-width*.5,y-h*.5,z],[width,0,0],[0,h,0],material,0,uv)
}
function awning(w,x,y,width,k){
  const m=[teal,M.roofing,red,frame][k%4]
  const z=1.116
  w.rect([x-width*.5,y,.12],[width,0,0],[0,-.433,z],m)
  w.box([x,y-.572,z+.095],[width,.29,.083],m)
  for(let side of [-1,1]){
    const u=x+side*(width*.5-.13)
    w.beam([u,y,.153],[u,y-.41,z+.137],.072,.07,steel,X)
    w.beam([u,y-1.16,.156],[u,y-.433,z+.13],.055,.068,drain,X)
  }
}
export function drainpipe(w,x,h,z=.266){
  w.tube([x,.084,z],[x,h+.226,z],.079,drain,7)
  w.tube([x,.152,z],[x,.254,z+.153],.087,steel,7)
  w.detail(51,()=>{
    for(let y=.441;y<h;y+=2.793){
      w.tube([x,y,z],[x,y+.087,z],.096,steel,7)
      w.box([x,y+.039,z*.5],[.15,.153,z],tar)
    }
  })
}
function doorway(w,x,k,porch=false){
  const m=[green,red,tar,frame,dirty][k%5]
  w.box([x,1.482,.075],[1.761,2.972,.263],pitch)
  w.box([x,1.411,.222],[1.47,2.576,.083],m)
  w.box([x,.089,.31],[1.911,.178,.62],chalk)
  w.box([x,2.981,.148],[2.035,.313,.464],sandstone)
  for(const side of [-1,1])w.box([x+side*.836,1.476,.189],[.139,2.906,.272],M.ruin)
  pane(w,x,2.048,.269,1.018,.954,k*8,43)
  if(porch)awning(w,x,3.389,2.369,k)
  w.detail(56,()=>{
    for(let j=0;j<3;j++){
      const y=.489+.386*j
      w.box([x,y,.264],[1.151,.292,.043],m)
    }
    w.box([x+.61,1.164,.307],[.097,.293,.064],steel)
    w.tube([x+.616,1.109,.341],[x+.616,1.241,.354],.028,dirty,7)
    w.sign('address'+k%6,[x,2.978,.395],1.009,.295)
  })
}
function balcony(w,x,y,span,n){
  w.box([x,y,.706],[span,.191,1.382],M.cement)
  w.box([x,y+.061,1.389],[span+.036,.195,.089],drain)
  for(let h of [.43,1.087])w.box([x,y+h,1.381],[span,.057,.065],tar)
  for(let side of [-1,1]){
    const a=x+side*(span*.5-.052)
    w.box([a,y+1.081,.701],[.054,.065,1.411],tar)
    w.box([a,y+.486,1.382],[.086,1.173,.09],steel)
    w.beam([a,y-(y<5?.731:1.37),.08],[a,y-.146,1.38],.092,.082,tar,X)
  }
  w.detail(85,()=>{
    for(let i=0;i<n;i++)w.box([x+span*(i/n-.5),y+.594,1.387],[.043,.963,.043],drain)
  })
}
function cornice(w,width,h,m){
  w.box([0,h-.226,.118],[width+.247,.296,.473],m)
  w.box([0,h+.093,.031],[width+.565,.116,.693],chalk)
  w.box([0,h+.297,-.074],[width,.431,.196],moss)
  w.box([0,h+.544,-.069],[width+.136,.097,.317],M.plate)
}
function wall(w,span,stories,k,ground,rng,m,sills,top=4.39,lot=-1,side=-1){
  const h=top+stories*3.28
  const count=Math.max(2,Math.round(span/(k%4===0?3.861:3.091)))
  const step=span/count,style=Math.floor(rng(0,100))
  const front=ground===1
  const rear=ground===2
  const corn=trim[k%6]
  const mid=Math.floor(count*.5)
  const advert=oldPaint(w,lot,side,span,stories)
  const industrial=ground===0&&(advert||(k+lot)%4===1||(k+side+lot)%5===0)
  const loading=industrial?mid-(k%2): -1
  const heavy=k%3!==2
  const service=front||rear
  const lookout=front?w.lookout([-.025*span,1.899,1.567]):0
  const pipe=k%2?-.5*span+.5:.5*span-.47
  if(front&&lot>=0)trade(w,lot,span,count,k)
  if(service||k%3===1)drainpipe(w,pipe,h,.358)
  if(sills)cornice(w,span,h,corn)
  const studio=front&&lot===18
  if(studio)displayWindows(w,lookout)
  if(ground!==3){
    if(studio){
      for(const s of [-1,1])w.box([s*step*2,.36,.047],[step,.741,.147],moss)
    }else w.box([0,.36,.047],[span,.741,.147],moss)
    w.box([0,top-.178,.073],[span+.196,.362,.312],corn)
  }
  if(k%3===2)for(let j=advert?2:0;j<stories;j+=2){
    w.box([0,top+.062+j*3.28,.053],[span+.034,.147,.163],corn)
  }
  for(let i=0;i<count;i++){
    const x=(i+.5)*step-span*.5
    const wide=step*(k%4===0?.683:.547)
    const code=k+style+i
    if(studio&&Math.abs(i-mid)<=1){
      // The middle three bays share a pair of real display cases.
    }else if(ground===1&&i===mid||rear&&i===0){
      doorway(w,x,code,front||k%2===0)
    }else if(i===loading||industrial&&count>=5&&i===loading+1&&k%2===0){
      shutter(w,x,step-.271,k+i,lot)
    }else if(ground!==3){
      const glass=rear?1.124:2.04
      const y=rear?2.484:2.004
      pane(w,x,y,.081,step*.772,glass,front?(k+style)%6+12*(i%21):31*code,69,lookout)
      w.box([x,y-glass*.5-.088,.133],[step*.863,.163,.32],moss)
      w.box([x,y+glass*.5+.057,.128],[step*.839,.164,.322],M.stone)
      if(rng()<.53){
        w.detail(68,()=>{
          for(let b=0;b<(rear?1:3);b++)w.beam([x-step*.437,y-.206+b*.277,.206],
            [x+step*.443,y+rng(-.476,.036)+b*.176,.217],.178,.087,M.boards)
        })
      }
      if(front&&i%2===1&&!shade(w,lot,x,step,i))awning(w,x,3.47,step+.17,k)
    }
    // Windows have their own local room and parapet shading. Only exposed
    // ledges and selected surrounds need silhouette geometry.
    for(let j=0;j<stories;j++){
      const y=top+1.588+j*3.28,wh=k%5?2.038:2.481
      const t=Math.floor(rng(0,211))
      if(advert&&j<2)continue
      pane(w,x,y,.085,wide,wh,t)
      if(heavy&&sills&&j<6)w.detail(126,()=>{
        w.box([x,y-.5*wh-.081,.127],[wide+.288,.149,.338],corn)
        if(j<3&&front)w.box([x,y+.5*wh+.086,.082],[wide+.396,.168,.248],corn)
      })
      if(!w.baking){
        if(t%31===1&&j<4)w.prop('exterior_aircon_unit',[x,y-.5*wh+.039,.349],0,.897)
        if(t%19===2&&j<4)w.detail(71,()=>{
          for(let b=0;b<3;b++)w.beam([x-wide*.556,y-.561+b*.43,.193],[x+wide*.564,y-.347+b*.272,.24],.165,.062,M.boards)
        })
      }
    }
    if(front&&k%3===0&&i%3===1){
      for(let j=0;j<Math.min(stories,4);j++)balcony(w,x,top+.381+j*3.28,step-.151,Math.round(step/.227))
    }
    if((front||rear)&&i%3===0){
      const t=x-step*.5
      const shopWindow=studio&&Math.abs(t)<5.5
      const start=shopWindow?top:0
      if(!advert)w.box([t,(h+start)*.5,.087],[.388,h-start,.264],m)
      if(!shopWindow)w.box([t,.83,.106],[.619,1.666,.451],M.cement)
    }
  }
  if(rear){
    const x=span*.5-2.194
    w.prop('utility_box_02',[x,.041,.287],0,1.397)
    w.box([x-.077,2.622,.232],[.068,2.211,.095],tar)
    w.prop('power_box_01',[x-1.061,1.066,.117],.074,1.095)
    w.prop('industrial_wall_lamp',[.5*step-span*.5+1.367,2.533,.227])
    if(k%3===2)w.sign('safety',[x-3.239,1.879,.313],.542,.771,0,'paper')
  }
}
// Add a repeatable rear treatment to the original street without changing the
// widths of the gaps, the front doors or the collision of furnished rooms.
export function rearWall(w,span,stories,k,depth){
  const back=new Frame(w,[0,0,-depth],PI)
  wall(back,span,stories,k,2,random(2319+k+Math.floor(21*span)),M.brick,true)
  const r=random(9324+Math.floor(39*span+8*depth))
  drape(back,[(r()-.5)*span*.59,7.991,.441],0,r(2.819,5.147),r(3.443,7.688),r)
  if(k%2===1){
    back.prop('metal_trash_can',[1.6,.009,.819],-.78,1.049)
    back.prop('trashbag',[2.256,.0,.621],.684,.963)
  }
}
export function tank(w,p,radius=2.16){
  const a=new Frame(w,p),r=radius
  for(let s of [-1,1]){
    for(let t of [-1,1]){
      const x=s*.678*r,z=t*.678*r
      a.box([x,1.391,z],[.185,2.853,.188],steel)
      a.beam([x,.219,z],[-x,2.627,z],.116,.104,steel)
      a.beam([x,.171,z],[x,2.587,-z],.124,.113,teal,X)
    }
  }
  a.box([0,2.746,0],[r*2.29,.37,2.29*r],M.boards)
  a.tube([0,2.846,0],[0,7.289,0],r,M.boards,17,r*.991,true)
  for(let y of [2.917,3.394,4.881,6.213,7.243])
    a.tube([0,y,0],[0,y+.131,0],r+.038,tar,17)
  a.tube([0,7.271,0],[0,8.343,0],r+.233,M.roofing,17,.182,true)
  a.tube([.48,0,r+.14],[.48,6.984,r+.14],.112,steel,7)
  a.detail(147,()=>{
    for(let x of [-.263,.263])a.box([x,4.091,-r-.219],[.047,8.176,.06],tar)
    for(let y=.09;y<8.392;y+=.278)a.box([0,y,-r-.219],[.602,.04,.055],steel)
  })
}
export function block(w,x,z,width,depth,stories,k=0,yaw=0,lot=-1){
  const f=new Frame(w,[x,0,z],yaw)
  const r=random(3072+Math.floor(872*x+78*z))
  const h=4.39+3.28*stories,m=shop[k%7]
  if(lot===18){
    f.box([0,(h+4.39)*.5,0],[width,h-4.39,depth],m,true,0,.945)
    photographicRooms(w,f,width,depth,m)
  }else f.box([0,h*.5,0],[width,h,depth],m,true,0,.945)
  for(let j=0;j<4;j++){
    const span=j%2?depth:width
    const front=new Frame(f,rot([0,0,j%2?width*.5:depth*.5],j*PI/2),j*PI/2)
    wall(front,span,stories,k+j,j%2?0:1+j/2,r,m,true,4.39,lot,j)
    if((j+k)%3!==0){
      const leaves=random(Math.floor(x*9+z*73)+j*923)
      drape(front,[leaves(-.273,.273)*span,h+.352,.444],0,leaves(2.083,6.527),leaves(4.62,9.221),leaves)
      if(k%2)drape(front,[leaves(-.239,.239)*span,4.548,.426],0,leaves(1.664,6.723),leaves(2.531,4.953),leaves)
    }
  }
  f.box([1.016,h+1.39,1.064],[width*.344,2.786,depth*.424],k%2?M.roofing:M.ruin)
  f.box([1.016,h+2.811,1.064],[width*.344+.309,.131,depth*.424+.281],M.stone)
  const a=width*.297
  for(let j=0;j<2;j++){
    f.box([a,h+1.96,-depth*.206+2*j],[1.316,3.964,1.143],chimney)
    f.box([a,h+3.958,-depth*.206+2*j],[1.491,.243,1.337],M.cement)
  }
  if(k%4===1)tank(f,[-.29*width,h,-.187*depth],2.346)
  else if(k%2===0){
    const p=[-.23*width,h+.036,-.21*depth]
    f.tube(p,add(p,Y,6.854),.111,steel,7,.057,true)
    for(let j=0;j<4;j++){
      const t=add(p,Y,5.237+.38*j)
      f.tube(add(t,X,-1.39),add(t,X,1.39),.031,tar,5)
    }
    f.cable(add(p,Y,4.674),[width*.387,h+.132,-depth*.179],.641,.052,tar)
  }
  return f
}
