// The port fleet predates the surge. Pressed steel body sections, tyres,
// wheel wells and a separate passenger cell share a metric chassis.
import {M,mat,PI,TAU,X,Y,Z,add,plus,sub,rot,scale,mix,random,clamp,steel,tar,District} from './build.js'
import {Frame} from './frame.js'

const paint=hex=>({...mat('plate',hex,1.476),layer:47})
const enamel=[0x788d93,0xe1d7b6,0x752b1f,0xb78c36,0x25443c,0x254367,0x9f9779,0xb8c7bf]
const rubber=mat('cement',0x25282a,.34)
const rubberDark=mat('cement',0x0c1011,.56)
const dark=mat('plate',0x333937,.46)
const chrome=mat('grime',0x838884,.749)
const upholstery=mat('cement',0x514943,.516)
const glass={...mat('grime',0x5f7377,1.49),layer:48}
const pane=mat('grime',0x5d797c,1.49,'glass')
const head={...mat('grime',0xcebfa1,.87),layer:49}
const tail={...head,t:[177,35,16]}
const turn={...head,t:[198,84,12]}
const well=mat('iron',0x221e1a,.83)
const axles=[-1.446,1.41]
const low=.206

function wheel(f,side,z,tier){
  const x=side*.787
  const h=.292
  f.tube([x-side*.048,h,z],[x+side*.077,h,z],.215,well,16,.197,true)
  if(tier<2){
    const x0=x+side*.092
    f.tube([x,h,z],[x0,h,z],.158,steel,18,.146,true)
    f.tube([x0,h,z],[x0+side*.02,h,z],.077,chrome,10,.066,true)
    if(tier===0)for(let j=0;j<13;j++){
      const t=j*TAU/13,c=Math.cos(t),s=Math.sin(t)
      const p=[x0,h+.121*c,z+.121*s]
      f.tube(p,add(p,X,side*.004),.019,well,7,.019,true)
      if(j<6){
        const b=[x0,h+.061*Math.cos(j*PI/3),z+.061*Math.sin(j*PI/3)]
        f.tube(b,add(b,X,side*.04),.012,M.iron,6,.013,true)
      }
      const e=[x0,h+.179*c,z+.179*s]
      f.tube(e,[x0,h+.179*Math.cos(t+TAU/13),z+.179*Math.sin(t+TAU/13)],.017,chrome,6)
    }
  }
}

function flank(f,side,m,broken,r,tier){
  const stations=[-2.282,-2.212,-2.118,-1.98,-.968,-.481,0,.534,.967,1.87,2.036,2.12,2.198,2.224]
  for(const z of axles)for(let i=0;i<=12;i++)stations.push(z-.369*Math.cos(i*PI/12))
  let prev
  for(const z of stations.sort((a,b)=>a-b)){
    const z1=Math.abs(z-axles[Number(z>0)])
    const rise=z1<.370?.092+Math.sqrt(Math.max(0,.369**2-z1*z1)):0
    const end=Math.max(0,Math.abs(z)-1.75)
    const width=.923-.163*(end/.573)**3
    const bottom=low+rise+end*.057
    const dent=broken&&z>1.73?Math.pow((z-1.73)*1.92,2)*r(.049,.139):0.
    const top=.889-.097*end-(z>1?(z-1)*.096:0)+dent*.21
    const strip=[
      [(width-.067)*side,bottom,z],[(width-.047)*side,bottom+.044,z],
      [(width-.021)*side,Math.max(bottom+.045,.614),z],
      [(width-dent)*side,Math.max(bottom+.064,top-.079),z],
      [(width-.016-dent*.93)*side,top-.024,z],
      [(width-.126-dent)*side,top+.009,z]
    ]
    if(prev){
      for(let j=0;j<strip.length-1;j++){
        const a=prev[j],b=strip[j],c=strip[j+1],d=prev[j+1]
        f.face(a,b,c,d,j===0?dark:m)
      }
      const a=strip[5],b=prev[5]
      if(z<=-1.69||prev[5][2]>.747){
        const crown=v=>[0,.919-.097*Math.max(0,Math.abs(v)-1.75)-Math.max(0,v-1)*.096
           +(broken?.052*Math.exp(-((v-1.79)**2)/.024):0),v]
        f.face(b,a,crown(z),crown(b[2]),m)
        if(z===2.224)f.face(a,crown(z),[0,.688,z],[a[0],.688,z],m)
      }
      if(rise>0)f.beam(prev[1],strip[1],.041,.047,chrome,X)
      const q=strip[3],v=prev[3]
      f.beam(add(q,X,side*.006),add(v,X,side*.006),.029,.018,dark,Y)
    }
    prev=strip
  }
  // Window rubber and the seams of the four doors.
  for(const z of [-1.314,-.079,.917]){
    f.beam([side*.906,.821,z],[side*.91,.632,z-.008],.013,.018,rubberDark)
    if(z> -1)f.beam([side*.91,.635,z-.008],[side*.866,.241,z+.031],.016,.022,rubberDark)
    else f.beam([side*.91,.635,z],[side*.866,.273,-.998],.017,.022,rubberDark)
  }
  f.box([side*.879,.264,-.029],[.038,.084,1.986],dark)
  for(const z of [-.932,.109]){
    f.box([side*.925,.74,z],[.031,.068,.19],rubber)
    f.box([side*.949,.741,z],[.026,.024,.156],chrome)
  }
  f.box([side*.919,.92,.709],[.228,.055,.059],rubber)
  f.box([side*1.056,.97,.716],[.171,.113,.08],m,false,-side*.21)
  f.box([side*1.051,.975,.67],[.153,.091,.028],chrome,false,-side*.21)
  for(const z of axles)wheel(f,side,z,tier)
}

function lamps(f,m,broken){
  for(const side of [-1,1]){
    const front=side===1
    const z=front?2.182:-2.232
    f.box([0,.492,z],[1.647,.504,.134],m)
    f.box([0,.343,z+side*.141],[1.82,.187,.153],dark)
    f.box([0,.396,z+side*.174],[1.883,.029,.137],chrome)
    f.box([0,.363,z+side*.234],[.446,.161,.022],mat('grime',0x96865b))
    f.box([0,.59,z+side*.074],[1.658,.211,.062],rubber)
    for(const j of [-1,1]){
      f.box([j*.641,.578,z+side*.115],[.371,.181,.046],front&&broken&&j===1?well:front?head:tail)
      f.box([j*.812,.58,z+side*.142],[.096,.188,.018],turn)
      f.box([j*.826,.328,z-side*.044],[.175,.174,.358],dark)
      if(front)f.box([j*.61,.586,z+side*.148],[.019,.188,.022],chrome)
      else f.box([j*.496,.591,z+side*.146],[.07,.163,.022],head)
    }
    f.box([0,.578,z+side*.117],[.896,.208,.041],front?rubberDark:m)
    if(front){
      for(let j=0;j<6;j++)f.box([0,.502+j*.034,z+.141],[.867,.011,.033],steel)
      f.box([0,.579,z+.145],[.044,.195,.038],chrome)
      f.tube([0,.591,z+.146],[0,.591,z+.181],.053,chrome,12,.052,true)
    }else{
      f.tube([-.62,.187,-2.232],[-.62,.187,-2.446],.046,well,8,.043,true)
      f.box([.547,.756,-2.292],[.217,.029,.013],chrome)
    }
  }
}
function cabin(f,m,wagon,broken,r){
  const reartop=wagon?-1.984:-1.168,rearbase=wagon?-2.154:-1.873
  const top=wagon?1.446:1.38
  const wide=.694
  f.box([0,.563,-.136],[1.589,.487,3.282],dark)
  f.box([0,.781,.777],[1.537,.164,.401],rubber)
  f.box([0,.737,-1.663],[1.654,.234,.554],m)
  f.box([0,top,-.5*(Math.abs(reartop)-.297)],[wide*2,.061,.305-reartop],m)
  f.box([0,top-.036,-.5*(Math.abs(reartop)-.263)],[wide*2,.089,.286-reartop],dark)
  for(const i of [-1,1]){
    const a=[.864*i,.881,1.046],b=[wide*i,top,.285]
    const c=[wide*i,top,reartop],d=[.861*i,.884,rearbase]
    const e=[i*.86,.886,-.102],h=[i*wide,top,-.216]
    f.beam(a,b,.08,.072,m,X)
    f.beam(b,c,.086,.078,m,Y)
    f.beam(c,d,.148,.127,m,X)
    f.beam(d,a,.058,.092,m,Y)
    f.beam(e,h,.073,.101,rubber)
    for(const [lowA,lowB,highA,highB] of [[a,e,b,h],[e,d,h,c]]){
      if(!broken||r()>.4)f.face(lowA,lowB,highB,highA,r()>.65?glass:pane)
      else{
        f.face(lowA,lowB,mix(mix(lowA,lowB,r(.35,.7)),highA,.224),null,pane)
        f.face(highB,highA,mix(highB,lowB,r(.46,.85)),null,pane)
      }
      f.beam(lowA,highA,.044,.072,dark,X)
      f.beam(add(lowA,Y,.037),add(lowB,Y,.037),.044,.057,dark,Y)
      f.beam(highA,highB,.039,.047,chrome,Y)
    }
    if(wagon){
      f.beam([i*.872,.891,-1.287],[i*wide,top,-1.322],.053,.064,dark)
      for(const z of [-1.604,.06])f.box([i*.597,top+.079,z],[.051,.147,.106],dark)
      f.box([i*.597,top+.147,-.772],[.054,.051,1.856],chrome)
    }
    f.box([.394*i,.922,-.024],[.557,.507,.196],upholstery)
    f.box([.394*i,1.208,-.086],[.298,.183,.131],upholstery)
    f.box([.39*i,.896,-1.071],[.599,.359,.169],upholstery)
    if(wagon&&broken)f.box([0,1.131,-1.664],[1.131,.303,.666],M.boards)
  }
  const screen=[[-.841,.889,1.062],[.841,.889,1.062],[wide,top,.285],[-wide,top,.285]]
  f.face(...screen,broken?pane:glass)
  f.face([-.862,.881,rearbase],[.862,.881,rearbase],[wide,top,reartop],[-wide,top,reartop],glass)
  f.box([0,.887,1.034],[1.689,.052,.104],rubber)
  for(const j of [-1,1]){
    f.beam([j*.4+.156,.94,1.012],[j*.4-.132,.988,.962],.022,.021,dark)
    f.beam([j*.4+.119,.997,.923],[j*.4-.415,.972,.953],.022,.024,rubberDark)
  }
  f.box([-.37,.958,.579],[.34,.062,.103],rubber)
  for(let i=0;i<14;i++){
    const p=j=>[-.37+.176*Math.cos(TAU*j/14),.964+.13*Math.sin(TAU*j/14),.532+.12*Math.sin(TAU*j/14)]
    f.tube(p(i),p(i+1),.018,rubberDark,5)
  }
}
function body(f,m,style,tier){
  const wagon=style%2===1,broken=style>1
  const r=random(815+126*style)
  f.box([0,.444,0],[1.497,.364,4.457],dark)
  for(const side of [-1,1])flank(f,side,m,broken,r,tier)
  lamps(f,m,broken)
  cabin(f,m,wagon,broken,r)
}

export function carModel(style,tier){
  const w=new District()
  body(w,paint(0xffffff),style,tier)
  return w.finish().groups
}

export function car(w,p,yaw,k=0,style=0){
  const f=new Frame(w,p,yaw),m=paint(enamel[k%enamel.length])
  const r=random(Math.floor(p[0]*21+p[2]*79+17)),wagon=style%2===1
  w.vehicles.push({p,yaw,style,tint:m.t})
  if(w.baking)body(f,m,style,1)
  f.obstacle([0,.425,0],[1.821,.895,4.596],m)
  f.obstacle([0,1.089,wagon?-.485:-.381],[1.553,.59,wagon?2.817:2.185],m)
  const plate='plate'+Math.floor(r()*12)
  for(const side of [-1,1]){
    const z=side===1?2.182:-2.232
    f.sign(plate,[0,.361,z+side*.248],.411,.163,side===1?0:PI)
    for(const q of axles){
      const angle=PI*.5+(q>0?r(-.122,.012):0)
      f.prop('old_tyre',[side*.787,-.031,q],angle,[1.08,1.08,1.2744])
    }
  }
}
export function wrecks(w){
  for(const a of [
    [[4.733,-.022,23.85],-.792,0,3],
    [[-5.395,-.061,14.02],1.966,1,2],
    [[-5.35,-.013,38.064],.281,5,0],
    [[5.526,-.061,45.32],3.07,2,2],
    [[-3.211,-.023,52.627],1.936,4,1],
    [[1.616,-.014,56.64],-.473,3,2],
    [[-20.689,-.026,8.418],1.94,6,2],
    [[25.72,-.021,-3.62],1.19,7,3],
    [[31.011,-.015,-4.166],-1.691,3,1],
    [[38.691,-.026,-4.77],.697,1,2],
    [[10.013,-.02,-13.68],-.133,2,0],
    [[7.968,-.038,-33.175],.645,5,2],
    [[-23.43,-.025,49.866],.376,2,2],
    [[-31.862,-.025,41.647],1.524,1,1]
  ])car(w,...a)
}
