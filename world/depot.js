// West Shore terminal. The steel fanlights face the low sun. The upper
// gallery still connects the counting room with the old goods platforms.
import {M,X,Y,Z,mat,steel,tar,PI,TAU,glass,random,add,mix} from './build.js'
import {Frame,steps} from './frame.js'
import {factoryWindow} from './foundry.js'
import {drainpipe} from './architecture.js'
import {drape} from './reclamation.js'
import {wallLamp,cream,board,furniture,mug,letter,litter} from './objects.js'

export const centre=[-130,0,22.5],half=16,end=10.8,eave=7.97,mezz=4.278
export const shorePoint=([x,y,z])=>[x+centre[0],y,z+centre[2]]
const face=mat('red',0xab866a,2.573)
const clinker=mat('brick',0x927563,2.262)
const ash=mat('cement',0xb7a993,2.356)
const chalk=mat('stone',0xb3afa0,2.161)
const beryl=mat('plate',0x4f9385,2.186)
const girder=mat('iron',0x855941,1.171)
const zinc=mat('pitch',0x74878a,3.571)
const roofing=mat('roofing',0x82807b,1.709)
const metal=mat('plate',0x8b8573,.827)
const black=mat('iron',0x433c35,1.62)
const gold=mat('grime',0xcc842a,.817)
const rise=6.183

function arch(w,z,deep){
  const n=32
  const p=(i,inset=0,depth=0)=>{
    const a=PI*(i/n-.5)
    return [(half-inset)*Math.sin(a),eave+(rise-inset)*Math.cos(a),z+depth]
  }
  const depth=deep?.804:.335
  for(let i=0;i<n;i++){
    const a=p(i),b=p(i+1),c=p(i+1,depth),d=p(i,depth)
    w.beam(a,b,.217,deep?.31:.174,beryl)
    w.beam(d,c,.132,deep?.243:.147,girder)
    w.beam(a,d,.109,.116,girder)
    if(deep)w.beam(i%2?a:b,i%2?c:d,.073,.086,steel)
    if(deep&&i%3===1){
      w.detail(44,()=>{
        for(let s of [-1,1])for(let v of [.128,.653]){
          const q=p(i,v,s*.116)
          w.tube(q,add(q,Z,s*.057),.042,steel,6,.04,true)
        }
      })
    }
  }
  if(deep){
    w.beam(p(0,.21),p(n,.21),.115,.115,black)
    for(let j=5;j<=27;j+=2)w.tube(p(j,.719),[p(j,.719)[0],eave,z],.029,girder,6)
  }
}
function roof(f){
  const rng=random(7175),n=24,span=end*2/6
  for(let j=0;j<=6;j++){
    const z=-end+j*span
    arch(f,z,j%2===0)
    if(j===6)break
    const p=(i,d=0,back=0)=>{
      const a=PI*(i/n-.5)
      return [(half+d)*Math.sin(a),eave+(rise+d)*Math.cos(a),z+back]
    }
    for(let i=0;i<n;i++){
      const ridge=i>=10&&i<14
      const a=p(i,.067),b=p(i+1,.067),c=p(i+1,.067,span),d=p(i,.067,span)
      const cut=(j===2||j===3)&&i>=4&&i<8
      const q=rng()
      if(ridge){
        if(j!==3&&q>.319)f.face(a,b,c,d,glass)
        f.beam(a,c,.052,.057,girder)
      }else if(!cut&&q>.05)f.face(a,b,c,d,rng()>.33?zinc:roofing)
      else if(q>.527){
        f.face(d,mix(d,a,.73),mix(c,b,rng(.21,.819)),c,roofing)
        f.face(a,b,add(mix(b,c,.14),Y,-.409),null,zinc)
      }
      f.beam(p(i,.069),p(i,.069,span),.111,.154,girder,X)
      if(i%4===0&&!cut){
        f.beam(p(i,-.13),p(i,-.13,span),.117,.117,beryl,X)
      }
    }
  }
  for(let x of [-half,half])f.box([x,eave,0],[.774,.293,2*end+1.367],black)
  for(let i of [-1,0,1]){
    const x=6.62+1.268*i
    f.tube([x,12.49,-6.21],[x,15.097,-6.21],.374,steel,12,.332,true)
    f.tube([x,14.8,-6.21],[x,14.989,-6.21],.632,girder,12,.492,true)
    f.tube([x,14.927,-6.21],[x,15.39,-6.21],.676,beryl,12,.113,true)
    f.tube([x,13.776,-6.21],[x,13.922,-6.21],.538,black,12)
  }
}
function fanlight(f,back){
  const r=random(back?931:571),start=[0,eave+.03,0],y0=eave+.04
  f.box([0,y0,0],[32.64,.577,.682],chalk)
  f.box([0,eave+.348,.038],[32.93,.139,.803],girder)
  const pt=(i,t,z=0)=>{
    const a=i*PI/40
    return [half*t*Math.sin(a),y0+rise*t*Math.cos(a),z]
  }
  for(let j=-20;j<20;j++){
    for(let k=0;k<5;k++){
      const span=(k+1)/5
      const a=pt(j,span-.2),b=pt(j+1,span-.2),c=pt(j+1,span),d=pt(j,span)
      const q=r()
      if(q>.32)f.face(d,c,b,k?a:null,glass)
      else if(q>.18&&k>0)f.face(d,c,mix(b,c,.63),mix(a,d,r(.1,.94)),glass)
      f.beam(c,d,k===4?.154:.058,.127,k===4?black:girder)
    }
    f.beam(start,pt(j,1),j%5===0?.162:.069,.142,j%5===0?beryl:black)
  }
  for(let z of [-.134,.149])f.tube([0,y0,z],[0,y0,z+Math.sign(z)*.153],1.645,beryl,28,1.51,true)
  // Both electric clocks stopped at the same time as St. Clair's.
  const clock=new Frame(f,[0,y0,-.41],PI)
  clock.box([0,0,0],[3.044,3.044,.226],girder)
  clock.sign('parishclock',[0,0,.127],2.759,2.759)
  for(let j=0;j<40;j++){
    const p=i=>[1.409*Math.sin(i*TAU/40),1.409*Math.cos(i*TAU/40),.156]
    clock.beam(p(j),p(j+1),.081,.093,beryl)
  }
  clock.tube([0,0,.125],[0,0,.204],.074,black,9,.071,true)
  // Riveted cornice stepping up around the fanlight.
  for(let i=-20;i<20;i++){
    const a=pt(i,1,.253),b=pt(i+1,1,.253)
    f.beam(a,b,.374,.503,ash)
    f.beam(add(a,Y,.23),add(b,Y,.23),.13,.641,black)
  }
}
function slidingGate(f,x,width,h,n){
  f.box([x,h/2,.326],[width,h,.189],n?beryl:girder)
  for(let j=0;j<=9;j++){
    const u=x+width*(j/9-.5)
    f.box([u,h/2,.427],[.061,h,.113],j%3?metal:tar)
  }
  for(let y of [.192,h*.523,h-.158])f.box([x,y,.487],[width+.036,.109,.082],black)
  for(let j of [-1,1]){
    const u=x+j*width*.47
    f.beam([u,h*.52,.533],[x-j*width*.47,j===1?.197:h-.16,.533],.13,.063,girder)
    f.tube([u,h+.04,.33],[u,h+.04,.57],.17,steel,13,.157,true)
  }
  f.sign('depth'+n,[x,1.954,.531],.418,.67)
}
function endWall(w,side){
  const f=new Frame(w,[0,0,end*side],side>0?0:PI)
  const r=random(681+side)
  fanlight(f,side<0)
  const bay=half*2/5
  for(let j=-2;j<=2;j++){
    const x=j*bay
    if(j===0&&side>0){
      f.box([x,6.666,0],[bay,2.616,.52],clinker,true,0,5)
      f.box([x,5.245,0],[bay+.483,.27,.826],ash)
      f.box([x,4.887,.279],[13.546,.171,.19],tar)
      f.box([x,4.787,.33],[13.65,.057,.292],steel)
      slidingGate(f,-4.789,3.273,4.626,4)
      slidingGate(f,5.224,3.327,4.626,7)
      f.box([0,3.905,-.326],[4.792,.971,.093],black)
      f.sign('cottage',[0,3.904,-.272],4.731,.908)
      for(let s of [-1,1])f.tube([s*1.81,4.38,-.34],[s*1.81,5.436,-.34],.028,steel)
      f.box([0,.065,.284],[6.461,.132,.77],chalk,true)
    }else{
      f.box([x,2.328,0],[bay,4.69,.471],j===-2?clinker:face,true,0,4)
      f.box([x,.676,.107],[bay+.019,1.369,.47],ash)
      f.box([x,7.606,0],[bay,.749,.446],clinker,true)
      f.box([x,4.663,0],[bay,.224,.717],chalk)
      factoryWindow(f,[x,4.721,0],bay-.31,2.563,7,3,r)
      f.obstacle([x,6.121,0],[bay,2.89,.121],steel)
      if(side>0&&Math.abs(j)===2)slidingGate(f,x-.255,bay-.92,4.339,6+j)
      if(side<0&&j%2===0)drainpipe(f,x,7.78)
    }
  }
  for(let i=0;i<=5;i++){
    const x=(i-2.5)*bay
    f.box([x,eave*.5,-.043],[.573,eave,.764],face,true,0,3)
    for(let y of [1.42,4.673,7.423])f.box([x,y,.021],[.681,.314,.892],ash)
    if(side>0){
      if(i===0||i===5)drainpipe(f,x,7.97,.468)
      if(i===1||i===4)wallLamp(f,[x,3.56,.461],[.527,.217,.068])
    }
  }
  if(side>0){
    f.box([0,6.369,.359],[12.878,1.72,.183],beryl)
    f.sign('loading',[0,6.411,.465],10.61,1.517,0,'paint')
    f.box([0,eave+.049,.417],[4.568,1.133,.19],tar)
    f.sign('shore',[0,eave+.049,.519],4.536,1.096)
    f.sign('lost',[3.249,2.309,.399],.481,.671,0,'paper',0,-.067)
    for(let x of [-13.566,-8.531,9.62,12.306])drape(f,[x,8.107,.539],0,3.676,2.316,random(Math.round(173*x)))
  }
}

function flank(w,side){
  const f=new Frame(w,[half*side,0,0],side*PI/2)
  const r=random(973+side),pitch=2*end/6
  for(let i=-3;i<=3;i++){
    const x=i*pitch
    f.box([x,3.984,0],[.601,8.123,.783],clinker,true,0,3)
    f.box([x,1.01,0],[.806,2.098,.942],chalk)
    f.box([x,7.668,0],[.802,.296,.974],ash)
    f.beam([x,5.768,-.367],[x,7.884,-1.314],.193,.22,girder,Y)
    if(i===3)continue
    const c=x+pitch*.5
    const open=side===1&&i===-1
    if(!open){
      f.box([c,1.656,0],[pitch,3.329,.484],clinker,true,0,4)
      f.box([c,.66,.14],[pitch,1.371,.52],ash)
      f.box([c,3.427,0],[pitch,.288,.72],chalk)
      factoryWindow(f,[c,3.568,0],pitch-.477,3.756,4,5,r)
      f.obstacle([c,5.57,0],[pitch,4.27,.143],steel)
    }else{
      f.box([c,3.942,0],[pitch,.717,.766],chalk,true)
      factoryWindow(f,[c,4.252,0],pitch-.491,3.107,4,4,r)
      f.box([c,3.362,.467],[pitch+.721,.129,1.654],beryl)
      for(let s of [-1,1]){
        const u=c+s*1.303
        f.beam([u,3.434,1.231],[u,4.418,.144],.033,.033,steel)
        f.box([u,1.78,.019],[.15,3.473,.591],beryl,true)
      }
      f.sign('shore',[c,3.97,.391],2.836,.64)
      f.sign('lost',[x,1.738,.487],.452,.636,0,'paper',0,-.087)
      wallLamp(f,[x+pitch,2.748,.41])
      f.light([c,3.086,-.866],[.307,.155,.063],3.831)
    }
    f.box([c,7.628,0],[pitch,.691,.457],face,true)
    if(i%3===1||i===-2)drainpipe(f,x+.523,8.208,.451)
  }
  for(let d of [0,1]){
    const y=3.21-.535*d,z=.807+.191*d
    const start=side===1?.366:-end-.46
    f.tube([start,y,z],[end+.268,y,z],.189,girder,10)
    for(let x=start+.39;x<end;x+=2.016){
      f.tube([x,y,z],[x+.136,y,z],.216,steel,10)
      f.box([x+.071,y,z*.5],[.128,.198,z],tar)
    }
    f.tube([end+.04,y,z],[end+.04,-.075,z],.176,beryl,10)
  }
}

function guard(f,a,b){
  const count=Math.ceil(Math.hypot(a[0]-b[0],a[2]-b[2])/2.17)
  for(let j=0;j<=count;j++){
    const p=mix(a,b,j/count)
    f.tube(p,add(p,Y,1.096),.041,black,7)
  }
  for(let y of [.118,.583,1.057])f.tube(add(a,Y,y),add(b,Y,y),y>1?.053:.031,y===1.057?gold:tar,8)
  const u=add(mix(a,b,.5),Y,.538)
  f.obstacle(u,[.079,1.08,Math.hypot(a[0]-b[0],a[2]-b[2])],tar,Math.atan2(a[0]-b[0],a[2]-b[2]))
}

const startX=-13.698,foot=7.328,n=23,tread=.348,top=foot-n*tread
function gallery(f){
  steps(f,startX,0,foot,2.156,mezz,n,tread,metal)
  for(let j=0;j<n;j+=2)f.box([startX,mezz*(j+1)/n+.006,foot-j*tread-.058],[2.08,.012,.093],gold)
  for(let side of [-1,1]){
    const x=startX+1.078*side
    guard(f,[x,mezz,top],[x,mezz,side===1?-7.062:-9.596])
    for(let j=2;j<23;j+=5){
      const y=mezz*(j+1)/n,z=foot-tread*(j+.5)
      f.box([x,y*.48,z],[.167,y*.966,.207],black,true)
      f.box([x,.144,z],[.381,.301,.398],ash)
    }
  }
  f.box([startX,mezz-.132,(top-7.1)*.5],[2.178,.264,top+7.14],metal,true,0,5)
  f.box([-3.185,mezz-.149,-8.396],[23.225,.298,2.684],M.boards,true,0,5)
  f.box([11.92,mezz-.149,-7.083],[6.989,.298,5.88],M.boards,true,0,5)
  guard(f,[-12.617,mezz,-7.062],[8.429,mezz,-7.062])
  guard(f,[-14.776,mezz,-9.633],[8.438,mezz,-9.633])
  guard(f,[8.469,mezz,-7.052],[8.469,mezz,-4.201])
  guard(f,[8.469,mezz,-4.201],[15.297,mezz,-4.201])
  for(const x of [-13.733,-9.453,-5.421,-1.443,2.401,6.321,10.312,14.761]){
    for(let z of [-9.53,-7.254]){
      f.box([x,mezz*.5,z],[.244,mezz,.244],girder,true)
      f.box([x,.193,z],[.48,.386,.48],ash)
      for(let s of [-1,1]){
        if(Math.abs(x+s*1.296)<15.211)f.beam([x,2.895,z],[x+s*1.256,mezz-.289,z],.098,.117,black)
      }
    }
    f.box([x,mezz-.343,-8.381],[.208,.298,2.795],steel)
  }
  for(let z of [-9.555,-7.193])f.box([.176,mezz-.317,z],[30.091,.249,.183],beryl)
  for(let x of [8.898,12.137,14.742]){
    f.box([x,mezz*.5,-4.411],[.269,mezz,.218],girder,true)
    f.beam([x,2.833,-4.416],[x,mezz-.341,-5.55],.158,.132,steel,X)
  }
  for(let side of [-1,1]){
    f.box([startX+side*1.064,mezz-.279,(top-7.123)/2],[.175,.224,top+7.121],black)
  }
  f.box([-11.087,3.256,7.171],[2.227,.648,.135],beryl)
  f.sign('whitearrow',[-11.087,3.241,7.247],1.736,.436,0,'paint')
  f.tube([-10.303,3.51,7.159],[-10.303,7.821,7.159],.023,tar)
  f.tube([-11.932,3.51,7.159],[-11.932,7.821,7.159],.023,tar)
}
function office(f){
  const q=new Frame(f,[11.873,mezz,-7.083])
  const r=random(2972)
  for(let s of [-1,1]){
    const wall=new Frame(q,[s*3.116,0,0],s*PI*.5)
    const a=s===-1?-.171:0
    if(s===1)wall.box([0,1.342,0],[5.322,2.715,.163],M.wood,true)
    else{
      for(let [x,width] of [[-2.461,1.214],[.991,3.389]]){
        wall.box([x,1.356,0],[width,2.721,.151],M.wood,true)
        wall.box([x,.707,0],[width+.02,1.412,.183],beryl)
      }
      wall.box([-1.25,2.52,0],[1.181,.446,.203],metal,true)
      wall.sign('lost',[1.133,1.709,.08],.651,.924,0,'paper',0,-.04)
    }
    wall.box([a,2.761,0],[5.433,.213,.246],black)
  }
  for(let s of [-1,1]){
    const wall=new Frame(q,[0,0,s*2.628],s===1?0:PI)
    wall.box([0,.511,0],[6.441,1.022,.173],beryl,true)
    wall.box([0,1.047,0],[6.571,.113,.284],M.boards)
    factoryWindow(wall,[0,1.099,0],6.314,1.473,9,2,r)
    wall.obstacle([0,1.849,0],[6.374,1.517,.114],glass)
    wall.box([0,2.72,0],[6.57,.246,.225],girder,true)
  }
  q.box([0,2.926,0],[6.627,.216,5.732],zinc,true)
  q.box([0,3.091,0],[6.727,.126,5.813],beryl)
  for(let x of [-3.152,0,3.152])q.box([x,1.414,2.617],[.146,2.861,.161],steel,true)
  furniture(q,'metal_office_desk',[.41,0,1.443],PI,1.106)
  furniture(q,'SchoolChair_01',[1.338,0,.222],-.56,1.012)
  q.prop('boombox',[.744,.872,1.47],PI-.237,.787)
  letter(q,25,[-.144,.876,1.259],PI+.12)
  mug(q,[.069,.876,1.683],cream)
  board(q,[3.012,1.706,-.177],-PI/2,2.24)
  furniture(q,'drawer_cabinet',[2.513,0,-2.11],PI/2)
  furniture(q,'drawer_cabinet',[1.551,0,-2.336],0,.934)
  furniture(q,'vintage_suitcase',[-1.915,0,1.712],-.215,1.257)
  q.prop('wall_clock',[-3.01,2.031,.711],PI/2,1.587)
  q.prop('hanging_industrial_lamp',[.678,2.063,-.013],0,.563)
  q.light([.495,2.156,-.111],[.681,.342,.126],5.015)
  q.light([-.296,2.314,1.474],[.308,.176,.081],3.554)
  litter(q,[-.526,0,.035],[.752,1.371],random(211))
}

export function depot(w){
  const f=new Frame(w,centre)
  w.rooms.push({name:'depot',p:f.at([0,5.2,0]),yaw:0,half:[half,5.56,end]})
  roof(f)
  for(let s of [-1,1]){endWall(f,s);flank(f,s)}
  gallery(f)
  office(f)
}

