// The names in the parish register were carried out on folded paper boats.
import {finishes,X,Y,PI,TAU,M,add,random,rot,mat} from './build.js'
import {Frame} from './frame.js'
import {ashlar,limestone,lead,stone,wet,zinc,timber,soot} from './lancet.js'
import {letter,sheet,litter,porcelain,furniture,dirty,green,red} from './objects.js'
import {bed,turf,drape} from './reclamation.js'
import ink from './print.js'

const iron=mat('plate',0x4b4642,.433)
const oak=mat('wood',0xb98a64,1.238)
const dark=mat('wood',0x664c37,.823)
const brass=mat('rust',0xc79b54,.461)
const wax=mat('grime',0xf7dcaa,.234)
const flame={...mat('grime',0xffcb79,.128),layer:finishes.WICK}
const vellum=mat('grime',0xeee3bf,.291)
const pale=mat('grime',0xffedc8,.36)
const printed={...M.grime,layer:45}
const cloth=mat('boards',0x7e5446,.936)
const rack=mat('plate',0x282924,.823)

function candle(f,p,h,r,on=true,colour=wax){
  const t=f1=>add(p,Y,f1)
  f.tube(p,t(.017),r*1.32,brass,9,r*1.217,true)
  f.tube(t(.012),t(h),r,colour,10,r*.968,true)
  f.tube(t(h-.003),t(h+.021),.004,soot,5,.003,true)
  if(on){
    const a=t(h+.016),b=t(h+.037)
    const c=add(t(h+.086),X,.009*Math.sin(171*p[0]))
    f.tube(a,b,.006,flame,7,.018)
    f.tube(b,c,.018,flame,7,.002)
  }
  f.detail(17,()=>{
    for(let i=0;i<3;i++){
      const a=rot([r*.957,0,0],i*2.322+h*74)
      f.tube(add(t(h+.001),a,.918),add(t(Math.max(h*.232,h-.017*(i+1))),a,1.019),r*.237,colour,6,.003,true)
    }
  })
}
function lights(f,p,n,r,brightness=1){
  const [x,y,z]=p
  for(let i=0;i<n;i++){
    const a=TAU*i*.38197,d=.094*Math.sqrt(i)
    candle(f,[x+d*Math.sin(a),y,z+d*Math.cos(a)],r(.071,.267),r(.026,.044),i%7!==5,i%4===2?red:wax)
  }
  f.light(add(p,Y,.337),[.211,.088,.029].map(v=>v*brightness),3.367,-2)
}
// The keel, top edges and the triangular flap are separate folds. Each
// outward-facing edge carries part of one of the existing printed notes.
export function paperBoat(f,p,yaw,size,k){
  const u=new Frame(f,p,yaw)
  const [x,y,w,h]=ink['note'+k%4]
  const point=(a,b,c)=>[size*a,size*b,size*c]
  const bow=point(.157,.084,0),stern=point(-.157,.084,0),tip=point(-.022,.149,.002)
  for(let side of [-1,1]){
    const a=point(-.073,0,.019*side),b=point(.077,0,.019*side)
    const c=point(.051,.063,.047*side),d=point(-.042,.062,.046*side)
    u.face(a,b,c,d,vellum)
    u.face(b,bow,c,null,pale)
    u.face(d,stern,a,null,vellum)
    u.face(b,bow,tip,null,pale)
    u.face(tip,stern,a,null,side===1?porcelain:vellum)
    const nose=point(.022,.053,.051*side)
    u.face(a,b,nose,null,printed,0,[[x+.032*w,y+.72*h],[x+.86*w,y+.719*h],[x+.472*w,y+.468*h]])
    u.face(stern,d,c,bow,side===1?dirty:vellum)
  }
}
function pew(f,x,z,span,angle,idx,d){
  const q=new Frame(f,[x,0,z],angle)
  const worn=idx%3===1?dark:oak
  q.box([0,.409,0],[span,.097,.453],oak)
  q.box([0,.389,.247],[span,.108,.064],dark)
  q.beam([0,.406,-.196],[0,.97,-.327],.083,span,worn,X)
  q.box([0,1.002,-.327],[span+.027,.099,.137],oak)
  q.box([0,.847,-.416],[span-.136,.119,.068],dark)
  q.box([0,.661,-.457],[span-.129,.053,.216],oak)
  q.obstacle([0,.508,-.086],[span+.082,1.016,.684],timber)
  for(let side of [-1,1]){
    const x=side*(span/2-.039)
    q.box([x,.392,-.022],[.101,.784,.561],worn)
    q.box([x,.119,-.021],[.137,.238,.619],timber)
    q.box([x,.786,-.269],[.107,.736,.266],oak)
    q.box([x,.774,-.013],[.132,.067,.496],oak)
    q.tube([x-.061,1.122,-.272],[x+.061,1.122,-.272],.126,worn,10,.126,true)
    q.tube([x-.067,1.122,-.272],[x+.067,1.122,-.272],.072,brass,9,.072,true)
    q.tube([x,.064,.12],[x,.764,.12],.047,timber,7)
    for(let h of [.258,.608])q.box([x,h,.037],[.117,.07,.324],dark)
  }
  for(let x of [-.183*span,.183*span]){
    q.box([x,.205,0],[.091,.392,.381],worn)
    q.box([x,.113,-.343],[.074,.084,.78],dark)
  }
  q.box([0,.145,-.688],[span*.561,.057,.127],cloth)
  if(idx%4===2){
    const a=d(-.248,.23)*span
    q.box([a,.688,-.474],[.253,.347,.069],green)
    q.box([a,.687,-.514],[.162,.208,.016],vellum)
  }
  if(idx%3===0){
    const edge=x>0?1:-1
    const a=[-edge*(span*.5-.043),1.251,-.273]
    q.tube(add(a,Y,-.044),a,.114,brass,8,.168,true)
    candle(q,a,.16+.096*Math.sin(idx),.049)
    q.light(add(a,Y,.284),[.148,.077,.027],3.12,-2)
  }
  q.detail(35,()=>{
    for(let i=0;i<3;i++){
      const p=[span*(i-1)*.327,d(.452,.463),d(-.075,.092)]
      if(d()<.576)paperBoat(q,p,d(-.513,.452),d(.596,1.122),idx+i)
      else if(idx%3===0)sheet(q,'press'+i,p,d(-.74,.611),.857)
    }
  })
}
function gallery(f,r){
  for(let s of [-1,1]){
    for(let i=0;i<12;i++){
      if((i===8||i===9)&&s===1||i===3&&s===-1)continue
      const z=-10.482+i*1.678
      const span=i===6||i===7?3.17:r(3.241,3.513)
      const angle=i===10?s*.285:i===4&&s===1?-.201:r(-.039,.039)
      pew(f,s*(i<3?3.697:4.156),z,span,angle,13+(s>0?i:-i),r)
    }
  }
  for(let side of [-1,1]){
    for(let j of [-2,0,2]){
      const g=new Frame(f,[side*6.89,0,j*5.441],-PI*.5*side)
      g.box([0,2.671,.062],[.318,.429,.176],brass)
      g.beam([0,2.446,.023],[0,2.746,.664],.051,.055,lead,X)
      g.tube([0,2.741,0],[0,2.741,.722],.045,lead)
      g.tube([0,2.749,.648],[0,2.886,.648],.132,brass,8,.221,true)
      g.tube([0,2.889,.648],[0,2.921,.648],.173,lead,9,.17,true)
      candle(g,[0,2.921,.648],.225,.064,true)
      g.light([0,3.273,.689],[.418,.219,.097],5.012,-2)
    }
  }
  furniture(f,'ladder_sectioned_01',[6.884,0,2.452],1.624,1.629,false)
  f.prop('vintage_suitcase',[5.979,0,1.013],2.482,1.266)
  f.prop('vintage_suitcase',[6.274,0,.832],2.01,.817)
  f.prop('plastic_crate_01',[6.519,.005,-1.081],-.842,1.438)
  for(let [x,z] of [[3.449,3.363],[-5.931,-5.169],[5.238,3.799],[-2.155,10.174]]){
    const q=new Frame(f,[x,0,z],r(-.627,.634))
    q.box([0,.041,0],[1.816,.069,.292],cloth)
    q.box([-.61,.142,.019],[.109,.32,.347],oak)
    q.box([.61,.145,.028],[.098,.369,.422],oak)
    q.beam([-1,.291,-.069],[1.196,.106,-.051],.108,.129,timber)
    q.box([-.643,.128,.051],[.27,.279,.394],timber)
    q.box([.623,.084,.031],[.284,.18,.366],timber)
  }
}


function offering(f){
  const q=new Frame(f,[-3.58,0,-12.829],PI-.131)
  const r=random(74381)
  for(let s of [-1,1]){
    q.box([s*1.314,.492,0],[.131,.963,.894],oak)
    q.box([s*1.314,.083,0],[.32,.163,.981],timber)
    q.box([s*1.314,.819,0],[.331,.091,.953],timber)
    q.beam([s*1.293,.259,0],[s*.653,.882,0],.119,.146,timber)
  }
  q.box([0,.319,0],[2.596,.138,.146],oak)
  q.box([0,.936,0],[3.571,.136,.994],timber,true)
  q.obstacle([0,.493,0],[3.173,.984,.921],timber)
  for(let j=0;j<5;j++)q.box([0,1.022,(j-2)*.195],[3.584,.04,.192],j%3===1?oak:cloth)
  letter(q,24,[-.071,1.042,.165],-.073)
  for(let i=0;i<9;i++){
    sheet(q,'note'+i%4,[1.369,1.049+i*.003,.261],r(-.206,.443),1.036)
    sheet(q,'note'+i%4,[-.658,1.049+i*.003,.119],r(-.59,.328),1.169)
  }
  for(let [x,z,i] of [[.592,.194,2],[.872,-.016,3],[1.397,-.163,0],[-.339,-.154,0],[-.911,-.29,3],[-1.44,.27,1]]){
    paperBoat(q,[x,1.043,z],r(-.631,.972),r(.976,1.522),i)
  }
  lights(q,[-1.362,1.044,-.063],8,r,1.416)
  candle(q,[.273,1.041,-.274],.261,.05)
  candle(q,[.409,1.041,-.257],.19,.036)
  q.prop('vintage_oil_lamp',[1.716,1.049,-.174],2.449,.787)
  q.light([1.593,1.267,-.203],[.076,.061,.04],3.714)
  q.prop('cardboard_box_01',[.784,0,.241],-.072,1.057)
  q.prop('vintage_suitcase',[-.547,.019,.288],-.093,.993)
  q.prop('plastic_monobloc_chair_01',[1.894,.004,.516],2.334,1.08)
  for(let i=0;i<7;i++){
    const p=[r(-1.903,1.221),.006,r(.795,1.996)]
    if(i%2===1)paperBoat(q,p,r(-.453,.336),1.154,i)
    else sheet(q,'note'+i%4,p,r(0,TAU),1.092)
  }
}
function vigil(f){
  const r=random(641)
  const u=new Frame(f,[0,0,12.969],PI)
  for(let j=0;j<3;j++){
    const d=5.371-j*.873
    u.box([0,.094+.181*j,-2.974+d*.5],[12.369-.961*j,.19,d],j===1?wet:ashlar,true,0,3.596)
    u.box([0,.147+.181*j,d-2.927],[12.491-.961*j,.11,.171],limestone)
  }
  const altar=new Frame(u,[0,.552,-.474])
  altar.box([0,.098,0],[4.382,.196,1.457],limestone,true)
  altar.box([0,.537,0],[3.776,.791,1.147],stone,true,0,5.384)
  altar.box([0,1.014,0],[4.52,.218,1.527],limestone,true,0,5.147)
  altar.box([0,.872,0],[4.076,.176,1.364],ashlar)
  for(let i=-2;i<=2;i++){
    altar.tube([i*.836,.172,.562],[i*.836,.942,.562],.117,limestone,8)
    for(let h of [.291,.777])altar.tube([i*.836,h-.061,.571],[i*.836,h+.063,.572],.152,ashlar,8,.148,true)
  }
  // A tide gauge and an anchor chain take the place of the missing rail.
  for(let s of [-1,1]){
    const x=3.144*s
    u.box([x,2.267,-2.359],[.417,3.556,.391],timber)
    u.box([x,1.894,-2.135],[.203,2.544,.064],brass)
    for(let j=0;j<28;j++){
      u.box([x+.034*s,.689+j*.088,-2.095],[j%5?.061:.156,.027,.046],soot)
    }
    u.box([x,4.046,-2.362],[.597,.242,.536],oak)
    u.tube([x,4.132,-2.376],[x,4.766,-2.377],.257,zinc,9,.031,true)
    u.cable([x,3.342,-2.174],[0,3.711,-2.186],.82,.038,brass,12)
    u.prop('lifebuoy',[s*1.989,2.04,-2.562],.114*s,1.271)
    u.tube([s*1.986,2.85,-2.561],[s*1.986,3.016,-2.561],.039,iron,7)
    for(let i=0;i<3;i++){
      const z=-2.081+i*.334
      const p=[s*(4.326+.194*i),.576,z]
      candle(u,p,r(.512,.934),.076,true)
      lights(u,[s*(3.734+.121*i),.556,z],4,r,.416)
    }
  }
  u.box([0,2.446,-2.468],[.378,3.893,.242],zinc)
  u.box([0,3.616,-2.447],[2.461,.295,.259],zinc)
  u.box([0,2.564,-2.307],[.173,3.633,.073],brass)
  u.box([0,3.616,-2.298],[2.213,.129,.061],brass)
  for(let i=0;i<6;i++){
    const x=(i-2.5)*.705
    candle(altar,[x,1.128,-.51],r(.452,.797),.065)
    paperBoat(altar,[x+.114,1.128,-.224],r(-.24,.761),1.247,i)
  }
  lights(altar,[-1.749,1.128,.195],13,r,1.823)
  lights(altar,[1.641,1.128,.371],14,r,2.317)
  paperBoat(altar,[0,1.128,.356],.117,2.836,1)
  u.light([-.157,2.324,-1.754],[.675,.356,.122],4.961,-2)
  for(let i=0;i<22;i++){
    const row=i%3
    paperBoat(u,[(i%2?1:-1)*(.31+Math.floor(i/2)*.416),.19+.181*row,2.129-.883*row],r(-.401,.356),r(.669,1.034),i)
  }
}
function racks(f){
  const r=random(1408)
  for(let s of [-1,1]){
    const g=new Frame(f,[6.011*s,0,9.109],PI-s*.584)
    g.box([0,.934,0],[2.312,.077,.826],rack,true)
    for(let side of [-1,1]){
      g.box([side*.813,.449,0],[.081,.918,.105],lead)
      g.box([side*.811,.041,0],[.132,.083,.731],ashlar)
      g.beam([side*.817,.063,0],[0,.906,0],.058,.059,lead)
    }
    g.obstacle([0,.463,0],[1.836,.926,.746],lead)
    for(let j=0;j<3;j++){
      const h=.973+.118*j
      const z=.247-j*.246
      g.box([0,h,z],[2.316,.153,.253],soot)
      g.box([0,h+.073,z+.127],[2.328,.083,.028],brass)
      for(let i=-7;i<8;i++){
        const p=[i*.139,h+.084,z]
        candle(g,p,r(.029,.133),.044,r()<.596,(i+j)%4===2?wax:red)
      }
    }
    g.light([0,1.434,.015],[.958,.384,.091],4.216,-2)
    g.prop('cardboard_box_01',[-.423,.014,.31],.209,.75)
  }
}
function damp(f){
  const d=random(37853)
  for(let side of [-1,1])for(let i=-2;i<3;i++){
    const z=i*5.441
    if((i+side)%2===0||i===1)drape(f,[side*7.208,9.483,z],-PI/2*side,d(2.7,4.376),d(4.876,8.161),d)
    bed(f,[6.949*side,.003,z],[d(.486,.89),d(1.126,2.498)],d,.94)
    turf(f,[6.881*side,.006,z],.527,27,d)
    litter(f,[6.186*side,.008,z],[.938,1.41],d,6)
  }
  for(let [x,z] of [[-4.551,-6.457],[5.641,3.115],[-4.832,8.811],[-1.723,6.663],[4.261,-10.994]]){
    bed(f,[x,.007,z],[1.267,1.175],d,1.362)
    f.prop('root_cluster_02',[x,.011,z],d(0,TAU),d(.525,1.187))
    f.prop('dry_branches_medium_01',[x,.024,z],d(0,TAU),d(2.017,3.959))
  }
}
export function remembrance(f){
  const q=new Frame(f,[0,.196,0])
  offering(q)
  gallery(q,random(9361))
  vigil(q)
  racks(q)
  damp(q)
}

