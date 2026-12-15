// Ruth's printing bench. The enlarger, drying line and wet side share the
// same working heights. All the photographic prints are views of Morrow Quay.
import {Frame} from './frame.js'
import {mat,finishes,PI,X,Y,Z,add,mix,random,steel,tar} from './build.js'
import {loft,cap,turn,trim,rim} from './form.js'
import {rubber,frame,cream,red,green,porcelain,dirty,dark,label,bottle,board} from './objects.js'
import {brass} from './postal.js'
import {spool,objective,strip} from './cameras.js'

const wood=mat('wood',0x70452f,1.307)
const lit={...red,layer:finishes.SAFELIGHT}
const satin=mat('grime',0x3d3733,.981)
const chrome={...mat('grime',0xd5d3bb,.442),layer:finishes.TIN}
const blue=mat('grime',0x224348,.682)
const amber={...mat('grime',0x855137,.329),layer:finishes.TIN}
const black=mat('grime',0x1c1817,.491)
const vat=[porcelain,red,blue,dirty]
const sides=[-1,1]
const top=.987
const down=[0,-1,0]

function bell(f,p,yaw){
  const a=new Frame(f,p,yaw)
  a.tube([0,.132,0],[0,4.295-p[1],0],.01,rubber,6)
  a.tube([0,.161,0],[0,.328,0],.058,black,11,.036,true)
  turn(a,[0,0,0],Y,[[.234,.046],[.247,.054],[.242,.069],[.206,.096],[.158,.171],[.087,.216],[.048,.218]],satin,19)
  a.tube([0,-.008,0],[0,.073,0],.171,lit,22,.191,true)
  a.tube([0,-.02,0],[0,-.005,0],.183,black,23,.19)
  for(let j=-2;j<=2;j++){
    const width=.177*Math.sqrt(1-(j*.35)**2)
    a.tube([-width,-.023,j*.061],[width,-.023,j*.061],.005,steel,5)
  }
  for(const s of sides)a.beam([s*.165,-.011,0],[s*.209,.067,0],.017,.02,black)
}

function enlarger(bench){
  const f=new Frame(bench,[-1.531,top,.127],.061)
  f.box([0,.034,0],[1.016,.067,.788],rubber)
  f.box([0,.066,0],[.978,.049,.756],wood)
  f.box([0,.105,-.276],[.322,.062,.174],satin)
  const pole=[0,.117,-.277]
  f.tube(pole,[0,1.793,-.277],.039,chrome,14)
  f.tube([0,1.752,-.277],[0,1.837,-.277],.067,black,14,.039,true)
  for(const s of sides){
    const x=s*.098
    f.tube([x,.113,-.277],[x,1.743,-.277],.018,chrome,10)
    for(const y of [.136,1.717])f.tube([x,y,-.277],[x,y+.021,-.277],.029,brass,10,.027,true)
    f.box([s*.112,1.218,-.147],[.042,.17,.281],satin)
    f.beam([s*.112,1.021,-.267],[s*.112,1.193,-.054],.042,.049,satin,X)
  }
  f.box([0,1.148,-.278],[.282,.291,.135],black)
  for(let k=0;k<22;k++){
    const y=.261+k*.057
    f.box([.013,y,-.235],[k%5?.024:.044,.006,.011],dark)
  }
  for(const s of sides){
    f.tube([s*.124,1.166,-.267],[s*.21,1.166,-.267],.037,brass,12)
    f.tube([s*.174,1.166,-.267],[s*.216,1.166,-.267],.069,black,16,.059,true)
    f.tube([s*.216,1.166,-.267],[s*.219,1.166,-.267],.031,brass,14,.031,true)
    f.tube([s*.194,.772,.025],[s*.194,1.021,.025],.012,chrome,10)
    f.box([s*.172,.818,.025],[.076,.052,.061],satin)
  }
  // Ventilated lamp housing, condenser, filter drawer and carrier.
  const a=new Frame(f,[0,.938,.109])
  turn(a,[0,0,0],Y,[[.193,.031],[.217,.047],[.215,.157],[.197,.169],[.206,.366],
    [.199,.419],[.16,.467],[.131,.482],[.096,.529],[.061,.549]],satin,28)
  a.tube([0,.541,0],[0,.607,0],.078,black,18,.062,true)
  for(const y of [.102,.193,.387,.481])a.tube([0,y-.016,0],[0,y,0],y>.45?.152:.218,chrome,24)
  for(let j=0;j<6;j++)a.tube([0,.227+j*.021,0],[0,.239+j*.021,0],.21,black,23)
  a.box([0,.082,.203],[.317,.091,.074],cream)
  a.box([0,.079,.232],[.176,.056,.048],black)
  a.box([0,.029,0],[.418,.051,.379],black)
  a.box([0,-.022,0],[.383,.027,.344],steel)
  a.box([0,-.052,0],[.411,.039,.363],satin)
  a.box([0,-.009,.189],[.167,.039,.101],tar)
  strip(a,[-.338,0,0],10)
  const folds=Array.from({length:20},(_,i)=>{
    const w=.292-.005*i-(i%2?.026:0)
    return rim(w,w,.008,1).map(([x,z])=>[x,-.069-.011*i,z])
  })
  loft(a,folds,(i,j)=>j%2?black:satin,{closed:true,span:.196})
  a.box([0,-.299,0],[.233,.033,.229],satin)
  objective(a,[0,-.308,0],.066,down,tar,20)
  a.tube([.114,-.191,0],[.249,-.191,0],.022,brass,9)
  a.tube([.226,-.191,0],[.269,-.191,0],.051,rubber,12,.046,true)
  a.tube([0,-.448,0],[0,-.439,0],.084,red,14,.079,true)
  a.tube([.164,-.448,0],[0,-.448,0],.009,brass,7)
  a.tube([.158,-.448,0],[.159,-.122,0],.012,chrome,7)
  trim(f,[[0,1.544,.109],[.034,1.667,.058],[.024,1.718,-.031],[.013,1.708,-.147],
    [.016,1.669,-.19],[.036,.261,-.187],[.065,.142,-.195],[.132,.114,-.199],[.372,.112,-.198],
    [.451,.094,-.233],[.631,.044,-.297],[.767,-.004,-.418]],.011,rubber,7)
  f.box([0,.095,.109],[.699,.027,.481],label)
  f.sign('proofplane',[0,.114,.114],.561,.353,0,'paper',-PI/2)
  for(const s of sides){
    f.box([s*.313,.128,.109],[.037,.021,.477],chrome)
    f.box([0,.137,.109+s*.201],[.676,.022,.031],chrome)
    f.box([s*.318,.153,.309],[.043,.029,.061],rubber)
  }
}

function timer(b){
  const f=new Frame(b,[-.581,top,-.168],.092)
  f.box([0,.216,0],[.431,.419,.221],black)
  f.box([0,.216,.107],[.41,.394,.033],frame)
  f.sign('stoptime',[0,.24,.126],.321,.321,0,'timer')
  turn(f,[0,.24,.126],Z,[[.158,0],[.158,.018],[.167,.023],[.173,.018],[.181,-.014]],chrome,34)
  f.tube([0,.24,.127],[0,.24,.149],.018,brass,12,.018,true)
  f.tube([.148,.061,.123],[.148,.061,.159],.024,red,12,.023,true)
  for(const x of [-.167,-.129,-.091])f.box([x,.052,.136],[.031,.041,.031],cream)
  f.tube([.211,.214,0],[.261,.214,0],.044,black,13,.042,true)
  f.cable([-.148,.145,-.109],[-.473,.511,-.228],.237,.009,black,10)
}

function vessel(f,w,d,h,m,water){
  const contour=(a,b,r,y)=>rim(a,b,r,4).map(([x,z])=>[x,y,-z])
  const rows=[[w-.059,d-.054,.027,0],[w-.021,d-.021,.039,h*.891],[w,d,.042,h*.894],
    [w,d,.042,h*.961],[w-.007,d-.007,.04,h],[w-.039,d-.036,.033,h],
    [w-.049,d-.047,.026,h*.917],[w-.081,d-.078,.022,.014]].map(v=>contour(...v))
  loft(f,rows,m,{closed:true,span:.544})
  cap(f,[0,.014,0],rows.at(-1),m,Y)
  const height=h*.496
  cap(f,[0,height,0],contour(w-.061,d-.06,.023,height),{...water,layer:finishes.BATH},Y)
}
function tongs(tray,p,yaw){
  const a=new Frame(tray,p,yaw)
  const path=[[0,.001,-.126],[0,.105,-.014],[0,.129,.027],[0,.157,.131]]
  for(const s of sides){
    const pts=path.map(([x,y,z],i)=>[x+s*(i===0?.024:i===1?.039:i===2?.016:0),y,z])
    trim(a,pts,.008,chrome,6)
    a.tube(pts[0],mix(pts[0],pts[1],.43),.013,rubber,7,.013,true)
  }
}
function trays(b){
  for(let i=0;i<4;i++){
    const x=.109+i*.725
    const f=new Frame(b,[x,top,.206],0)
    vessel(f,.666,.481,.071,vat[i],i?green:dirty)
    b.box([x,.903,.678],[.224,.103,.009],brass)
    b.sign('chem'+i,[x,.904,.685],.213,.096)
    if(!i){
      f.box([0,.039,0],[.561,.002,.367],porcelain)
      f.sign('proof42',[0,.042,0],.549,.353,0,'latent',-PI/2)
    }else if(i===2)f.sign('proofsteeple',[-.034,.039,.009],.432,.295,-.115,'paper',-PI/2)
    else if(i===3)f.sign('proofgulls',[-.014,.039,.011],.384,.255,.137,'paper',-PI/2)
    if(i!==0)tongs(f,[i%2?.251:-.231,.044,.181],.191*i)
  }
}
function tap(f,p,yaw){
  const tap=new Frame(f,p,yaw)
  // High arched spout and the two porcelain handles.
  const curve=[[0,0,0],[0,.325,0]]
  for(let j=0;j<=13;j++){
    const a=PI*j/13
    curve.push([0,.379+.141*Math.sin(a),.142-.142*Math.cos(a)])
  }
  curve.push([0,.307,.284])
  trim(tap,curve,.018,chrome,9)
  tap.tube([0,.313,.284],[0,.281,.284],.026,steel,10,.025,true)
  tap.tube([0,.011,0],[0,.053,0],.063,chrome,10,.038,true)
  tap.tube([-.155,.081,0],[.155,.081,0],.023,chrome,9)
  for(const s of sides){
    const x=s*.148
    tap.tube([x,0,0],[x,.126,0],.031,chrome,10,.033,true)
    tap.tube([x,.125,0],[x,.181,0],.013,brass,8)
    tap.tube([x,.174,-.058],[x,.174,.058],.013,porcelain,8,.013,true)
    tap.tube([x-.061,.174,0],[x+.061,.174,0],.013,porcelain,8,.013,true)
    tap.tube([x,.179,0],[x,.195,0],.022,s>0?blue:red,9,.02,true)
  }
}
function wetSide(b){
  const sink=new Frame(b,[3.292,top,.211])
  vessel(sink,1.172,.614,.133,porcelain,blue)
  tap(sink,[.121,0,-.417],-.291)
  tap(sink,[-.34,0,-.421],.109)
  const pipe=new Frame(b,[3.329,0,-.377])
  for(const s of sides){
    const x=s*.301
    pipe.tube([x,1.082,0],[x,4.089,0],.037,steel,9)
    for(let k=0;k<4;k++){
      const y=1.351+.811*k
      pipe.tube([x,y,0],[x,y+.114,0],.053,chrome,9)
      pipe.box([x,y+.059,-.061],[.171,.084,.113],steel)
    }
  }
}

function reagent(w,p,k,s){
  const f=new Frame(w,p)
  const profile=[[.032,0],[.058,.003],[.063,.016],[.063,.183],[.059,.202],
    [.041,.223],[.024,.229],[.023,.272]]
  const size=a=>a.map(q=>q*s)
  turn(f,[0,0,0],Y,profile.map(size),k%3?amber:blue,12)
  f.tube([0,.25*s,0],[0,.281*s,0],.029*s,k%2?black:dirty,12,.029*s,true)
  f.tube([0,.046*s,0],[0,.143*s,0],.0637*s,cream,12)
  f.tube([0,.116*s,0],[0,.142*s,0],.0641*s,vat[k%4],12)
  f.sign('chem'+k%4,[0,.097*s,.064*s],.103*s,.052*s,0,'paper')
}
function reserve(b){
  const a=new Frame(b,[-3.042,top,.017])
  const r=random(6931)
  a.box([0,.019,-.128],[1.626,.038,.402],satin)
  a.box([0,.158,-.171],[1.621,.252,.213],wood)
  for(let k=0;k<7;k++)reagent(a,[-.614+k*.213,.285,-.187],k,r(1.336,1.551))
  for(let k=0;k<5;k++)reagent(a,[-.582+k*.247,.04,.011],k,r(1.092,1.329))
  for(let k=0;k<3;k++){
    const x=-.598+.611*k
    a.tube([x,0,.327],[x,.106,.327],.111,tar,16,.111,true)
    a.tube([x,.095,.327],[x,.113,.327],.117,chrome,16,.117,true)
    a.tube([x,.107,.327],[x,.161,.327],.062,black,15,.062,true)
    a.tube([x,.143,.327],[x,.164,.327],.067,red,15,.066,true)
  }
  for(let k=0;k<4;k++)spool(a,[-.394+.084*k,0,.259+r(-.068,.114)])
  for(let i=0;i<5;i++)bottle(b,[.036+i*.314,top,-.221],i,1.063+r(-.17,.328),7)
  for(const [x,k,y] of [[-2.94,0,2.211],[1.148,1,1.856]]){
    const shelf=new Frame(b,[x,y,-.286])
    shelf.box([0,0,0],[1.887,.041,.431],wood)
    for(const s of sides){
      shelf.beam([s*.773,0,.148],[s*.773,-.271,-.195],.042,.048,steel,X)
      shelf.box([s*.773,-.134,-.193],[.056,.321,.033],steel)
    }
    for(let i=0;i<5;i++){
      if(!k||i<3)reagent(shelf,[-.751+.241*i,.022,.036],i+1,r(1.169,1.535))
    }
    for(let i=0;i<4+k*2;i++){
      const h=.062*i+.047
      const stack=new Frame(shelf,[k?.496:.603,h,.036],r(-.083,.143))
      stack.box([0,0,0],[.463,.059,.346],i%3?dirty:blue)
      stack.box([0,.017,0],[.477,.027,.358],satin)
    }
  }
}
const selections=['proofbow','proofplane','proofgulls','proofsteeple','proof39','proof40','proof41']
function line(f,a,b,start,length,count,droop,flipped=false){
  const r=random(812994+start*273)
  f.cable(a,b,droop,.007,steel,24)
  for(const end of [a,b])f.tube(add(end,Y,-.061),add(end,Y,.049),.044,brass,9,.023,true)
  for(let j=0;j<count;j++){
    const t=(j+.53)/count
    const point=add(mix(a,b,t),Y,-4*droop*t*(1-t))
    const hanger=new Frame(f,point,(flipped?PI:0)+r(-.126,.135))
    const clip=x=>{
      hanger.box([x,.002,0],[.023,.113,.04],wood)
      hanger.box([x,-.008,0],[.031,.021,.044],chrome)
      for(const s of sides)hanger.beam([x,.016,s*.014],[x,.087,s*.026],.023,.013,wood)
    }
    if(j%5===0||j%7===2){
      for(let m=0;m<3;m++){
        const x=(m-1)*.158
        clip(x)
        strip(hanger,[x,-.026,.002],Math.floor(r(5,13)),true)
        hanger.box([x,-.053,0],[.027,.015,.029],black)
      }
    }else{
      const w=r(.73,.947)*length/count,h=w*.694
      for(const s of sides)clip(s*w*.316)
      hanger.box([0,-h*.5-.019,0],[w,h,.003],dirty)
      hanger.sign(selections[(j+start)%7],[0,-h*.5-.021,.003],w*.971,h*.963,0,'paper')
    }
  }
}

function hanging(f){
  // Two staggered lines leave the actual bench clear. The row behind
  // the screen faces the darkroom when coming back from the timer.
  line(f,[-5.572,3.281,-12.332],[5.566,3.341,-12.332],1,11.1,16,.353)
  line(f,[-5.572,2.867,-8.113],[.596,2.793,-9.688],2,6.17,9,.356,true)
  line(f,[-4.985,2.109,-14.511],[-2.694,2.3,-14.511],0,2.28,5,.127)
  board(f,[-1.192,2.856,-14.73],0,1.623,1.128)
  board(f,[-5.465,2.316,-11.488],PI/2,2.174,1.332)
  const chart=new Frame(f,[3.423,2.128,-9.792],PI)
  for(let j=-1;j<2;j++){
    const h=j*.683
    chart.box([h,0,0],[.648,.508,.056],wood)
    chart.sign('proof'+(40+j),[h,0,.03],.579,.413,0,'paper')
    chart.sign('eye'+(1+j),[h,-.382,.031],.278,.156)
    chart.box([h,-.381,0],[.294,.165,.051],brass)
  }
}
function service(f){
  const pipe=new Frame(f,[0,3.649,-14.181])
  const curve=[[-5.576,0,0],[-3.563,0,0],[2.766,0,0],[4.189,0,0]]
  for(let i=1;i<=8;i++){
    const t=i*PI/16
    curve.push([4.189+.736*Math.sin(t),0,.736*(1-Math.cos(t))])
  }
  curve.push([4.925,0,4.627])
  trim(pipe,curve,.198,frame,16)
  for(let i=-5;i<=4;i++){
    pipe.tube([i-.031,0,0],[i+.03,0,0],.212,steel,13)
    for(const s of sides)pipe.tube([i,.113,s*.157],[i,.661,s*.157],.01,chrome,6)
  }
  pipe.tube([4.925,0,4.367],[4.925,0,4.496],.264,tar,14)
  const wall=new Frame(f,[0,0,-14.69])
  for(let j=-2;j<=2;j++){
    const x=.085+.092*j
    wall.tube([x,2.371,0],[x,3.825,0],.019,steel,7)
    for(const y of [2.808,3.641])wall.tube([x,y,0],[x,y+.057,0],.027,chrome,8)
  }
  wall.box([.085,2.326,0],[.543,.44,.152],green)
  wall.box([.085,2.326,.098],[.537,.428,.066],frame)
  for(let j=-1;j<=1;j++)wall.box([.089+j*.129,2.326,.164],[.093,.143,.089],black)
  wall.cable([.271,2.14,.054],[-.738,1.316,.107],.493,.014,rubber)
  wall.cable([-.073,2.224,.092],[-2.149,2.641,.031],.655,.013,rubber)
}
export function laboratory(f,b){
  f.detail(29,()=>{
    bell(f,[-.451,2.204,-13.624],.071)
    bell(f,[-3.706,2.684,-9.581],-.81)
    bell(f,[3.668,2.403,-11.068],1.73)
    bell(f,[3.318,2.59,-8.035],.07)
    service(f)
    enlarger(b)
    wetSide(b)
    reserve(b)
    timer(b)
    trays(b)
  },true)
  f.detail(24,()=>hanging(f))
}

export function supplies(shelf){
  shelf.detail(19,()=>{
    const r=random(473121)
    for(let j=0;j<5;j++){
      const y=[.131,.712,1.293,1.871,2.443][j]
      if(j===1||j===3){
        for(let i=0;i<5;i++){
          const a=new Frame(shelf,[-.45+i*.225,y,r(-.083,.127)],r(-.313,.251))
          reagent(a,[0,0,0],i+2*j,r(1.125,1.599))
        }
      }else{
        shelf.prop('cardboard_box_01',[-.291,y,.006],r(-.156,.148),.964)
        const parcel=new Frame(shelf,[.238,y,.036],r(-.143,.174))
        for(let i=0;i<3+j;i++){
          parcel.box([0,.031+i*.062,0],[.481,.061,.341],j?green:dirty)
          parcel.box([0,.047+i*.062,0],[.493,.031,.357],dark)
        }
      }
    }
  },true)
}
