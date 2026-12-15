// The things that were still on the tables when the ferry siren sounded.
import {mat,scale,finishes,Y,Z,PI,random} from './build.js'
import {Frame} from './frame.js'
import {turn,cap,trim,rim,loft} from './form.js'
import {saucer,mug} from './tableware.js'

const finish=(name,c,layer)=>({...mat(name,c,.312),layer})
const silver=finish('plate',0xbac4bd,finishes.NICKEL)
const red=finish('grime',0x9b281a,finishes.TIN)
const black=finish('plate',0x2b2a25,finishes.BAKELITE)
const brass=finish('plate',0xb48343,finishes.BRASS)
const paper=mat('grime',0xefdfba,.198)
const dark=mat('plate',0x27241f,.375)
const seal=mat('grime',0x2a462b,.277)
const origin=[0,0,0]
const sides=[-1,1]

function spoon(f,p,yaw){
  const g=new Frame(f,p,yaw)
  // The bowl and handle are one continuous dished stamping.
  const outline=[[-.086,.002,.004,0],[-.082,.009,.003,.001],[-.063,.011,.002,.002],[-.041,.009,.002,.002],
    [.024,.004,.012,.001],[.036,.007,.01,.002],[.047,.016,.004,.007],[.063,.021,.001,.012],
    [.074,.019,.003,.01],[.087,.012,.008,.006],[.091,.004,.014,.001]]
  const rows=outline.map(([z,w,y,h])=>Array.from({length:9},(_,i)=>{
    const x=(4-i)/4
    return [x*w,y+h*x*x,z]
  }))
  loft(g,rows,silver,{span:.115})
  trim(g,[...rows.map(row=>row[0]),...rows.map(row=>row.at(-1)).reverse()],.0009,silver,5,true)
}
function serviette(f,p,yaw,k){
  const g=new Frame(f,p,yaw)
  const rng=random(727+k)
  for(let j=0;j<3;j++){
    const s=new Frame(g,[j*.001,.001+.0007*j,0],rng(-.019,.021))
    const rows=Array.from({length:9},(_,i)=>Array.from({length:7},(_,u)=>{
      const x=.021*(3-u),z=.027*(i-4)
      const high=u/6
      const crinkle=.003*Math.sin(z*52+x*137)*high**2+.018*(u/6)**4*(i/8)**4
      return [x,crinkle+.002,z]
    }))
    loft(s,rows,paper,{span:.21})
  }
  if(k!==3)spoon(g,[.009,.005,.006],.16)
}
function dispenser(f,x,z,yaw){
  const g=new Frame(f,[x,.798,z],yaw)
  const rows=[[-.082,.025],[-.075,.006],[-.068,0],[.057,0],[.064,.004],[.069,.012]]
    .map(([z,d])=>rim(.216-d,.212-d,.026-d*.5).map(([x,y])=>[x,y+.113,z]))
  loft(g,rows,silver,{closed:true,span:.32})
  cap(g,[0,.113,.069],rows.at(-1),silver,Z)
  cap(g,[0,.113,-.082],rows[0].reverse(),silver,scale(Z,-1))
  trim(g,rows[1],.0032,black,6,true,Z)
  const slot=rim(.162,.086,.029).map(([x,y])=>[x,y+.121,.071])
  cap(g,[0,.121,.071],slot,dark,Z)
  trim(g,slot,.0042,black,6,true,Z)
  g.box([0,.118,.072],[.129,.058,.004],paper)
  for(const side of sides){
    g.tube([side*.094,.114,.069],[side*.094,.114,.073],.006,black,7,.005,true)
    for(const d of sides)g.tube([side*.073,.012,d*.051],[side*.073,0,d*.051],.012,black,7)
  }
  for(const y of [.044,.185,.194])g.tube([-.072,y,.07],[.072,y,.07],.0022,red,6)
  const fold=[[.133,.073],[.125,.086],[.121,.102],[.107,.127],[.083,.141],[.038,.144]]
    .map(([y,z],j)=>Array.from({length:11},(_,i)=>{
      const wave=Math.sin(i*1.531+j*.287)
      return [(i-5)*.0125,y+.002*wave*j+.00042*i*j,z+(.0015+.001*j)*wave]
    }))
  loft(g,fold,paper,{span:.263})
}

export function settings(f,k){
  if(k!==2)dispenser(f,.164,-.665,.063-k*.146)
  if(k!==1)serviette(f,[-.245,.798,-.254],k===3?.23:1.387,k)
  if(k===2)spoon(f,[.255,.799,.002],-1.735)
  if(k===3){
    saucer(f,[.151,.798,-.498],.88,true)
    mug(f,[-.217,.798,-.521],seal)
  }
}

function urn(w,x){
  const f=new Frame(w,[x,1.201,-6.557])
  const outline=[[.151,0],[.185,.004],[.19,.021],[.188,.037],[.172,.054],[.143,.057],
    [.139,.084],[.164,.096],[.173,.134],[.175,.161],[.175,.571],[.183,.615],
    [.192,.622],[.194,.634],[.181,.646],[.174,.668],[.117,.723],[.036,.736],[.029,.749]]
  turn(f,origin,Y,outline,(i,j)=>[2,5,11,14].includes(j)?black:j===10?brass:silver,32)
  f.tube([0,.733,0],[0,.771,0],.029,black,12,.022,true)
  f.tube([0,.765,0],[0,.79,0],.036,black,16,.038,true)
  for(const s of sides){
    trim(f,[[s*.151,.481,0],[s*.203,.481,0],[s*.209,.498,0],[s*.209,.57,0],[s*.197,.589,0],[s*.156,.589,0]],.012,black,8)
    f.tube([s*.136,.179,.111],[s*.136,.579,.111],.009,brass,9)
    for(const y of [.184,.571])f.tube([s*.136,y,.08],[s*.136,y,.132],.013,black,8,.019,true)
  }
  turn(f,[0,.221,.159],Z,[[.044,0],[.042,.023],[.028,.029],[.021,.034],[.019,.12]],brass,18)
  f.tube([0,.159,.272],[0,.255,.272],.019,silver,12,.022,true)
  f.tube([0,.239,.272],[0,.309,.272],.007,black,8,.01,true)
  f.tube([-.036,.3,.272],[.036,.3,.272],.011,red,10,.011,true)
  f.sign('cafe',[0,.469,.18],.121,.077)
}

export function pass(w){
  w.detail(24,()=>{
    for(const x of [-6.167,-5.713])urn(w,x)
    const r=random(2653)
    for(const x of [-6.174,-4.616,-1.427,1.004]){
      spoon(w,[x-r(.065,.102),1.235,-4.43],r(-.24,.36))
    }
    // A stacked order rail under the heat shelf.
    const x=-2.148
    w.tube([x-1.8,2.116,-6.972],[x+1.8,2.116,-6.972],.019,silver,9)
    let sequence=0
    for(let i=0;i<14;i++){
      const u=x-1.591+i*.24
      if(i===2||i===7||i===9)continue
      const y=r(1.969,2.041)
      w.sign('check'+sequence++,[u,y,-6.952],r(.151,.187),2*(2.134-y),0,'paper',-.071,r(-.109,.109))
      w.box([u,2.134,-6.94],[.04,.053,.021],black)
    }
    for(const u of [x-1.77,x,x+1.77])w.tube([u,2.116,-6.972],[u,2.228,-7.113],.015,black,8)
  },true)
  w.prop('CashRegister_01',[.081,1.233,-4.716],PI+.19,.893)
  w.prop('can_rusted',[-5.178,1.233,-4.897],.148,.837)
}

