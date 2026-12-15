// Merchant fronts on the outlying blocks. The centre door and each piece
// of print use the actual bay spacing of the building they hang on.
import {mat,M,steel,tar,PI,random,Y,add} from './build.js'
import {cream,green,red,dirty,dark,frame} from './objects.js'
import {shingle} from './lettering.js'
import {lens} from './receivers.js'
const brass=mat('rust',0xd49151,.736)
const blue=mat('grime',0x253754,.958)
const slate=mat('plate',0x526068,1.48)
const stencil=mat('grime',0x706b58,.942)
const bayTrim=[cream,green,dark,slate,dirty,blue,stencil,frame]
const projecting=new Set([3,6,7,10,12,13,17,18,19,23])
const canvas=new Map([[3,green],[7,green],[10,red],[13,red],[16,blue],[19,red],[21,blue]])
const access=new Map([[3,4],[7,3],[10,2],[11,1],[13,0],[15,4],[17,5],[19,4],[21,3]])

function fabric(f,x,w,colour,seed){
  const strips=2*Math.round(w/.55)+1
  const tilt=(seed-.5)*.193
  const skin=(u,t)=>[x+(u-.5)*w,3.472-(.589+tilt*u)*t-.086*Math.sin(t*PI)+.022*Math.cos(u*strips*PI)*t,.135+1.83*t]
  const span=(i,t)=>skin(i/strips,t)
  for(let j=0;j<strips;j++){
    const m=j%2?cream:colour
    for(let i=0;i<4;i++){
      const a=i*.25,b=(i+1)*.25
      f.face(span(j,a),span(j,b),span(j+1,b),span(j+1,a),m)
    }
    for(let k=0;k<5;k++){
      const hem=(q,h)=>add(span(j+q,1),Y,-h*(.172+.093*Math.sin(q*PI)))
      const a=k*.2,b=(k+1)*.2
      if(j===2&&seed>.49&&k<3)continue
      f.face(hem(a,1),hem(b,1),hem(b,0),hem(a,0),m)
    }
  }
  const metal=seed<.5?frame:steel
  for(const side of [0,1]){
    const a=skin(side,1),b=skin(side,0),u=a[0]
    f.tube([u,2.334,.128],a,.029,metal,6)
    f.tube([u,2.777,.167],b,.037,metal,6)
    f.tube(a,b,.033,metal,6)
    f.box([u,2.41,.137],[.082,.252,.15],metal)
  }
  f.tube(skin(0,1),skin(1,1),.036,metal,7)
}

// Most of the old goosenecks are missing a bulb. A small group is
// still wired into the emergency lighting circuit on the tram line.
function hood(f,x,y,z,powered){
  f.box([x,y,z],[.173,.231,.124],tar)
  const a=[x,y,z+.043],b=[x,y+.224,z+.388],c=[x,y+.174,z+.683]
  f.tube(a,b,.022,steel,7)
  f.tube(b,c,.023,steel,7)
  f.tube(c,add(c,Y,-.099),.045,brass,7)
  f.tube(add(c,Y,-.146),add(c,Y,-.059),.172,green,9,.073,true)
  f.tube(add(c,Y,-.158),add(c,Y,-.145),.154,powered?lens():cream,9,.161,true)
  if(powered)f.light(add(c,Y,-.291),[.178,.093,.034],3.829)
}

export function trade(f,lot,span,count,k){
  const step=span/count
  const at=i=>step*(i+.5)-span*.5
  const mid=Math.floor(count*.5)
  const door=at(mid)
  const r=random(1049*lot+12911)
  const timber=bayTrim[(k+lot)%8]
  const x=count%2===0&&lot%3?door:0
  const w=Math.min(span*.74,r(6.15,8.978))
  const y=3.826,z=.294,h=.581
  f.box([x,y,z],[w+.27,h+.11,.237],timber)
  f.box([x,y,z+.123],[w+.091,h+.054,.044],tar)
  f.sign('trade'+lot,[x,y,z+.152],w,h)
  for(const side of [-1,1]){
    const a=x+side*(w*.5-.22)
    f.box([a,y,.154],[.097,.422,.29],steel)
    f.box([x,y+side*.328,.376],[w+.342,.047,.187],side===1?M.stone:timber)
    if(lot%3!==0){
      const powered=[3,7,11,13,17,19,23].includes(lot)&&(lot===17||lot===13||side===1)
      hood(f,x+side*w*.311,4.234,.277,powered)
    }
  }
  if(projecting.has(lot)){
    const height=r(4.023,5.366)
    shingle(f,'blade'+lot,(k%2?1:-1)*(span*.5-.674),4.116+height*.5,height*.234,height)
  }
  if(lot!==18&&lot%4!==1)f.sign('bill'+lot%8,[door-.082,1.346,.297],.321,.432,0,'paper',0,r(-.137,.083))
  if(lot!==18&&lot%2===0){
    f.tube([door+.573,1.076,.329],[door+.616,1.099,.529],.023,brass,7)
    f.tube([door+.298,1.109,.532],[door+.649,1.109,.53],.036,brass,8)
  }
  f.detail(67,()=>{
    for(let i=0;i<count;i++){
      if(i===mid||lot===18&&Math.abs(i-mid)<=1)continue
      const a=at(i)
      for(let side of [-1,1]){
        f.box([a+side*step*.381,2.017,.111],[.093,2.037,.145],timber)
        f.box([a+side*step*.355,2.041,.103],[.03,1.963,.065],tar)
        f.box([a,2.002+side*.962,.102],[step*.739,.074,.089],timber)
      }
      const s=step*.772
      f.box([a,2.064,.121],[s,.058,.082],timber)
      f.box([a,2.023,.141],[.067,1.979,.083],timber)
      if(i%3===lot%3)f.box([a,.478,.082],[s,.511,.071],timber)
    }
  })
  if(access.has(lot)){
    const a=at(lot%2?0:count-1)
    f.box([a,.517,.168],[.819,.546,.068],slate)
    f.sign('special'+access.get(lot),[a,.517,.206],.775,.486)
  }
  if(lot%3===1){
    const u=at(1)
    f.box([u,.464,.139],[1.073,.587,.096],M.boards)
    for(let i=0;i<3;i++)f.sign('bill'+(lot+i)%8,[u-.326+.329*i,.47,.191+.003*i],.311,.452,0,'paper',0,r(-.08,.14))
  }
}

export function shade(f,lot,x,step,i){
  if(!canvas.has(lot))return false
  const seed=random(3167*lot+683*i)
  fabric(f,x,step+.048,canvas.get(lot),seed())
  return true
}

// Leave a blank end wall directly above some newer loading bays. The paint
// has survived under later signs where it was sheltered from the onshore wind.
const adverts=new Map([[5, [3,1]],[6,[2,3]],[9,[2,0]],[16,[3,2]],[20,[3,1]],[0,[1,3]],
  [12,[3,0]],[3,[3,2]],[10,[2,1]],[14,[1,0]],[22,[2,3]]])
export function oldPaint(f,lot,side,span,stories){
  const spec=adverts.get(lot)
  if(!spec||side!==spec[0])return false
  const width=Math.min(14.936,span-3.189)
  const height=width*.342
  const y=4.482+Math.min(stories,2)*1.587
  f.sign('ghost'+spec[1],[0,y,.039],width,height,0,'paint')
  for(const x of [-width*.52,width*.52]){
    f.box([x,y,.067],[.138,5.41,.129],stencil)
    f.box([x,y-.93,.158],[.167,.386,.229],steel)
    f.tube([x,y+2.55,.101],[x,y+2.55,.666],.034,steel,7)
    f.box([x,y+2.598,.621],[.621,.15,.327],M.plate)
  }
  f.cable([-width*.52,y+2.571,.229],[width*.52,y+2.553,.229],.663,.023,tar,11)
  return true
}

export function shutter(f,x,width,k,lot){
  const paint=bayTrim[k%8]
  f.box([x,1.729,.056],[width,3.477,.109],tar)
  f.box([x,1.741,.124],[width-.122,3.329,.048],paint)
  f.box([x,3.452,.221],[width+.276,.319,.448],slate)
  f.box([x,.079,.166],[width,.17,.242],dark)
  for(const s of [-1,1]){
    const u=x+s*(width*.5-.052)
    f.box([u,1.753,.192],[.116,3.391,.176],steel)
    f.box([u,.42,.237],[.165,.789,.142],M.iron)
  }
  f.detail(71,()=>{
    for(let j=0;j<27;j++){
      const y=.187+.115*j
      const miss=k%4===2&&j<7
      if(!miss){
        f.box([x,y,.158],[width-.159,.016,.029],slate)
        continue
      }
      const a=[x-width*.5+.111,y,.161],b=[x+.51,y+.02,.337-.017*j],c=[x+width*.5-.11,y,.153]
      f.beam(a,b,.026,.033,steel)
      f.beam(b,c,.026,.033,steel)
    }
    for(const s of [-1,1]){
      f.box([x+s*.134,.479,.183],[.046,.113,.064],brass)
    }
    f.box([x,.531,.231],[.29,.024,.035],steel)
    f.sign('stripe',[x,3.443,.45],width*.674,.204,0,'paint')
    f.sign('bill'+(k+5)%8,[x+.196,1.587,.184],.351,.446,0,'paper',0,.083)
    const tag=({5:'gone',9:'safe',16:'back',20:'signal',22:'quiet',14:'count',3:'flood'})[lot]
    if(tag&&k%2===0)f.sign(tag,[x,2.441,.196],width*.811,.459,0,'paint',0,-.038)
  })
}
