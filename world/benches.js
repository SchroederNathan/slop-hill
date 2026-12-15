// Mechanical pieces shared by the clinic's chart reader and the last
// municipal patchboard. Local z=0 is the face of the casting.
import {mat,finishes,X,Y,Z,TAU,add,random,District} from './build.js'
import {Frame} from './frame.js'
import {rim,loft,turn,trim,cap} from './form.js'

const metal=(tint,layer=finishes.COAT)=>({...mat('plate',tint,.296),layer})
const ox=metal(0x476462),black=metal(0x2d2924,finishes.BAKELITE)
const brass=metal(0xc3954a,finishes.BRASS),silver=metal(0xc2bdb2,finishes.NICKEL)
const bone=metal(0xdad0ad,finishes.TIN),red=metal(0x922a19)
const lettering=mat('grime',0x161613,.113),oak=mat('boards',0x6f4227,.756)
const ebon=mat('grime',0x38352d,.416)
const toggle=mat('iron',0x594632,.287)
const sides=[-1,1]
function register(local,id){
  const f=local.toWorld([0,0,0])
  ;(f.w.benches??={})[id]={p:f.p,yaw:f.yaw}
  return f
}

function casting(f,where,width,height,depth,radius,paint=ox){
  const edge=(q,z)=>rim(width-2*q,height-2*q,radius-q,6).map(([x,y])=>[where[0]+x,where[1]+y,where[2]+z])
  const t=radius*.477
  const rows=[edge(t,-depth),edge(0,t-depth),edge(0,-t),edge(.183*t,-t*.374),edge(t,0)]
  loft(f,rows,paint,{closed:true,span:.462})
  cap(f,where,rows.at(-1),paint,Z)
  cap(f,add(where,Z,-depth),rows[0].reverse(),paint,[0,0,-1])
  return rows.at(-1)
}
function button(f,point,diameter,height,m){
  const r=diameter*.5
  const rings=turn(f,point,Z,[[r,0],[r,height*.78],[r*.893,height*.972],[r*.71,height]],m,18)
  cap(f,add(point,Z,height),rings.at(-1),m,Z)
}
function bolts(f,width,height,z,seed){
  const r=random(seed)
  for(const sx of sides)for(const sy of sides){
    const p=[sx*width*.5,sy*height*.5,z],a=r(0,TAU)
    button(f,p,.0148,.0053,silver)
    f.cuboid(add(p,Z,.00533),[[Math.cos(a),Math.sin(a),0],[-Math.sin(a),Math.cos(a),0],Z],[.012,.00176,.0002],lettering)
  }
}

export const windowSize=[.507,.249],windowAt=[-.126,.003,.0224],dialAt=[.267,-.012,.012]
export function polygraph(local){
  const f=register(local,1)
  f.signal(1,[-.121,.035,.086],2**35)
  f.wirelight([-.196,.291,.265],1)
  casting(f,[0,0,0],.887,.522,.377,.047)
  casting(f,[0,0,.007],.824,.46,.016,.026,black)
  for(const s of sides){
    for(const z of [-.067,-.298]){
      const foot=[s*.347,-.308,z]
      f.tube(foot,add(foot,Y,.059),.029,black,12,.023,true)
    }
    const x=s*.372
    f.tube([x,.239,-.151],[x,.337,-.151],.017,silver,12)
    f.tube([x,.322,-.151],[x,.354,-.151],.026,brass,12,.026,true)
  }
  f.tube([-.372,.339,-.151],[.372,.339,-.151],.019,silver,16)
  f.tube([-.25,.339,-.151],[.25,.339,-.151],.028,black,22,.028,true)
  f.box([-.126,0,.011],[.579,.335,.011],ox)
  f.box([-.126,.003,.016],[.527,.268,.009],ebon)
  f.box([.266,0,.01],[.247,.422,.007],toggle)
  f.detail(11,()=>{
    const roller=[[-.39,.161,.043],[-.39,-.156,.043]]
    for(const a of roller){
      const b=add(a,X,.529)
      f.tube(a,b,.026,silver,28,.026,true)
      for(const s of sides){
        const p=s<0?a:b
        f.tube(add(p,X,-.009),add(p,X,.009),.033,brass,24,.033,true)
        f.tube(add(p,X,-.013),add(p,X,.013),.016,black,24,.016,true)
      }
      f.tube(add(a,X,.017),add(b,X,-.017),.027,bone,36,.027,true)
    }
    for(let i=0;i<17;i++){
      const y=.118-.0143*i
      for(const x of [-.394,.142])f.box([x,y,.024],[.0115,.0063,.004],silver)
    }
    for(let i=0;i<46;i++){
      const x=.113-i*.0107
      f.box([x,.128,.024],[.005,.008,.004],lettering)
    }
    for(const s of sides){
      f.tube([.268+s*.063,-.171,.011],[.268+s*.063,-.171,.031],.024,brass,18,.023,true)
      button(f,[.268+s*.063,-.171,.031],.032,.017,s>0?red:bone)
    }
    const d=new Frame(f,[-.126,0,0])
    bolts(d,.559,.239,.017,52)
    bolts(f,.782,.413,.007,33)
    const r=random(228)
    for(let i=0;i<18;i++){
      f.box([.4436,r(-.022,.022),-.066-i*.013],[.0023,.212,.006],lettering)
    }
    for(let i=0;i<37;i++){
      const x=-.251+i*.014
      f.box([x,.261,-.24],[.008,.001,.102],lettering)
    }
    f.cable([.416,.04,-.255],[.837,-.367,-.251],.14,.0065,black,17)
    f.cable([.837,-.367,-.251],[.831,-.376,.212],.356,.0065,black,17)
  })
}

export const outlets=[-.278,0,.278]
export const ferrules=[0xa13e23,0x42685a,0xe2ae4f]
export const jack=n=>(n-3.5)*.144
export const topY=.047
export const pickupY=-.273
export const restY=-.146
function socket(f,p,r,pin){
  turn(f,p,Z,[[r*1.34,0],[r*1.39,.006],[r*1.34,.012],[r*1.14,.013],[r*1.11,.008]],black,28)
  turn(f,p,Z,[[r*1.1,.008],[r*1.08,.019],[r*.967,.023],[r*.742,.023],[r*.626,.017],[r*.6,.006]],brass,32)
  button(f,p,1.217*r,.009,lettering)
  if(pin)button(f,add(p,Z,.008),r*.93,.012,silver)
}
export function manualBoard(local){
  const f=register(local,15)
  f.signal(15,[0,.024,.087],2**1+2**14+2**27)
  f.wirelight([.11,.337,.486],15)
  casting(f,[0,0,-.044],1.444,.862,.341,.041,oak)
  casting(f,[0,0,-.023],1.342,.772,.036,.026,black)
  casting(f,[0,0,0],1.286,.727,.051,.018,ox)
  for(const s of sides){
    const x=.683*s
    f.box([x,.008,-.048],[.073,.902,.104],oak)
    for(const y of [-.379,.376])f.box([x,y,-.042],[.078,.051,.118],brass)
    f.tube([x,-.481,-.146],[x,.391,-.146],.021,toggle,10)
    f.box([x,-.47,-.146],[.127,.028,.263],oak)
    f.box([0,.394*s,-.054],[1.398,.057,.079],oak)
    f.box([0,.365*s,-.022],[1.33,.005,.028],brass)
  }
  f.box([0,.12,.008],[1.206,.356,.021],ebon)
  f.box([0,-.198,.007],[1.214,.261,.019],black)
  for(let i=0;i<8;i++){
    const x=jack(i)
    socket(f,[x,topY,.019],.034,false)
    const p=[x,.241,.019]
    button(f,p,.047,.012,toggle)
    button(f,add(p,Z,.012),.036,.006,black)
    if(i!==7)f.box([x+.072,.117,.023],[.0026,.279,.008],toggle)
  }
  for(let k=0;k<3;k++){
    const x=outlets[k]
    socket(f,[x,restY,.016],.024,false)
    socket(f,[x,pickupY,.016],.026,true)
    button(f,[x,pickupY,.028],.041,.042,metal(ferrules[k]))
  }
  f.detail(16,()=>{
    bolts(f,1.214,.674,0,95)
    for(const s of sides){
      for(let i=0;i<10;i++)f.box([s*.488,-.129-i*.016,.02],[.116,.007,.005],lettering)
      button(f,[s*.539,-.305,.018],.027,.006,silver)
      for(let i=0;i<3;i++)f.cable([s*(.466+.071*i),.313,-.299],[s*.814,2.227+i*.139,-.397],.118+i*.1,.007,ebon,13)
    }
    const hood=[[-.542,.382,.021],[-.538,.46,.028],[-.342,.478,.101],[0,.478,.186],[.38,.478,.11],[.549,.459,.043],[.559,.38,.021]]
    trim(f,hood,.009,brass,8)
    f.box([0,.443,.118],[.837,.042,.224],ox)
    f.box([0,.426,.111],[.756,.018,.093],bone)
    f.box([0,.394,.223],[.837,.079,.014],ox)
  })
}
export function plug(k){
  const f=new District(),o=[0,0,0]
  const sleeve=metal(ferrules[k])
  const shape=turn(f,o,Z,[[.015,.009],[.019,.018],[.021,.026],[.022,.044],[.019,.048],[.018,.106],[.012,.121]],sleeve,32)
  cap(f,[0,0,.121],shape.at(-1),sleeve,Z)
  turn(f,o,Z,[[.015,-.021],[.016,.033],[.023,.041],[.023,.046],[.02,.049]],brass,28)
  for(let j=0;j<7;j++){
    const h=.114+j*.006
    turn(f,o,Z,[[.014,h],[.013,h+.005],[.016,h+.006]],black,16)
  }
  for(let j=0;j<24;j++){
    const a=j*TAU/24
    const p=[.018*Math.cos(a),.018*Math.sin(a),.054]
    f.tube(p,add(p,Z,.047),.0016,sleeve,6)
  }
  return f.finish()
}
