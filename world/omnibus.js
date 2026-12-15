// A late-forties transit coach in measured sections. Positive Z points to
// the destination blind. The island between the stairwells carries the axle.
import {mat,X,Y,Z,PI,TAU,add,rot,plus,scale,mix,finishes,glass,steel} from './build.js'
import {Frame,steps} from './frame.js'
import {loft,cap,rim,turn,trim} from './form.js'
import {rubber,cream,red} from './objects.js'
import {paint,sections} from './flight.js'

export const bus=[40.232,.001,82.128],direction=-1.236
export const busPoint=p=>plus(bus,rot(p,direction))
export const platform=.794
export const rearExit=-1.592,frontExit=4.441
export const wheels=[-3.687,2.512]
export const teal=paint(0x1d5855),ivory=paint(0xe3d6b5)
export const bright={...mat('grime',0x92938a),layer:finishes.NICKEL}
export const rail=mat('plate',0xa3a48a,.673)
const trimRed=paint(0xa04527),black=mat('grime',0x221f1c,.766)
const belt=mat('plate',0x39413a,.918)
const rubberFloor=mat('grime',0x5b584d,.629)
const half=1.402,length=5.47,base=.368
const sides=[-1,1]
const post=(s,x=0)=>s*(half+x)
const bodySpans=[[-length,rearExit-.767],[rearExit+.767,frontExit-.767],[frontExit+.767,length]]

function chassis(f){
  // The clear street is visible beneath the running boards. Collision
  // under the chassis is continuous except at the two stair cut-outs.
  f.box([-.521,platform-.15,0],[1.722,.3,2*length],rubberFloor,true,0,6.55)
  f.obstacle([-.521,.233,0],[1.72,.515,2*length],black)
  for(const [a,b] of bodySpans){
    f.box([.862,platform-.156,(a+b)/2],[1.049,.312,b-a],rubberFloor,true,0,6.55)
    f.obstacle([.849,.224,(a+b)/2],[1.03,.512,b-a-.073],black)
  }
  for(const z of [rearExit,frontExit]){
    const stairs=new Frame(f,[0,0,z],PI/2)
    steps(stairs,0,0,1.708,1.514,platform,4,.344,rubberFloor,[])
    for(let i=0;i<4;i++){
      const x=1.702-.344*i,h=platform*(i+1)/4
      f.box([x,h-.028,z],[.027,.059,1.466],ivory)
      for(let j=0;j<8;j++)f.box([x-.042-.032*j,h+.003,z],[.008,.006,1.414],belt)
      if(i<3)f.box([x-.329,h+.056,z],[.046,.161,1.498],teal)
    }
    for(const s of sides){
      f.box([1.702,.142,z+s*.722],[.062,.176,.042],steel)
      f.beam([1.613,.087,z+s*.694],[.582,.584,z+s*.694],.112,.065,steel,Z)
      const p=[.591,1.511,z+s*.676],q=[1.364,1.334,z+s*.689]
      f.tube(p,q,.032,bright,8)
      f.tube(add(q,Y,-.864),add(q,Y,1.386),.031,rail,8)
      f.tube(add(p,Y,-.776),add(p,Y,1.55),.027,bright,8)
      f.obstacle([.999,1.734,z+s*.687],[.845,1.96,.058],rail)
    }
  }
  for(const s of sides){
    for(const z of wheels){
      f.box([s*1.106,.933,z],[.498,.669,1.446],teal,true)
      wheel(f,s,z)
    }
    for(const a of [.433,.529])f.box([s*a,platform+.001,-.023],[.012,.008,10.77],rail)
    f.box([s*.246,.394,0],[.213,.316,length*2],black)
  }
  for(const z of wheels)f.tube([-1.179,.481,z],[1.179,.481,z],.193,steel,10)
  f.box([-.096,.48,-4.546],[1.641,.581,2.015],black)
  f.tube([-.946,.269,-4.433],[-.946,.197,-5.873],.072,steel,10,.06,true)
}
function wheel(f,s,z){
  const axis=scale(X,s)
  const p=[1.155*s,.543,z]
  const at=(x,y=0,d=0)=>add(add(add(p,axis,x),Y,y),Z,d)
  const profile=[[.306,-.176],[.423,-.177],[.498,-.147],[.537,-.114],[.566,-.067],
    [.568,.063],[.559,.093],[.541,.123],[.496,.164],[.431,.183],[.372,.166],[.325,.147]]
  turn(f,p,axis,profile,rubber,32)
  turn(f,p,axis,[[.335,.162],[.336,.183],[.321,.19],[.295,.187],[.263,.102],[.226,.102],
    [.213,.134],[.081,.134],[.078,.134]],ivory,30)
  turn(f,p,axis,[[.126,.146],[.099,.218],[.079,.239],[.048,.249],[.003,.249]],bright,20)
  f.detail(48,()=>{
    for(let k=0;k<48;k++){
      const t=TAU*k/48,r=Math.sin(t),d=Math.cos(t)
      if(k%4===0){
        const a=at(.132,.168*r,.168*d)
        f.tube(a,add(a,axis,.051),.023,rail,6,.02,true)
        const b=at(.106,.245*r,.245*d)
        f.tube(b,add(b,axis,.016),.037,black,9,.034,true)
      }
      const q=at(-.105,.556*r,.556*d),u=at(.108,.556*r,.556*d)
      f.beam(q,add(add(u,Y,d*.025),Z,-r*.025),.029,.024,black,[0,r,d])
    }
    for(let i=0;i<3;i++)turn(f,p,axis,[[.408+i*.039,.18],[.415+i*.039,.181]],black,28)
  })
}
function skirting(f,s,a,b){
  const lip=z=>{
    const r=.684,d=Math.min(...wheels.map(t=>Math.abs(t-z)))
    return d<r?.534+Math.sqrt(r*r-d*d):base
  }
  const marks=[a,b]
  for(const c of wheels){
    if(c<=a||c>=b)continue
    marks.push(c-.699,c+.699)
    for(let i=0;i<=24;i++)marks.push(c+.683*Math.cos(i*PI/24))
  }
  const rows=marks.sort((x,y)=>x-y).map(z=>[
    [post(s,-.033),lip(z),z],[post(s),1.268,z],[post(s),1.395,z],
    [post(s),1.423,z],[post(s),1.512,z],[post(s),1.681,z]])
  loft(f,rows,[teal,teal,bright,trimRed,ivory],{span:2.414,fold:[1]})
  trim(f,rows.map(v=>v[0]),.024,belt,6)
  for(let i of [2,5])trim(f,rows.map(v=>v[i]),.019,bright,5)
  const length=b-a
  f.obstacle([post(s,-.028),1.49,(a+b)/2],[.089,2.377,length],teal)
  f.box([post(s,-.073),1.208,(a+b)/2],[.044,.95,length],ivory)
  if(length>3.249)f.sign('quayTransit',[post(s,.016),1.109,(a+b)/2],1.964,.437,PI/2*s,'paint')
  for(let z=a+.338;z<b-.133;z+=1.466){
    const lo=lip(z)
    f.box([post(s,-.016),.49*(lo+1.372),z],[.043,(1.372-lo)*.959,.009],black)
    f.detail(19,()=>{
      for(let y=lo+.054;y<1.372;y+=.106)f.box([post(s,.014),y,z+.038],[.013,.016,.017],bright)
    })
  }
}

function windows(f,s,a,b){
  const n=Math.ceil((b-a)/1.253),span=(b-a)/n
  const x=post(s,-.022)
  const g=new Frame(f,[x,2.226,(a+b)*.5],s*PI/2)
  const mid=(a+b)*.5
  const m={...glass,lookout:f.lookout([post(s,.216),2.239,mid])}
  const line=.524
  for(let j=0;j<n;j++){
    const u=(j+.5-n*.5)*span
    const border=rim(span-.127,.924,.103,5)
    const edge=border.map(([x,y])=>[u+x,y,0])
    const outer=border.map(([x,y])=>[u+Math.sign(x)*Math.min(span*.5,Math.abs(x)+.068),Math.sign(y)*Math.min(line,Math.abs(y)+.068),.032])
    loft(g,[edge,outer],ivory,{closed:true})
    const hole=s===1&&mid>0&&j===1||s===-1&&j===n-2
    if(!hole)cap(g,[u,0,0],edge,m,Z)
    trim(g,edge,.021,black,6,true,Z)
    trim(g,edge.map(p=>add(p,Z,.029)),.014,bright,6,true,Z)
    g.box([u,.196,.024],[span-.081,.043,.051],rail)
    g.box([u,.178,-.023],[span-.078,.015,.047],black)
    if(hole){
      for(let i=0;i<6;i++){
        const v=(i+19)%edge.length,r=edge[v],t=edge[(v+1)%edge.length]
        g.face(r,t,[u-.277+.074*i,-.234-.118*Math.sin(i*7.3),0],null,m)
      }
    }
    g.box([u,0,-.072],[span-.041,.026,.032],bright)
    const h=[u,-.379,-.114]
    g.tube(add(h,X,-span*.5),add(h,X,span*.5),.023,rail,7)
  }
  for(let j=0;j<=n;j++){
    const u=(j-n*.5)*span
    g.box([u,0,-.022],[.087,1.129,.119],ivory)
    g.box([u,0,.037],[.029,1.106,.036],belt)
  }
  for(const h of [-.532,.56])g.box([0,h,.006],[b-a,.079,.066],ivory)
}
function folding(f,z){
  // Both pairs of leaves are folded towards the handrails, away from the
  // walkable width. A separate pair of pivots holds each rubber gasket.
  for(const side of sides){
    for(let i=0;i<2;i++){
      const t=new Frame(f,[1.178,1.668,z+side*(.653+i*.081)],side*(i?-.099:.131))
      t.box([0,-.717,0],[.359,.926,.061],teal)
      t.box([0,.983,0],[.368,.327,.064],ivory)
      for(const x of [-.167,.167])t.box([x,0,0],[.041,2.255,.07],ivory)
      t.rect([-.143,-.273,0],[.286,0,0],[0,1.087,0],glass)
      t.tube([.18,-1.164,0],[.18,1.188,0],.024,black,7)
    }
  }
  f.box([1.22,2.921,z],[.334,.251,1.433],teal)
  f.box([1.123,2.774,z],[.099,.036,.487],cream)
  f.box([1.303,.172,z],[.116,.291,1.433],belt)
}

function roof(f){
  const profile=sections(44,t=>{
    const a=t*PI
    const u=Math.cos(a),v=Math.sin(a)
    return [1.406*Math.sign(u)*Math.abs(u)**.677,2.776+.672*v**.74]
  })
  const rows=sections(16,t=>profile.map(([x,y])=>[x,y,(t-.5)*length*2]))
  loft(f,rows,ivory,{span:2.113})
  f.obstacle([0,3.286,0],[2.656,.199,length*2],ivory)
  for(let i=1;i<16;i+=2){
    const outside=rows[i]
    trim(f,outside,.019,rail,5)
    trim(f,outside.map(([x,y,z])=>[x*.963,y-.032,z]),.035,belt,7)
  }
  for(const s of sides){
    const u=post(s)
    f.tube([u,2.81,-5.494],[u,2.81,5.481],.042,bright,7)
    f.box([u*.991,2.81,0],[.08,.109,10.94],ivory)
    f.tube([u*.726,3.346,-5.309],[u*.726,3.346,5.256],.024,steel,6)
  }
  for(let z of [-3.668,.115,3.679]){
    f.box([0,3.42,z],[1.187,.168,.951],teal)
    f.box([0,3.529,z],[1.217,.072,1.023],ivory)
    for(let i=-5;i<=5;i++)f.box([.097*i,3.571,z],[.039,.034,.844],rail)
  }
  for(const s of sides){
    const p=s>0?rows.at(-1):rows[0]
    const cut=p.map(([x,y,z])=>[x*.831,2.719+.663*(y-2.776),z+s*.37])
    const lip=cut.map(([x,y,z])=>[x,2.647,z+s*.004])
    loft(f,[p,cut,lip],ivory,{span:1.972})
    const t=new Frame(f,[0,0,s*length],s<0?PI:0)
    t.box([0,2.881,.371],[s>0?1.974:.646,.494,.083],belt)
    t.sign(s>0?'lineNine':'terminus',[0,2.878,.417],s>0?1.88:.549,.388)
    for(let a of sides){
      t.tube([a*.712,3.116,.241],[a*.717,3.122,.372],.054,red,8,.049,true)
    }
  }
}

function ends(f,s){
  const front=s===1,t=new Frame(f,[0,0,length*s],front?0:PI)
  t.obstacle([0,1.622,.133],[2.636,2.562,.374],teal)
  // The apron wraps into the straight painted belt on both sides.
  const edges=[[-1.402,0],[-1.384,.142],[-1.296,.274],[-1.173,.367],
    [-.947,.451],[-.37,.487],[0,.493],[.37,.487],[.947,.451],[1.173,.367],[1.296,.274],[1.384,.142],[1.402,0]]
  const apron=edges.map(([x,z])=>[base,.488,1.312,1.398,1.427,1.512,1.568].map(y=>[x,y,z]))
  loft(t,apron,[belt,teal,teal,bright,trimRed,ivory],{fold:[0,1],span:1.314})
  const bumper=edges.map(([x,z])=>[[x*1.038,.264,z*1.309],[x*1.061,.301,z*1.351],
    [x*1.062,.448,z*1.353],[x*1.031,.479,z*1.239],[x*.988,.463,z*.989]])
  loft(t,bumper,bright,{span:.774,fold:[0,1,2,3]})
  trim(t,bumper.map(r=>mix(r[1],r[2],.5)),.021,black,6)
  t.box([0,.451,.632],[.521,.202,.104],black)
  t.sign(front?'plate3':'plate8',[0,.451,.689],.47,.178)
  const glare={...glass,lookout:t.lookout([0,2.286,.673])}
  const sweep=edges.map(([x,z])=>[[x,1.568,z],[x*.99,1.633,z+.014],[x*.989,2.623,z*.892+.014],[x*.989,2.794,z*.771]])
  loft(t,sweep,(k,i)=>k===1&&i>=2&&i<10?glare:ivory)
  for(let j of [1,2]){
    trim(t,sweep.map(r=>r[j]),.028,rubber,7)
    trim(t,sweep.map(r=>add(r[j],Z,.026)),.014,rail,6)
  }
  for(let i of [0,2,6,10,12])trim(t,sweep[i],i===6?.034:.063,ivory,7)
  for(const a of sides){
    const p=[a*1.003,.914,.428]
    const lamp=turn(t,p,Z,[[.232,-.093],[.217,.031],[.196,.116],[.182,.137],[.134,.141]],ivory,20)
    trim(t,lamp[3],.019,bright,7,true,Z)
    const lens={...mat('grime',front?0xd4d2b9:0x9c1b10),layer:front?finishes.PRISM:finishes.AIRFRAME}
    t.tube(add(p,Z,.13),add(p,Z,.16),.143,lens,20,.134,true)
    const tail=[a*1.002,1.227,.473]
    t.tube(add(tail,Z,-.103),tail,.089,rail,10,.071,true)
    t.tube(tail,add(tail,Z,.036),.068,front?trimRed:red,12,.055,true)
    if(front){
      const arm=[a*.683,1.619,.531]
      const pivot=[a*.566+.284,2.019,.552]
      t.tube(arm,pivot,.016,belt,6)
      t.beam(add(pivot,[.347,.879,-.044],-.41),add(pivot,[.347,.879,-.044],.41),.033,.041,black,Z)
      t.tube([a*1.376,2.529,.061],[a*1.786,2.392,.727],.024,bright,7)
      t.tube([a*1.369,2.131,.019],[a*1.741,2.33,.679],.023,rail,7)
      t.box([a*1.787,2.276,.733],[.207,.437,.084],bright,false,-a*.293)
    }
  }
  t.box([0,.964,.509],[1.382,.687,.081],black)
  for(let j=-5;j<=5;j++){
    const y=.966+j*.057
    t.box([0,y,.559],[1.297-.004*j*j,.026,.033],front?bright:teal)
  }
  if(front){
    t.box([0,.978,.597],[.098,.718,.057],bright)
    t.tube([0,.964,.637],[0,.964,.652],.123,teal,12,.119,true)
    t.tube([0,.964,.651],[0,.964,.661],.056,bright,12,.069,true)
  }
}

export function omnibus(w){
  const f=new Frame(w,bus,direction)
  chassis(f)
  roof(f)
  for(const s of sides){
    for(const [a,b] of s>0?bodySpans:[[-length,length]]){
      skirting(f,s,a,b)
      if(b-a>.487)windows(f,s,a,b)
      else f.box([post(s,-.042),2.109,(a+b)/2],[.084,1.384,b-a],ivory)
    }
    ends(f,s)
  }
  for(const z of [rearExit,frontExit])folding(f,z)
  w.rooms.push({name:'omnibus',p:f.at([0,1.984,0]),half:[1.321,1.24,length],yaw:direction,shelter:.817})
  return f
}
