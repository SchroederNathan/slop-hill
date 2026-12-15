import {PI,TAU,X,Y,Z,add,scale,mat,finishes,M,mix} from './build.js'
import {loft,trim,turn,cap,rim} from './form.js'
import {axles} from './coachwork.js'

const chrome=t=>({...mat('grime',t,.44),layer:finishes.NICKEL})
const bright=chrome(0xb8b7a7),smoke=chrome(0x626056),edge=chrome(0x928976)
const trimBlack=mat('cement',0x292827,.68),well=mat('iron',0x211d17,.58)
const rubber=mat('plate',0x332c25,.926)
const lamp={...mat('grime',0xcfc8ad,.43),layer:49}
const red={...lamp,t:[172,29,15]},indicator={...lamp,t:[226,99,21]}
const prism={...lamp,layer:finishes.PRISM}
const sides=[-1,1]
const sq=x=>x*x

function hub(f,a,z,tier,capOn){
  const p=[a*.787,.293,z],normal=scale(X,a)
  const at=(r,t,h)=>[a*(.787+h),p[1]+r*Math.cos(t),z+r*Math.sin(t)]
  f.tube(add(p,normal,-.061),add(p,normal,.064),.202,well,tier===2?12:22,.18,true)
  if(tier===2)return
  // A rolled lip, a recessed black ring, pressed vent holes and a hub cap.
  const n=tier?17:32
  turn(f,p,normal,[[.188,.029],[.19,.077],[.187,.093],[.182,.098],[.175,.095],[.168,.071]],edge,n)
  const plate=turn(f,p,normal,[[.168,.051],[.163,.083],[.145,.09],[.104,.081],[.091,.081]],smoke,n)
  cap(f,add(p,normal,.077),plate.at(-1),smoke,normal)
  if(capOn){
    const bonnet=turn(f,p,normal,[[.128,.087],[.123,.102],[.099,.109],[.087,.11],[.074,.127],[.042,.136]],bright,n)
    cap(f,add(p,normal,.141),bonnet.at(-1),edge,normal)
  }else{
    f.tube(add(p,normal,.07),add(p,normal,.126),.046,edge,14,.036,true)
  }
  if(tier)return
  for(let j=0;j<13;j++){
    const t=j*TAU/13
    const voidAt=at(.138,t,.09)
    const ring=turn(f,voidAt,normal,[[.023,0],[.02,.004],[.016,.003]],smoke,9)
    cap(f,add(voidAt,normal,.002),ring.at(-1),well,normal)
  }
  if(!capOn)for(let j=0;j<5;j++){
    const b=at(.064,j*TAU/5,.083)
    f.tube(b,add(b,normal,.019),.012,edge,6,.011,true)
    f.tube(b,add(b,normal,.024),.006,M.iron,7,.006,true)
  }
}

function buffer(f,s,broken,tier){
  const z=s===1?2.182:2.232
  const path=[[-.876,-.227,-1,0],[-.901,-.087,-1,.07],[-.9,-.003,-.92,.31],
    [-.881,.067,-.692,.72],[-.838,.105,-.36,.934],[-.732,.135,-.15,.985],
    [-.498,.16,-.058,1],[-.273,.164,-.01,1]]
  const cross=[[-.06,-.092],[.019,-.091],[.043,-.073],[.048,-.037],
    [.059,-.023],[.061,.014],[.044,.029],[.04,.059],[.034,.074],[.016,.081],[-.087,.079]]
  const sections=[...path,[0,.165,0,1],...path.slice().reverse().map(([x,z,a,b])=>[-x,z,-a,b])]
  const bend=x=>broken&&s===1?.101*Math.exp(-sq((x-.763)/.207)):0
  const rows=sections.map(([x,u,a,b])=>cross.map(([d,y])=>[
    x+a*d,.358+y-bend(x),s*(z+u+b*d-bend(x)*.51)]))
  loft(f,rows,[rubber,edge,edge,trimBlack,trimBlack,trimBlack,edge,bright,bright,edge],{fold:[1,3,4,6,7,9]})
  for(const row of [rows[0],rows.at(-1)])cap(f,mix(row[0],row[7],.44),row,smoke,scale(Z,-s))
  const c=[0,.357,s*(z+.234)]
  f.box(c,[.456,.18,.019],trimBlack)
  if(tier===2)return
  for(const a of sides){
    f.box([a*.531,.358-bend(a*.531),s*(z+.173)],[.071,.196,.127],trimBlack)
    const bolt=[a*.183,.414,s*(z+.244)]
    f.tube(bolt,add(bolt,Z,s*.009),.009,edge,7,.008,true)
    const toe=[a*.643,.365-bend(a*.643),s*(z+.218-bend(a*.643)*.51)]
    f.tube(toe,add(toe,Z,s*.009),.017,bright,12,.014,true)
  }
}

// Give the headlamps a reflector, fluted pressed-glass face and double ring.
// Missing units retain just the rusty bowl and a hanging insulated lead.
function headlamp(f,p,r,tier,smashed){
  const n=[28,16,10][tier]
  const ring=(profile,m)=>turn(f,p,Z,profile.map(([a,z])=>[a*r,z*r]),m,n)
  ring([[1.07,-.492],[1.086,-.08],[1.045,.053],[.971,.092],[.938,.021]],smashed?rubber:bright)
  if(smashed){
    const bowl=ring([[.335,-.568],[.543,-.463],[.87,-.179],[.963,.041]],well)
    cap(f,add(p,Z,-.051),bowl[0],well,Z)
    if(!tier){
      const path=[[.004,-.021,-.037],[-.018,-.047,-.012],[-.049,-.065,.02],
        [-.01,-.119,.064],[.035,-.093,.032],[.019,-.051,-.008]]
      trim(f,path.map(q=>add(p,q,1)),.004,mat('plate',0x753326),6)
    }
    return
  }
  const face=ring([[.951,.005],[.916,.103],[.804,.166],[.587,.22],[.264,.258]],prism)
  cap(f,add(p,Z,.263*r),face.at(-1),prism,Z)
  if(!tier){
    for(let j=0;j<3;j++){
      const t=TAU*j/3+.24
      const at=add(p,[Math.cos(t),Math.sin(t),.091],r)
      f.tube(at,add(at,Z,.003),.004,smoke,6,.004,true)
    }
  }
}

function lightBar(f,p,width,height,m,tier,s){
  const n=tier===2?1:3
  const around=(u,v,z)=>rim(width+u,height+v,Math.min((height+v)*.39,.022),n).map(([x,y])=>
    [p[0]+x,p[1]+y,p[2]+s*(z-.049*sq(x/width))])
  loft(f,[around(.014,.014,-.028),around(.016,.016,.001),around(.008,.008,.005)],smoke,{closed:true})
  const face=around(-.011,-.009,.021)
  loft(f,[around(0,0,.003),face],m,{closed:true})
  cap(f,add(p,Z,.024*s),face,m,Z)
}

function grille(f,style,tier){
  const wagon=style%2===1
  const w=wagon?.784:.936,h=.232,z=2.274
  const grid=(a,b,d)=>rim(w+a,h+b,.039,tier?2:5).map(([x,y])=>[x,.575+y,z+d-.037*sq(x)])
  const corners=grid(-.038,-.034,0)
  loft(f,[grid(.024,.023,-.042),grid(.017,.018,.004),grid(0,0,.017),grid(-.021,-.021,.016),corners],
    wagon?smoke:bright,{closed:true})
  cap(f,[0,.575,z-.008],corners,well,Z)
  if(tier===2)return
  const count=wagon?23:10
  for(let i=0;i<count;i++){
    const x=(w-.061)*(i/(count-1)-.5)
    f.box([x,.575,z-.007-.037*sq(x)],[wagon?.008:.006,h-.043,.02],wagon?smoke:rubber)
  }
  for(let j=-3;j<=3;j++){
    const path=sides.map(a=>[a*(w*.5-.019),.575+j*.028,z+.006-.037*sq(w/2)])
    const mid=[0,path[0][1],z+.006]
    for(const end of path)f.beam(mid,end,.008,.012,wagon?smoke:edge,Y)
  }
  const p=[0,.574,z+.018]
  f.tube(p,add(p,Z,.019),.049,bright,20,.047,true)
  f.tube(add(p,Z,.019),add(p,Z,.022),.041,well,20,.041,true)
  for(const s of sides){
    f.beam([0,.55,z+.044],[s*.023,.591,z+.044],.008,.006,bright)
    f.beam([0,.591,z+.044],[s*.033,.561,z+.044],.008,.006,bright)
  }
}

export function fittings(f,m,style,tier){
  const wagon=style%2===1,broken=style>1
  for(const a of sides){
    for(const z of axles)hub(f,a,z,tier,!broken||z>0&&a===-1)
    buffer(f,a,broken,tier)
    const z=a===1?2.175:-2.219
    f.box([0,.466,z],[1.631,.47,.097],m)
    f.box([0,.563,z+.052*a],[1.589,.264,.042],a===1?trimBlack:m)
    f.box([0,.231,z],[1.403,.121,.077],rubber)
    if(wagon){
      for(let k=0;k<2;k++)headlamp(f,[a*(.502+.182*k),.587,2.298-.022*k],.082,tier,
        broken&&a===1&&k===1)
    }else{
      headlamp(f,[a*.62,.567,2.288],.109,tier,broken&&a<0)
    }
    lightBar(f,[a*.778,.55,2.244],.076,.122,indicator,tier,1)
    lightBar(f,[a*.602,.566,-2.311],.301,.141,red,tier,-1)
    lightBar(f,[a*.788,.565,-2.318],.06,.135,indicator,tier,-1)
    if(tier<2){
      lightBar(f,[a*.398,.566,-2.313],.082,.134,lamp,tier,-1)
      f.box([a*.546,.566,-2.343],[.008,.142,.011],smoke)
      f.box([a*.66,.566,-2.343],[.008,.142,.011],smoke)
    }
  }
  grille(f,style,tier)
  const pipe=[-.538,.171,-2.016]
  const edge=turn(f,pipe,[0,0,-1],[[.041,0],[.041,.369],[.045,.411],[.035,.412]],smoke,12)
  cap(f,[-.538,.171,-2.418],edge.at(-1),well,scale(Z,-1))
  if(tier===2)return
  f.box([0,.647,-2.321],[.16,.021,.049],bright)
  f.tube([0,.581,-2.303],[0,.581,-2.323],.017,bright,10,.017,true)
  if(!tier)for(let i=0;i<9;i++)
    f.box([-.383+.094*i,.182,2.199],[.076,.022,.009],well)
}
