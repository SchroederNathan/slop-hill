import {M,mat,add,X,Y,Z,PI,TAU,steel,tar,random} from './build.js'
import {Frame} from './frame.js'
import {fabric} from './cloth.js'
import {cashier} from './stock.js'
import {lens} from './receivers.js'
import {chart,furniture,letter,sheet,litter,lamp,mug,wallLamp,cream,board,frame,dark,rubber} from './objects.js'

const mahogany=mat('boards',0x975237,1.672)
const brass=mat('iron',0xd79e53,.449)
const velvet=mat('grime',0x902824,1.077)
const black=mat('boards',0x634537)
const oxblood=mat('grime',0x733337,1.37)
const floor=.152

function front(w,door){
  const counter=cashier(w,[-9.31,floor,-5.16],0,4.135,oxblood)
  letter(counter,9,[1.464,.975,.137],-.13)
  mug(counter,[.964,.974,-.145])
  for(let k of [-1,1]){
    counter.tube([k*1.93,.941,0],[k*1.93,2.894,0],.056,brass,9)
    counter.box([1.948*k,2.471,0],[.277,.419,.221],mahogany)
  }
  counter.box([0,2.89,0],[4.289,.54,.586],mahogany)
  counter.box([0,2.617,0],[4.386,.086,.62],brass)
  counter.sign('cinema',[0,2.89,.302],4.023,.417)
  for(let j=-5;j<=5;j++){
    const x=j*.359
    counter.tube([x,2.598,.048],[x,2.547,.048],.034,brass,7)
    counter.tube([x,2.547,.048],[x,2.487,.048],.054,j===-2?dark:lens(),8,.043,true)
  }
  counter.light([.761,2.291,.16],[.557,.259,.124],4.4)
  for(let i=0;i<2;i++)furniture(w,'drawer_cabinet',[-10.899+i*1.35,floor,-10.971],.036)
  w.prop('wall_clock',[-8.17,2.395,-11.519],0,1.774)
  furniture(w,'sofa_03',[-5.63,floor,-9.472],-PI*.5)
  furniture(w,'metal_trash_can',[-5.57,floor,-7.557],-.145,.87)
  w.prop('korean_public_payphone_01',[-5.059,1.237,-2.436],-PI/2,.973)
  furniture(w,'vintage_suitcase',[-10.837,floor,-1.951],.329,1.06)
  chart(w,[-11.64,1.884,-2.335],1.356,2.079,'show',PI/2)
  chart(w,[-4.439,1.994,-9.587],1.189,1.829,'show',-PI/2)
  for(const x of [-10.572,-8.951])furniture(w,'painted_wooden_bench',[x,floor,-.711],PI)
  board(w,[-11.644,2.113,-7.918],PI/2)
  w.box([-7.89,.158,-3.681],[3.343,.01,1.753],oxblood)
  w.box([-5.846,.158,-3.028],[1.738,.011,5.92],velvet)
  wallLamp(w,[door-1.171,2.382,.25],[.29,.118,.048])
  lamp(w,[-7.7,2.766,-2.967],.31,1.581,[1.231,.795,.439])
  lamp(w,[-7.212,2.358,-8.741],.283,2,[.681,.374,.213])
  litter(w,[-7.982,.165,-3.287],[2.732,1.251],random(853),14)
}
function curtain(w,x,width,lower,depth,sag,col){
  if(!w.baking)fabric(w,[x-width*.5,4.317,depth],[x+width*.5,4.317,depth],
    [x-width*.51,lower+.034,depth+.082],[x+width*.51,lower,depth-.039],
    col,sag,.093,Math.max(3,Math.round(width*3.757)))
}
function proscenium(a){
  const screen=[0,2.205,.326],size=[6.482,2.879]
  a.box([0,2.2,.112],[10.618,4.24,.122],black,true,0,4)
  a.box([0,2.205,.244],[6.689,3.115,.137],dark)
  a.box([0,2.205,.295],[size[0],size[1],.049],cream,false,0,6)
  a.box([0,.31,.617],[10.489,.303,1.271],mahogany,true,0,6)
  for(const side of [-1,1]){
    curtain(a,4.364*side,2.038,.61,.479,.116,0x752125)
    const f=new Frame(a,[side*4.934,0,1.184])
    f.box([0,2.34,0],[.467,4.123,.384],mahogany,true)
    for(const x of [-.16,0,.16])f.box([x,2.34,.212],[.041,3.799,.061],brass)
    for(let k=0;k<4;k++)f.box([0,3.733+.129*k,0],[.662+k*.12,.113,.516+.073*k],k%2?mahogany:brass)
    for(let k=0;k<3;k++){
      const v=side*(.856+1.67*k)
      curtain(a,v,1.72,3.929,.793,.299,0x8a2522)
    }
    const x=side*3.717
    a.box([x,.845,1.237],[.752,.768,.589],dark)
    a.tube([x,.845,1.526],[x,.845,1.557],.282,rubber,16,.267,true)
    a.tube([x,.845,1.537],[x,.845,1.57],.097,frame,14,.066,true)
    a.light([x,1.173,1.784],[.101,.029,.012],3.61)
  }
  return {screen,size}
}
function seats(a,r){
  // A shallow rake and steps on both sides keep all three aisles passable.
  for(let j=0;j<7;j++){
    const z=4.153+j*1.237,h=.085*j
    const y=floor+h
    if(j)a.box([0,floor+h/2,z],[10.26,h,1.237],black,true,0,5)
    a.box([0,y+.006,z],[1.712,.012,1.235],oxblood)
    for(const side of [-1,1]){
      a.box([side*4.513,y+.006,z],[1.193,.012,1.235],oxblood)
      a.box([side*.891,y+.007,z],[.045,.015,1.231],brass)
      for(let k=0;k<4;k++){
        if((j===1&&k<2&&side===1)||(j===5&&side<0&&k===2))continue
        const x=(1.31+k*.725)*side
        const f=new Frame(a,[x,y,z],r(-.017,.014))
        const face=mat('grime',r()<.5?0x892a22:0x702124,.942)
        const folded=r()<.322
        f.obstacle([0,.513,.038],[.713,1.026,.641],mahogany)
        f.box([0,.697,.273],[.622,.787,.094],mahogany)
        f.beam([0,.374,.146],[0,1.081,.238],.596,.131,face)
        f.tube([-.289,1.044,.249],[.289,1.044,.249],.081,face,8,.081,true)
        if(folded)f.beam([0,.41,.103],[0,.865,-.059],.575,.125,face)
        else f.box([0,.461,-.075],[.588,.139,.52],face)
        if(!f.baking)f.detail(23,()=>{
          for(const sign of [-1,1]){
            f.box([.326*sign,.301,.006],[.039,.607,.242],steel)
            f.box([.326*sign,.637,-.006],[.064,.077,.514],mahogany)
            f.box([.326*sign,.045,.026],[.068,.072,.549],tar)
            f.tube([.33*sign,.516,-.191],[.33*sign,.713,-.191],.071,black,8,.084,true)
            f.tube([.33*sign,.713,-.191],[.33*sign,.717,-.191],.071,rubber,8,.071,true)
          }
        })
      }
    }
  }
  for(let i=0;i<4;i++){
    const h=.51-i*.119
    a.box([0,floor+h/2,12.373+i*.386],[10.266,h,.386],black,true,0,6)
    a.box([0,floor+h+.008,12.373+i*.386],[1.715,.018,.385],oxblood)
    a.box([0,floor+h-.017,12.559+i*.386],[1.719,.061,.046],brass)
  }
  for(let i=0;i<8;i++){
    const z=r(1.57,3.429)
    if(i%2)a.prop('can_rusted',[r(-3.34,2.218),floor,z],r(-3,3),1.149)
    else sheet(a,'note1',[r(-1.356,3.173),floor,z],r(-3,3))
  }
}
function room(a){
  const yaw=PI/2
  for(const side of [-1,1]){
    const f=new Frame(a,[5.251*side,0,7.939],-yaw*side)
    f.box([0,2.226,0],[15.841,4.24,.17],oxblood,true,0,5)
    f.box([0,1.032,.092],[15.839,1.763,.115],mahogany,false,0,5)
    for(const y of [.431,1.796,3.732,3.958])f.box([0,y,.163],[15.88,.075,.071],brass)
    for(let i=0;i<5;i++){
      const x=-6.325+i*3.128
      f.box([x,2.254,.178],[.456,4.19,.179],black)
      for(let j=-1;j<=1;j++)f.box([x+.142*j,2.242,.251],[.051,4.026,.078],mahogany)
      if(i%2===1||i===4)wallLamp(f,[x,2.61,.285],[.432,.198,.094])
    }
    a.box([3.314*side,2.226,15.811],[4.743,4.24,.183],mahogany,true,0,6)
    a.box([1.072*side,1.447,15.819],[.234,2.614,.301],black)
    curtain(a,1.66*side,1.281,.368,15.477,.134,0x702227)
  }
  a.box([0,3.53,15.811],[2.094,1.649,.212],mahogany,true)
  a.box([0,2.787,15.811],[2.376,.144,.436],brass)
  for(let j=0;j<4;j++){
    const z=3.067+3.392*j
    a.box([0,4.263,z],[10.261,.153,.204],mahogany)
    for(const x of [-3.287,3.287])a.box([x,4.274,z-1.711],[.096,.137,3.422],black)
  }
  a.light([0,2.819,14.949],[.711,.421,.242],5.8)
  a.light([0,3.467,7.512],[.793,.491,.361],7.638)
  a.light([.38,3.715,11.223],[.521,.301,.186],5.984)
}
function cart(a){
  const loc=[0,floor,14.283],f=new Frame(a,loc)
  f.box([0,.632,0],[.748,1.278,.816],mahogany,true,0,6)
  for(const y of [.162,1.321])f.box([0,y,0],[.931,.103,.914],frame)
  for(const x of [-.365,.365]){
    f.tube([x,.116,.391],[x,1.359,.391],.028,brass,7)
    for(const z of [-.358,.358])f.tube([x-.043,.071,z],[x+.043,.071,z],.065,tar,7,.065,true)
  }
  f.prop('filmstrip_projector_8mm',[0,1.371,0],PI,1.59)
  f.box([.277,1.438,.237],[.173,.139,.319],dark)
  f.tube([.277,1.485,.308],[.277,1.557,.308],.044,lens(),9,.041,true)
  f.signal(14,[.153,1.606,.396],2**35)
  f.cable([.41,1.218,0],[.647,.016,.266],.171,.017,tar)
  f.cable([.647,.016,.266],[3.877,.023,.774],.007,.016,tar)
  const lamp=[0,1.597,-.457]
  f.tube([0,1.597,-.224],lamp,.083,black,12,.063,true)
  f.tube(lamp,[0,1.597,-.472],.056,lens(),12,.058,true)
  for(let i=0;i<3;i++){
    const x=-1.767+.357*(i%2),h=.041+Math.floor(i/2)*.112
    f.tube([x,h-.029,.192],[x,h+.079,.192],.173,steel,14,.171,true)
  }
  a.light([-.348,1.998,14.087],[.187,.127,.069],1.82)
  a.light([0,2.15,1.187],[2.249,2.346,2.496],9.45,14)
  return f.at([0,1.597,-.484])
}

export function cinema(world,{w,door}){
  front(w,door)
  const a=new Frame(w,[11.52,0,-6.18],-PI/2)
  const {screen,size}=proscenium(a)
  room(a)
  seats(a,random(15324))
  const lamp=cart(a)
  const coord=p=>w.at(a.at(p))
  world.cinema={lens:coord(lamp),screen:coord(screen),size}
}
