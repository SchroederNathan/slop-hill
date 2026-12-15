// Brass-bound field camera, pocket cameras and film for the shop window.
// The front standard and film carrier are separate rigid frames. Each
// alternate fold of the bellows faces backwards into the previous one.
import {mat,finishes,X,Y,Z,PI,TAU,steel,tar,add,mix,rot,random} from './build.js'
import {Frame} from './frame.js'
import {loft,cap,turn,rim} from './form.js'
import {brass} from './postal.js'
import {rubber,cream,green,red,dirty,dark,furniture} from './objects.js'
import {fabric} from './cloth.js'

const walnut=mat('wood',0x995832,.609)
const bright=mat('grime',0xb09466,.77)
const leather=mat('pitch',0x422618,.217)
const accordion=mat('grime',0x3d1516,.241)
const black=mat('grime',0x171515,.534)
const chrome={...mat('grime',0xb1b3a9,.318),layer:finishes.TIN}
const pane={...mat('grime',0x263f42,.52),layer:finishes.OPTIC}
const glass={...pane,t:[222,180,169]}
const amber=mat('grime',0xd78b28,.37)
const sides=[-1,1]

export function objective(f,p,r,axis=Z,coat=brass,steps=26){
  const shell=(shape,m)=>turn(f,p,axis,shape.map(([a,b])=>[a*r,b*r]),m,steps)
  shell([[.88,-.12],[1.09,.01],[1.09,.26],[.918,.33],[.918,.98],[1,.986],[1,1.37],[.793,1.381]],coat)
  shell([[.931,.34],[.952,.389],[.952,.739],[.917,.769]],black)
  shell([[.915,.804],[.943,.81],[.943,.882],[.919,.887]],chrome)
  shell([[.796,1.381],[.711,1.277],[.704,1.044]],rubber)
  shell([[.703,1.039],[.687,1.082],[.651,1.103]],coat)
  // The crown is drawn with a radial UV, so the iris sits on the
  // optical axis even when this lens is mounted under the enlarger.
  const across=axis===Z?X:Z,up=axis===Z?Y:axis===Y?X:[-1,0,0]
  const normal=(s,u)=>add(add(axis,across,s*.449),up,u*.449)
  const surface=(a,q)=>{
    const x=Math.cos(a)*q,y=Math.sin(a)*q
    const v=normal(x,y)
    const centre=add(p,axis,(1.204-.145*q*q)*r)
    const point=add(add(centre,across,x*.681*r),up,y*.681*r)
    return [point,[x,y],v.map(k=>k/Math.hypot(...v))]
  }
  for(let i=0;i<steps;i++){
    const a=i*TAU/steps,b=(i+1)*TAU/steps
    for(let k=0;k<4;k++){
      const row=[surface(a,k*.25),surface(a,(k+1)*.25),surface(b,(k+1)*.25)]
      if(k)row.push(surface(b,k*.25))
      const verts=row.map(([v])=>v)
      f.face(verts[0],verts[1],verts[2],verts[3],glass,0,row.map(q=>q[1]),row.map(q=>q[2]))
    }
  }
  if(axis===Z)for(let i=0;i<24;i++){
    const a=i*TAU/24
    const n=rot([1,0,0],a)
    const q=add(p,[n[0],n[2],0],r*.951)
    f.tube(add(q,Z,.417*r),add(q,Z,r*(i%6?.626:.731)),.014*r,i%6?dirty:red,5)
  }
}
function stand(f){
  for(let i=0;i<3;i++){
    const leg=new Frame(f,[0,0,0],TAU*i/3+.219)
    const foot=[0,.043,.617],top=[0,1.276,.139]
    const at=t=>mix(foot,top,t)
    leg.tube([0,0,.633],at(.088),.037,brass,9,.046,true)
    leg.beam(at(.046),at(.719),.061,.048,walnut,Z)
    for(const s of sides)leg.beam(add(at(.337),X,.041*s),add(at(1.016),X,.041*s),.036,.048,walnut,Z)
    for(const h of [.359,.567,.737,.978]){
      leg.beam(at(h-.017),at(h+.017),.137,.069,brass,Z)
      const stud=add(at(h),Z,.043)
      leg.tube(stud,add(stud,Z,.022),.014,chrome,8,.012,true)
    }
    leg.beam(at(.413),[0,.472,0],.026,.016,steel,X)
    leg.box([0,1.241,.141],[.163,.115,.074],brass)
    leg.tube([-.1,1.237,.147],[.1,1.237,.147],.022,steel,9,.022,true)
  }
  f.tube([0,.367,0],[0,.516,0],.048,brass,12,.047,true)
  f.tube([0,1.267,0],[0,1.325,0],.194,walnut,19,.178,true)
  f.tube([0,1.324,0],[0,1.353,0],.14,brass,19,.162,true)
}
function bellows(f){
  const sides=[.322,.213]
  const segment=(u,height)=>[
    [-u,-u*.86,height],[u,-u*.86,height],[u,u*.86,height],[-u,u*.86,height]]
  for(let i=0;i<26;i++){
    const fold=j=>segment(sides[0]*.5-(sides[0]-sides[1])*.5*j/26-(j%2?.016:0),-.234+.461*j/26)
    loft(f,[fold(i),fold(i+1)],i%2?accordion:leather,{closed:true,fold:[0,1,2,3],span:.37})
  }
}
function fieldCamera(base){
  stand(base)
  const f=new Frame(base,[0,1.602,0])
  for(const s of sides){
    f.box([s*.104,-.211,0],[.08,.069,.69],walnut)
    f.box([s*.112,-.172,.069],[.046,.011,.521],brass)
  }
  for(const [z,w] of [[-.261,.426],[.252,.299]]){
    f.box([0,0,z],[w,w*.842,.061],walnut)
    f.box([0,0,z+Math.sign(z)*.029],[w*.846,w*.692,.019],black)
    f.box([0,-.179,z],[w+.048,.034,.121],brass)
    for(const s of sides){
      const x=s*(w*.5-.014)
      f.box([x,0,z],[.027,w*.919,.079],walnut)
      f.box([x+s*.019,-.029,z],[.021,.355,.046],brass)
      for(const h of [-.129,.056,.112])f.tube([x,h,z],[x+s*.052,h,z],.017,brass,9,.012,true)
      f.box([s*w*.387,-.141,z+.039],[.049,.053,.016],brass)
    }
    f.tube([-.186,-.143,z],[.186,-.143,z],.016,steel,8,.016,true)
  }
  f.box([0,.003,.295],[.194,.191,.018],bright)
  objective(f,[0,.004,.312],.081)
  f.tube([-.085,.05,.356],[-.112,.103,.341],.006,brass)
  f.tube([-.124,.114,.333],[-.104,.114,.333],.016,brass,9,.015,true)
  f.cable([-.109,.109,.347],[-.218,-.211,.036],.268,.005,rubber,19)
  f.tube([-.218,-.21,.036],[-.237,-.212,-.041],.011,brass,8,.007,true)
  bellows(f)
  f.box([.097,.159,.26],[.064,.031,.074],brass)
  f.box([.097,.179,.26],[.049,.029,.068],rubber)
  f.box([.097,.179,.296],[.04,.022,.01],pane)
  // Black focussing cloth thrown over the rear frame.
  if(!base.baking)fabric(f,[-.235,.199,-.137],[.222,.198,-.175],[-.321,-.503,-.428],[.213,-.616,-.538],
    0x292329,.043,.041,5)
}
export function portrait(f){
  const instrument=new Frame(f,[-4.067,.152,-3.829],.829)
  instrument.obstacle([0,.848,0],[.964,1.691,.939],walnut)
  f.detail(32,()=>fieldCamera(instrument),true)
}
export function pocket(base,p,yaw=0,style=0){
  const f=new Frame(base,p,yaw)
  const cover=[black,leather,green][style%3]
  const shell=(h,dy,m)=>{
    const rows=[0,dy].map(y=>rim(.211,.076,.032,4).map(([x,z])=>[x,h+y,-z]))
    loft(f,rows,m,{closed:true,span:.279})
    for(const [i,s] of sides.entries())cap(f,[0,h+i*dy,0],rows[i],m,[0,s,0])
  }
  shell(0,.011,chrome)
  shell(.011,.088,cover)
  shell(.099,.033,chrome)
  f.box([-.017,.132,.003],[.096,.021,.057],chrome)
  for(const x of [-.078,.078]){
    f.tube([x,.13,0],[x,.15,0],.02,chrome,13,.021,true)
    f.tube([x,.149,0],[x,.154,0],.015,black,11,.015,true)
    f.box([x*.88,.113,.039],[.033,.014,.003],pane)
  }
  f.box([-.021,.115,.039],[.037,.022,.013],rubber)
  f.box([-.021,.116,.048],[.031,.017,.006],pane)
  f.tube([.044,.128,.017],[.044,.148,.017],.012,chrome,9,.01,true)
  f.box([-.076,.08,.042],[.031,.012,.004],brass)
  objective(f,[.004,.059,.043],.04,Z,style%2?brass:chrome,18)
}
export function carton(f,p,yaw=0,scale=1){
  const a=new Frame(f,p,yaw)
  const w=.115*scale,h=.078*scale,d=.093*scale
  a.box([0,h*.5,0],[w,h,d],amber)
  a.box([0,h*.74,0],[w+.001,h*.27,d+.003],red)
  a.sign('filmcarton',[0,h*.5,d*.5+.002],w,h,0,'paper')
}
export function spool(f,p,n=10){
  f.tube(p,add(p,Y,.077),.024,black,n,.024,true)
  f.tube(add(p,Y,.008),add(p,Y,.061),.025,amber,n)
  f.tube(add(p,Y,.039),add(p,Y,.054),.0254,red,n)
  f.tube(add(p,Y,.077),add(p,Y,.087),.012,tar,n,.012,true)
}
export function strip(f,p,length,hanging=false){
  const black=mat('grime',0x37251e,.095)
  for(let i=0;i<length;i++){
    const t=i*.066
    const [x,y,z]=p
    const at=(u,v,d)=>hanging?[x+v,y-t-u,z+d]:[x+t+u,y+d,z+v]
    const side=hanging?X:Z,along=hanging?[0,-1,0]:X
    const mul=(a,k)=>a.map(x=>x*k)
    f.rect(at(0,-.032,0),mul(along,.066),mul(side,.064),black)
    f.rect(at(.004,-.022,.0006),mul(along,.056),mul(side,.044),i%3===1?leather:rubber)
    for(const s of sides)for(let k=0;k<6;k++){
      f.rect(at(k*.011+.0025,s*.026-.001,.0011),mul(along,.006),mul(side,.003),cream)
    }
  }
}

function packets(f,p,yaw,count,scale=1){
  const row=new Frame(f,p,yaw)
  for(let j=0;j<count;j++)for(let k=0;k<count-j;k++){
    const x=(k-(count-j-1)*.5)*.119*scale
    carton(row,[x,j*.078*scale,0],0,scale)
  }
}
function shade(base){
  // Barn doors and a spun silver bowl on a telescoping light stand.
  const f=new Frame(base,[-4.723,.152,-2.235],1.451)
  f.obstacle([0,.887,0],[.563,1.778,.642],dark)
  for(let i=0;i<3;i++){
    const a=rot(Z,TAU*i/3-.363)
    const b=add([0,.02,0],a,.368)
    f.tube(b,[0,.342,0],.021,steel,7)
    f.tube(mix(b,[0,.342,0],.365),[0,.127,0],.013,chrome,6)
    f.tube(b,add(b,Y,.03),.033,rubber,6,.029,true)
  }
  f.tube([0,.086,0],[0,1.076,0],.028,tar,10)
  f.tube([0,1.071,0],[0,1.723,0],.021,chrome,10)
  for(const h of [.155,.36,1.041,1.694])f.tube([0,h-.021,0],[0,h+.021,0],.041,black,11,.043,true)
  const centre=[0,1.901,0]
  f.tube([-.286,1.89,0],[.286,1.89,0],.036,brass,9,.037,true)
  f.box([0,1.697,0],[.507,.034,.044],tar)
  for(const s of sides){
    f.box([s*.236,1.794,0],[.027,.228,.04],black)
    f.box([s*.26,1.9,0],[.022,.137,.031],chrome)
    const door=new Frame(f,[s*.221,1.91,.169],s*.364)
    door.box([0,0,.112],[.011,.378,.232],black)
    door.box([0,0,0],[.029,.273,.035],steel)
  }
  f.cable([0,1.838,-.284],[0,.415,-.012],.48,.011,black,12)
  turn(f,centre,Z,[[.018,-.293],[.081,-.277],[.091,-.134],[.112,-.096],
    [.157,-.062],[.188,.006],[.225,.142],[.24,.153],[.24,.172],[.219,.181]],dark,26)
  turn(f,centre,Z,[[.221,.181],[.209,.156],[.171,.041],[.118,-.015],[.084,-.036]],chrome,26)
  f.tube(add(centre,Z,-.056),add(centre,Z,.013),.048,cream,16,.045,true)
}
function negativeFiles(f){
  const bins=new Frame(f,[-.706,.152,-7.116])
  const r=random(14537)
  bins.box([0,.907,0],[3.821,1.814,.516],walnut,true,0,5)
  bins.box([0,1.804,0],[3.907,.067,.61],leather)
  for(let k=-3;k<=3;k++){
    const x=k*.541
    bins.box([x,.517,.278],[.512,.93,.049],leather)
    bins.box([x,.517,.304],[.459,.829,.031],walnut)
    bins.box([x,.871,.347],[.081,.031,.047],brass)
    for(let j=0;j<3;j++){
      const y=1.121+j*.246
      const depth=r()<.137?r(.064,.172):0
      bins.box([x,y,.237+depth*.5],[.512,.231,.147+depth],r()<.407?walnut:leather)
      bins.box([x,y+.033,.318+depth],[.212,.071,.017],brass)
      bins.box([x,y+.033,.331+depth],[.179,.043,.013],dirty)
      bins.box([x,y-.048,.346+depth],[.154,.028,.051],brass)
      for(let a=0;a<4;a++)bins.box([x-.065+a*.035,y+.033,.339+depth],[r(.011,.032),.007,.001],dark)
    }
  }
  for(let k=0;k<3;k++){
    const x=k*.649-1.267
    const r1=new Frame(bins,[x,1.838,.011],r(-.118,.174))
    for(let j=0;j<3-k;j++){
      r1.box([0,.045+j*.086,0],[.432,.087,.297],k===2?green:cream)
      r1.box([0,.071+j*.086,0],[.448,.034,.313],leather)
    }
  }
  bins.prop('binoculars',[1.121,1.838,.022],PI-.211,1.611)
  bins.prop('vintage_suitcase',[-1.14,0,.529],-.125,.872)
  f.box([-3.12,2.357,-7.221],[1.578,.071,.421],walnut)
  for(const x of [-3.699,-2.54])f.beam([x,2,-7.414],[x,2.327,-7.052],.065,.041,brass,X)
  for(let j=0;j<10;j++){
    const q=new Frame(f,[-3.696+j*.124,2.395,-7.201],r(-.096,.088))
    const h=r(.325,.492)
    q.box([0,h*.5,0],[.119,h,.282],[green,leather,black,red][j%4])
    q.box([0,h*.671,.14],[.078,.105,.007],cream)
    for(const y of [.043,.069])q.box([0,y,.143],[.118,.009,.006],brass)
  }
}
export function windowStock(f){
  for(const s of sides){
    const x=s*3.723
    pocket(f,[x,1.265,-.426],-.373*s,s+1)
    packets(f,[x+.412*s,1.265,-.571],s*.202,3,1.518)
    const plinth=new Frame(f,[x-.414*s,1.264,-.584],s*.49)
    plinth.box([0,.069,0],[.307,.138,.211],black)
    pocket(plinth,[0,.139,0],0,1)
    f.box([x-.728*s,.993,-.446],[.439,.131,.283],leather)
    f.prop('binoculars',[x-.728*s,1.059,-.453],PI-.096*s,1.143)
    packets(f,[x+1.045*s,.927,-.441],-.213*s,4,1.326)
    const picture=new Frame(f,[x+s*.139,1.519,-.922],PI-s*.092)
    picture.box([0,.045,0],[.847,.684,.051],black)
    picture.sign(s>0?'proofsteeple':'proofgulls',[0,.045,.028],.772,.581,0,'paper')
  }
}
export function showroom(f,counter){
  portrait(f)
  f.detail(31,()=>{
    negativeFiles(f)
    shade(f)
    furniture(f,'folding_wooden_stool',[-4.439,.152,-5.749],.359,1.181)
    f.prop('cardboard_box_01',[-4.59,2.033,-7.149],.145,1.217)
    f.prop('vintage_suitcase',[-1.952,.152,-5.424],1.537,1.085)
    const light=new Frame(f,[-4.083,3.283,-3.266],.21)
    light.tube([0,.243,0],[0,1.049,0],.009,rubber,6)
    light.tube([0,.097,0],[0,.357,0],.067,tar,8,.04,true)
    light.tube([0,0,0],[0,.201,0],.241,green,17,.071)
    light.tube([0,.008,0],[0,.021,0],.231,{...cream,layer:62},17,.22,true)
    light.light([0,-.125,0],[.643,.477,.283],4.617)
  },true)
  f.detail(20,()=>{
    pocket(counter,[.323,.971,.102],.273)
    packets(counter,[-.922,.97,-.08],.148,3)
    for(const [x,z] of [[.064,.113],[-.112,.03],[.141,.082],[-.079,.093]])spool(counter,[x,.971,z])
    carton(counter,[.807,.971,.122],-.821)
    const film=new Frame(counter,[-.761,.972,.307],.147)
    strip(film,[0,0,0],12)
    for(let k=-2;k<2;k++){
      const x=(k+.5)*1.133
      const tray=new Frame(counter,[x,.379,.043])
      tray.box([0,.048,0],[.993,.095,.543],k%2?green:leather)
      tray.box([-.137,.149,-.081],[.579,.159,.288],black)
      if(k===-1)tray.prop('binoculars',[-.155,.229,-.09],PI+.13,1.26)
      else pocket(tray,[-.151,.229,-.131],.143*k,k+2)
      packets(tray,[.319,.096,.041],-.117,2)
      carton(tray,[-.312,.096,.168],.273)
      spool(tray,[-.176,.096,.197])
      spool(tray,[-.104,.096,.193])
      objective(tray,[.059,.096,.167],.054,Y,chrome,14)
    }
  },true)
}
