// A double seat is one pressed-steel frame. The rolled welt, the
// padded face and the lacquered back have separate surface finishes.
import {mat,X,Y,Z,PI,TAU,add,scale,unit,finishes,random} from './build.js'
import {Frame} from './frame.js'
import {loft,cap,rim,turn,trim} from './form.js'
import {rubber,cream,red,green,dark,litter,bottle,letter} from './objects.js'
import {platform,teal,rail} from './omnibus.js'
import {instrument} from './cockpit.js'
import {bag} from './luggage.js'

const sides=[-1,1]
const oxblood=[0x883a22,0x743422,0x884334,0x882d1c]
const hide=mat('grime',0x472a1b,.425)
const brass={...mat('iron',0xc8a265,.56),layer:finishes.BRASS}
const steelwork=mat('plate',0x4c5a54,.824)
const latch=mat('plate',0x566557,.793)

function pad(f,p,w,h,back,k){
  const m={...mat('grime',oxblood[k%4],.653),layer:finishes.VINYL}
  const point=(x,y,z)=>back?add(p,[x,y,z-.157*y],1):add(p,[x,z,-y],1)
  const slice=(i,j)=>rim(w-i,h-i,.084-i*.25,4).map(([x,y])=>point(x,y,j))
  const rows=[slice(.037,-.058),slice(.012,-.049),slice(0,.003),slice(.014,.046),
    slice(.051,.058),slice(.163,.068)]
  const axis=back?Z:Y
  loft(f,rows,(i,j)=>back&&j===0?steelwork:m,{closed:true,span:.741})
  cap(f,point(0,0,.069),rows.at(-1),m,axis)
  cap(f,point(0,0,-.058),rows[0].slice().reverse(),back?steelwork:hide,scale(axis,-1))
  f.detail(17,()=>{
    trim(f,rows[2],.006,hide,5,true,axis)
    if(back)trim(f,rows[0],.009,rail,5,true,axis)
    for(let i=-3;i<=3;i++){
      const x=.114*i
      if(Math.abs(x)>w*.5-.067)continue
      const r=h*.5-.081
      trim(f,[-r,-r+.043,0,r-.043,r].map((y,j)=>point(x,y,j===0||j===4?.065:.067)),
        .0036,hide,4,false,axis)
    }
  })
}

function bench(w,s,z,i,bright){
  const f=new Frame(w,[s*.907,0,z])
  f.obstacle([0,1.299,-.011],[.809,.996,.574],steelwork)
  f.box([0,1.264,.003],[.818,.062,.473],latch)
  f.box([0,.822,.008],[.583,.063,.171],steelwork)
  f.tube([0,.823,.008],[0,1.26,.008],.073,steelwork,9,.046)
  pad(f,[0,1.343,.016],.821,.49,false,i)
  pad(f,[0,1.596,-.211],.837,.533,true,i)
  // The aisle edge folds back inwards to leave a small handhold.
  const x=-s*.377,arm=.026
  trim(f,[[x,.794,.159],[x,1.139,.189],[x,1.225,.141],
    [x,1.232,-.197],[x,1.265,-.257],[x,1.721,-.326],[x,1.848,-.339],
    [x*.936,1.907,-.326],[x*.791,1.932,-.323],[x*.101,1.932,-.323],
    [x*.021,1.919,-.324],[0,1.878,-.322],[0,1.768,-.297]],arm,bright,7)
  f.detail(19,()=>{
    f.tube([x*.114,1.932,-.323],[x*.771,1.932,-.323],.029,rubber,9)
    for(const a of sides){
      f.tube([a*.221,.794,.017],[a*.221,1.235,.017],.023,rail,7)
      f.tube([a*.224,1.235,-.214],[a*.224,1.235,.206],.026,steelwork,7)
      for(const y of [1.439,1.742]){
        const q=[a*.291,y,-.276-(y-1.596)*.157]
        f.tube(q,add(q,Z,-.013),.012,bright,6,.011,true)
      }
    }
  })
}

function steering(f,bright){
  const p=[.771,1.613,.467],a=unit([0,.783,.491]),across=[0,a[2],-a[1]]
  f.tube(add(p,a,-.661),p,.037,bright,12,.034)
  turn(f,p,a,[[.049,-.225],[.062,-.135],[.069,-.018],[.054,.006],[.043,.009]],rubber,16)
  f.tube(p,add(p,a,.026),.041,brass,16,.036,true)
  const wheel=r=>Array.from({length:36},(_,i)=>{
    const t=i*TAU/36+.322
    return add(add(p,X,r*Math.cos(t)),across,r*Math.sin(t))
  })
  const outside=wheel(.309)
  trim(f,outside,.023,dark,9,true,a)
  trim(f,wheel(.174),.009,bright,6,true,a)
  for(const i of [0,12,24]){
    f.beam(add(p,a,-.044),outside[i],.041,.016,bright,a)
    f.beam(add(p,a,-.034),outside[i],.018,.024,steelwork,a)
  }
  const gear=[.298,1.448,.553]
  f.tube([.335,.798,.417],gear,.017,bright,9,.015)
  turn(f,gear,Y,[[.017,-.04],[.039,-.009],[.038,.018],[.03,.034],[.015,.043],[.002,.043]],rubber,12)
}

function driver(w,bright){
  const f=new Frame(w,[0,0,5.289],PI)
  f.box([.033,1.146,-.254],[2.427,.675,.534],teal,true)
  f.box([.026,1.482,-.241],[2.531,.088,.632],steelwork)
  f.box([.767,1.403,.071],[.841,.339,.149],dark)
  f.box([.767,1.402,.152],[.768,.312,.016],green)
  const dash=new Frame(f,[.767,1.425,.164])
  instrument(dash,0,.01,.119,2,-1.67)
  for(const s of sides){
    instrument(dash,.21*s,.031,.072,3,s*1.13)
    for(let i=0;i<4;i++){
      const p=[s*(.136+i*.066),-.101,0]
      dash.tube(p,add(p,Z,.034),.016,bright,8,.013,true)
      dash.tube(add(p,Z,.033),add(p,Z,.055),.026,i===3?red:rubber,9,.024,true)
    }
    f.box([.793+.122*s,.889,.413],[.156,.124,.172],rubber)
  }
  steering(f,bright)
  const seat=new Frame(f,[.873,0,1.093],PI)
  seat.box([0,1.019,0],[.516,.449,.454],teal,true)
  seat.obstacle([0,1.571,-.152],[.648,.78,.461],dark)
  pad(seat,[0,1.321,.023],.698,.557,false,3)
  pad(seat,[0,1.649,-.238],.674,.682,true,3)
  for(const s of sides){
    seat.tube([s*.322,1.258,-.242],[s*.322,1.898,-.357],.024,rail,7)
    seat.box([s*.318,1.526,-.067],[.071,.059,.425],hide)
  }
  f.tube([1.193,.792,1.587],[1.193,3.121,1.587],.025,bright,7)
  f.tube([.533,.793,1.587],[.533,3.376,1.587],.027,bright,7)
  for(const y of [1.108,2.214,2.664])f.tube([.534,y,1.587],[1.204,y,1.587],.023,bright,7)
  f.box([.863,2.436,1.587],[.426,.46,.044],dark)
  f.sign('busFares',[.863,2.436,1.612],.391,.411,0,'paper')
  const mirror=new Frame(f,[.466,2.573,.219],-.25)
  mirror.tube([0,.358,-.084],[0,0,0],.018,rail,6)
  mirror.box([0,0,0],[.477,.153,.048],dark)
  mirror.box([0,0,.031],[.446,.132,.018],bright)
  fareBox(f,bright)
}

function fareBox(f,bright){
  // The conductor left the run sheet clipped over the fare hopper.
  const b=new Frame(f,[-.035,0,.167],-.094)
  b.box([0,1.281,-.018],[.372,.956,.373],steelwork,true)
  for(const h of [1.416,1.719])b.box([0,h,-.027],[.412,.061,.426],bright)
  b.box([0,1.591,.19],[.296,.198,.064],dark)
  b.box([0,1.64,.224],[.213,.041,.012],rubber)
  b.box([0,1.589,.231],[.161,.022,.02],bright)
  for(let i=-2;i<=2;i++){
    const p=[i*.051,1.532,.221]
    b.tube(p,add(p,Z,.019),.019,i===-2?red:cream,9,.016,true)
  }
  b.tube([-.186,1.337,.071],[-.271,1.337,.071],.044,rail,7,.039,true)
  b.tube([-.258,1.335,.072],[-.261,1.532,.159],.011,bright,7)
  b.tube([-.319,1.531,.161],[-.237,1.531,.161],.026,rubber,7,.026,true)
  letter(b,36,[0,1.751,-.027],.089,'runCard')
}

const adverts=[['airMail',0x2d453d],['prescription',0x1b463f],['bayfleet',0x714423],['fresh',0x71301c],
  ['logistics',0x5f251c],['flyingPost',0x8d3324],['cash',0x853225],['saltworks',0x214740]]
function straps(f,bright){
  for(const s of sides){
    const x=s*.511
    f.tube([x,2.942,-5.141],[x,2.942,3.628],.028,bright,9)
    for(let i=0;i<8;i++){
      const z=3.183-i*1.148
      f.tube([x,2.943,z],[x,3.399,z],.016,rail,7)
      f.tube([x,2.943,z-.06],[x,2.943,z+.075],.037,steelwork,7)
      if(i%3!==1||s<0&&i===1){
        const t=new Frame(f,[x,2.922,z+.131],.141*Math.sin(i*43.3))
        t.box([0,-.121,0],[.016,.243,.036],hide)
        t.tube([-.022,-.214,0],[.022,-.214,0],.029,brass,7,.027,true)
        const ring=rim(.175,.171,.073,4).map(([a,b])=>[0,b-.301,a])
        trim(t,ring,.015,i%4?cream:rubber,6,true,X)
      }
      if(s>0&&i===4)continue
      const a=new Frame(f,[1.172*s,2.962,z],-s*PI*.5)
      const [id,c]=adverts[(i+(s>0?0:3))%adverts.length]
      const face=mat('grime',c,.711)
      const normal=[0,-.6,.8],up=[0,.8,.6]
      a.cuboid([0,0,0],[X,up,normal],[1.074,.339,.043],face)
      a.sign(id,scale(normal,.027),1.015,.251,0,'paper',.644)
      for(const k of sides)a.box(add([0,0,0],up,k*.166),[1.104,.032,.045],bright)
    }
  }
  const blinker=new Frame(f,[0,2.876,5.681],PI)
  blinker.box([0,0,0],[1.068,.276,.221],latch)
  blinker.box([0,0,.115],[.975,.222,.018],dark)
  blinker.sign('busStop',[0,0,.131],.914,.215,0,'stop')
}

function personalEffects(f){
  f.prop('vintage_suitcase',[.911,1.404,1.857],-.115,.921)
  f.prop('cardboard_box_01',[-.909,1.402,2.843],-1.446,.84)
  f.prop('rubber_boots',[.919,1.402,-3.756],-2.159,.799)
  f.prop('life_jacket',[-.963,1.347,-3.128],.189,.839,-.063,.276)
  f.prop('can_rusted',[.755,platform,.414],.46,.743,0,-.137)
  bag(new Frame(f,[-.881,1.41,-4.829],.164),1)
  bag(new Frame(f,[.882,1.41,-.138],-.062),0)
  bag(new Frame(f,[-.92,1.41,.903],.107),3)
  bottle(f,[-.973,platform,-.603],2)
  f.sign('press2',[.817,1.418,2.86],.367,.433,0,'paper',-PI*.5,.081)
  f.sign('lost',[-.949,1.419,-1.907],.33,.43,0,'paper',-PI*.5,-.21)
  const r=random(3031)
  litter(f,[.007,platform,.862],[.329,3.17],r,7)
  for(let j=0;j<28;j++){
    const a=j<12?r(3.317,4.878):r(-2.227,-.861)
    f.sign('ticket'+(j%3),[r(-.462,.338),platform+.009+j*.00027,a],.143,.082,r(0,TAU),'paper',-PI*.5)
  }
}
export function passengers(f){
  const plated=[-3.389,.114,3.945].map(z=>({
    ...mat('grime',0x8d938c,.759),layer:finishes.NICKEL,lookout:f.lookout([0,2.361,z]),
  }))
  const places=[-4.786,-3.809,-2.852,-1.91,-.987,-.088,.887,1.861,2.847]
  for(const s of sides)places.forEach((z,i)=>{
    if(s>0&&(i===3||i===4))return
    bench(f,s,z,i+(s>0?1:2),plated[+(z>-1.86)+ +(z>2.03)])
  })
  straps(f,plated[1])
  driver(f,plated[2])
  personalEffects(f)
}
