import {churchyard} from './churchyard.js'
import {bellTower} from './peal.js'
import {remembrance} from './vigil.js'
// St Clair was built by the fishermen's guild. Its long axis faces the last
// light on the bar. The exact plane of the rose is also its solar filter.
import {finishes,X,Z,PI,TAU,tar,steel,random,mat,rot,add,scale,plus} from './build.js'
import {Frame} from './frame.js'
import {ashlar,limestone,lead,stone,wet,zinc,timber,soot,piers,lancet,window,gable} from './lancet.js'
import {wallLamp} from './objects.js'

export const heading=-Math.atan2(.17,.805)
export const site=[121.526,0,116.01]
export const parishPoint=p=>plus(site,rot(p,heading))
export const rose={p:parishPoint([0,8.876,16.325]),n:rot(Z,heading),radius:3.674}
const stained={...mat('grime',0xffffff,1,'rose'),layer:finishes.ROSE}
const base=.196,half=8.08,end=16.325,peak=16.022,haunch=10.921
const r0=rose.radius,cy=rose.p[1]

// Each radial stone is extruded from four edges. The cylindrical reveal
// remains open to sun, even when the viewer is behind the far wall.
function wedge(f,a,b,r,R,z,d,m){
  const q=(t,s,h)=>[Math.cos(t)*s,Math.sin(t)*s,h]
  const points=[q(a,r,z),q(a,R,z),q(b,R,z),q(b,r,z)]
  const back=points.map(p=>add(p,Z,-d))
  f.face(...points,m)
  f.face(...back.slice().reverse(),m)
  for(let i=0;i<4;i++){
    let j=(i+1)%4
    f.face(points[j],points[i],back[i],back[j],m)
  }
}
export function rim(f,a,b,n,r,R,z,d,m){
  const e=(b-a)/n
  for(let j=0;j<n;j++)wedge(f,a+j*e,a+(j+.99)*e,r,R,z,d,Array.isArray(m)?m[j%m.length]:m)
}
function mariners(f){
  const n=64,o=[0,cy,end],u=new Frame(f,o)
  const panel=4.434
  const circle=(j,depth,square=false)=>{
    const x=Math.cos(j*TAU/n),y=Math.sin(j*TAU/n)
    const radius=square?panel/Math.max(Math.abs(x),Math.abs(y)):r0
    return [x*radius,y*radius,depth]
  }
  const uv=p=>[.5-p[0]/(2*r0),.5-p[1]/(2*r0)]
  for(let i=0;i<n;i++){
    const a=circle(i,.349),b=circle(i+1,.349),c=circle(i,-.349),d=circle(i+1,-.349)
    u.face(a,circle(i,.349,true),circle(i+1,.349,true),b,stone)
    u.face(d,circle(i+1,-.349,true),circle(i,-.349,true),c,stone)
    u.face(a,b,d,c,wet)
    const s=circle(i,0),e=circle(i+1,0)
    u.face([0,0,0],e,s,null,stained,0,[[.5,.5],uv(e),uv(s)])
    if(i%4===0){
      const t=i*TAU/n
      const p=[Math.sin(t),Math.cos(t),0]
      u.tube(scale(p,r0*.568),scale(p,r0*.997),.027,tar,6)
    }
  }
  for(let s of [-1,1]){
    const g=new Frame(u,[0,0,.342*s],s===1?0:PI)
    rim(g,0,TAU,40,r0-.036,r0+.39,.167,.184,[ashlar,limestone,limestone])
    rim(g,0,TAU,56,r0+.376,r0+.513,.23,.237,ashlar)
    rim(g,0,TAU,56,r0+.518,r0+.653,.086,.103,limestone)
    rim(g,0,TAU,48,r0-.145,r0-.015,-.054,.128,soot)
    rim(g,0,TAU,72,r0-.081,r0+.046,.052,.157,limestone)
  }
  // The square infill ends below the roof line at its corners.
  for(let s of [-1,1]){
    const w=half+.26-panel
    const bottom=cy-panel
    f.box([s*(panel+w*.5),(haunch+bottom)*.5,end],[w,haunch-bottom,.698],stone,true,0,3.97)
    for(let t of [-1,1]){
      const z=end+.349*t
      f.face([s*panel,haunch,z],[s*(panel+w),haunch,z],[s*panel,cy+panel,z],null,stone)
    }
  }
  const floor=cy-panel
  f.box([0,floor*.5,end],[2*half+.52,floor,.698],stone,true,0,4.56)
  f.box([0,floor-.226,end],[2*half+.687,.231,.994],ashlar)
  f.box([0,1.147,end],[2*half+.529,2.304,.794],wet)
  f.obstacle(o,[2*panel,2*panel,.694],stone)
  gable(f,end,panel,cy+panel,peak)
}

const width=half+.26
const band=end*2/6,step=band*.5
const roof=mat('roofing',0x868577,2.753)
const rotwood=mat('boards',0x775741,1.88)
const bronze=mat('rust',0xbf8c4b,.783)
const oak=mat('wood',0xb38258,1.533)
const iron=mat('iron',0x555a53,.944)
function hall(f){
  const r=1.146
  for(let s of [-1,1]){
    const u=new Frame(f,[s*half,0,0],-s*PI/2)
    for(let j=0;j<6;j++){
      const x=-end+band*(j+.5)
      const g=new Frame(u,[x,0,0])
      window(g,r,7.365,2.193,haunch,j+(s===1?6:0),j===1||j===4?wet:stone)
      const w=step-r
      for(let side of [-1,1])g.box([side*(step-.5*w),haunch*.5,0],[w,haunch,.676],stone,true,0,3.164)
      g.box([0,.798,0],[band-.012,1.631,.784],wet)
      g.box([0,1.621,.007],[band,.188,1.002],ashlar)
      g.box([0,10.357,0],[band-.003,.329,.842],limestone)
      g.box([0,10.532,0],[band-.018,.116,1.041],ashlar)
      g.box([0,10.772,0],[band-.021,.294,.918],zinc)
      for(let i=-4;i<=4;i++)g.box([i*.567,10.116,-.371],[.198,.269,.182],ashlar)
      if(j>0){
        piers(u,x-step,9.936,-.644,.636,.979,stone)
        piers(u,x-step,9.174,.419,.912,.701,ashlar)
        u.box([x-step,.731,-1.36],[1.079,1.462,1.123],wet,true)
        u.beam([x-step,1.453,-1.973],[x-step,6.951,-.855],.631,.497,stone,X)
        u.beam([x-step,1.441,-2.256],[x-step,6.922,-1.137],.161,.823,limestone,X)
        u.beam([x-step,9.956,-1.397],[x-step,10.523,-.456],.215,1.168,zinc,X)
      }
      if(j%2===1){
        u.tube([x-step+.568,.361,-.629],[x-step+.568,10.282,-.629],.094,zinc,7)
        u.tube([x-step+.568,.362,-.629],[x-step+.568,.189,-1.162],.107,steel,7)
        for(let h of [.72,2.893,5.047,7.413,9.871])u.box([x-step+.568,h,-.581],[.242,.092,.37],iron)
      }
    }
    for(let j of [-1,1])piers(u,j*end,haunch,-.084,1.128,1.193,stone)
    u.box([0,haunch,-.626],[end*2+.827,.198,.424],zinc)
    u.box([0,haunch+.059,-.839],[end*2+.89,.236,.078],lead)
  }
}
function gableDoors(f){
  const q=new Frame(f,[0,0,-end],PI)
  const r=1.856,h=3.533
  lancet(q,r,h,haunch,.698,null,stone,11)
  for(let side of [-1,1]){
    const g=new Frame(q,[side*5.413,0,0])
    window(g,1.127,6.576,2.712,haunch,side>0?9:4)
    for(let [a,b] of [[r,4.286],[6.54,width]]){
      q.box([side*(a+b)*.5,haunch*.5,0],[b-a,haunch,.698],stone,true,0,4.396)
      q.box([side*(a+b)*.5,.927,.007],[b-a,1.872,.714],wet)
    }
    // Heavy doors survive on their strap hinges. A narrow edge stays across
    // the jamb so the collision still follows a door that's been left ajar.
    const t=new Frame(q,[side*(r-.11),base,-.17],side*(side===-1?-1.834:-1.307))
    for(let i=0;i<9;i++){
      t.box([-side*(i+.5)*.193,1.653,0],[.187,3.286,.133],i%4?timber:oak)
      t.box([-side*(i+.5)*.193,.536,.076],[.142,.785,.058],rotwood)
    }
    t.obstacle([-side*.868,1.653,0],[1.732,3.286,.224],timber)
    for(let z of [-.081,.082]){
      for(let y of [.219,.989,2.796,3.135]){
        t.box([-side*.868,y,z],[1.746,.148,.077],lead)
        for(let j=0;j<5;j++)t.box([-side*(j+.5)*.35,y,z*1.493],[.047,.053,.036],bronze)
      }
      t.box([-side*1.54,1.427,z],[.182,.324,.11],lead)
      t.tube([-side*1.54,1.402,z],[-side*1.54,1.389,z*2.111],.049,bronze,8)
      for(let j=0;j<12;j++){
        const p=i=>[-side*1.54+.086*Math.sin(TAU*i/12),1.307+.085*Math.cos(TAU*i/12),z*2.11]
        t.tube(p(j),p(j+1),.014,bronze,5)
      }
    }
    piers(q,side*3.083,8.346,.434,.784,.675,wet)
    q.beam([side*3.083,8.363,.878],[side*3.083,8.826,.342],.217,1.05,zinc,X)
    const post=new Frame(q,[side*3.083,0,.844])
    wallLamp(post,[0,2.998,0],[.23,.171,.081])
    q.tube([side*3.083,8.821,.477],[side*3.083,10.563,.477],.263,limestone,7,.037,true)
  }
  q.box([0,h,.103],[2*r+.07,.209,.744],timber)
  q.box([0,h+.446,.031],[2*r-.082,.745,.149],zinc)
  q.sign('parish',[0,h+.451,.113],3.417,.72)
  for(let j=-4;j<=4;j++){
    const x=.356*j
    const rise=Math.sqrt(4*r*r-(Math.abs(x)+r)**2)
    q.box([x,h+.5*(rise+.682),0],[.096,rise-.682,.175],timber)
  }
  for(let h of [7.962,8.23,10.343])q.box([0,h,.314],[width*2-.089,.153,.421],ashlar)
  gable(f,-end,width,haunch,peak)
  const dial=new Frame(q,[0,11.148,.421])
  dial.tube([0,0,-.161],[0,0,.013],1.623,lead,32,1.623,true)
  dial.sign('rosette',[0,0,.021],2.561,2.561)
  rim(dial,0,TAU,32,1.489,1.843,.191,.282,limestone)
  rim(dial,0,TAU,32,1.819,1.997,.074,.152,wet)
  for(let j=0;j<7;j++){
    const x=(j-3)*1.137
    q.box([x,9.115,.424],[.218,1.786,.198],ashlar)
    q.box([x,8.469,.454],[.352,.224,.361],limestone)
    q.tube([x,9.861,.433],[x,10.367,.439],.19,stone,7,.061)
  }
  for(let z of [-.841,.961])q.box([0,.052,z],[4.257,.281,1.688],ashlar,true,0,3.571)
}
function vault(f,z,idx){
  const u=new Frame(f,[0,0,z])
  u.box([0,10.573,0],[16.311,.397,.334],timber)
  u.box([0,10.193,0],[15.906,.333,.283],oak)
  u.box([0,13.117,0],[.328,5.857,.359],timber)
  u.box([0,13.523,0],[7.834,.292,.241],timber)
  for(let s of [-1,1]){
    u.beam([0,15.667,0],[s*8.127,10.656,0],.323,.441,timber)
    u.beam([s*1.06,10.755,0],[s*3.63,13.323,0],.182,.172,oak)
    u.beam([s*5.884,10.883,0],[s*3.693,13.255,0],.217,.194,oak)
    u.box([s*3.796,12.054,0],[.236,2.852,.251],timber)
    u.beam([s*3.569,10.043,0],[s*7.459,6.703,0],.244,.258,oak)
    const point=a=>[s*(3.561+3.858*Math.sin(a)),6.794+3.115*Math.cos(a),0]
    for(let j=0;j<12;j++)u.beam(point(j*PI/24),point((j+1)*PI/24),.198,.306,timber)
    for(let x of [1.156,5.36,7.343]){
      u.box([s*x,10.369,0],[.236,.838,.374],iron)
      for(let y of [10.169,10.563])u.tube([s*x,y,-.215],[s*x,y,.215],.041,bronze,7,.044,true)
    }
    for(let j=0;j<7;j++)u.box([s*(j*.998+.49),9.987,0],[.127,.139,.316],timber)
    for(let x of [7.105,7.555]){
      u.tube([s*x,.324,0],[s*x,8.097,0],.204,limestone,10)
      u.obstacle([s*x,3.267,0],[.369,6.54,.369],limestone)
      for(let y of [.391,.582,.741,6.59,6.834,7.117])u.tube([s*x,y-.099,0],[s*x,y+.103,0],.241+(y===.391?.153:0),ashlar,10,.263,true)
    }
  }
  if(idx%2===0){
    u.tube([0,8.774,0],[0,10.019,0],.031,iron,8)
    u.tube([0,8.562,0],[0,8.927,0],.119,bronze,8,.036,true)
  }
}
function ceiling(f){
  const e=8.943
  const y=x=>peak-(peak-haunch)*x/width
  const r=random(6139)
  for(let side of [-1,1]){
    const point=(x,z,h=0)=>[x*side,y(x)+h,z]
    for(let j=0;j<6;j++){
      const z=(j-2.5)*band
      for(let k=0;k<4;k++){
        const a=e*k/4,b=e*(k+1)/4
        if((side===1&&j===1&&k<2)||(side===-1&&j===4&&k===3)){
          // Two bays were stripped by the wind. Underlay and a row of
          // loose planks are still caught in the exposed common rafters.
          for(let i=0;i<14;i++){
            const Z0=z+band*(i+.5-7)/14
            const x=a+(b-a)*r(0.1,.98)*(i<6?.89:.31)
            f.beam(point(a,Z0),point(x,Z0,r(-.17,.183)),.206,band/14-.034,rotwood)
            if(i%7===3)f.beam(point(a,Z0),point(x-.083,Z0+.13,-1.8),.128,.352,rotwood)
          }
          continue
        }
        f.beam(point(a,z,.056),point(b,z,.056),.186,band+.014,roof)
        f.beam(point(a,z,-.103),point(b,z,-.103),.164,band+.007,rotwood)
      }
      for(let j=-3;j<=3;j++){
        const t=z+j*band/7
        f.beam(point(0,t,-.255),point(e-.051,t,-.255),.163,.113,timber)
      }
    }
    for(let x of [1.185,2.341,4.113,6.116,7.49])f.box(point(x,0,-.301),[.219,.314,end*2+.694],oak)
    for(let j=0;j<=6;j++){
      const z=(j-3)*band
      f.beam(point(0,z,.137),point(e,z,.137),.132,.127,zinc)
    }
    for(let s of [-1,1]){
      f.beam(point(0,s*(end+.33)),point(e,s*(end+.33)),.642,.784,ashlar)
      f.beam(point(0,s*(end+.364),.316),point(e,s*(end+.364),.316),.144,.883,limestone)
      f.beam(point(0,s*(end+.364),.401),point(e,s*(end+.364),.401),.122,.906,zinc)
    }
  }
  f.tube([0,peak+.134,-end-.744],[0,peak+.134,end+.744],.211,zinc,8,.211,true)
  for(let j=1;j<=5;j++)vault(f,-end+j*band,j)
  for(let s of [-1,1]){
    f.tube([0,peak+.327,s*(end+.149)],[0,peak+1.665,s*(end+.149)],.343,limestone,8,.091,true)
    f.box([0,peak+2.08,s*(end+.149)],[.186,1.832,.138],zinc)
    f.box([0,peak+2.43,s*(end+.149)],[1.028,.186,.14],zinc)
  }
}
export function parish(w){
  const f=new Frame(w,site,heading)
  w.rooms.push({name:'parish',p:f.at([0,6.853,0]),yaw:heading,half:[half,6.941,end]})
  f.box([0,.052,0],[half*2+.57,.288,2*end+.53],mat('cobbles',0xbbafa2,1.732),true,0,5.371)
  mariners(f)
  hall(f)
  gableDoors(f)
  ceiling(f)
  remembrance(f)
  bellTower(w,f)
  churchyard(f)
}

