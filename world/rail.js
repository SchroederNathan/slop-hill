import {M,mat,PI,X,Y,Z,steel,tar,add,scale,mix,random} from './build.js'
const jade=mat('rust',0x53978b,1.86),dark=mat('plate',0x516566,1.65)
const copper=mat('plate',0xb87e51,2.93)
const oxide=mat('iron',0xa5734e,2.7)
function pier(w,x){
  for(const z of [.86,6.12]){
    w.box([x,.537,z],[1.786,1.073,1.665],M.stone,true,0,6)
    w.box([x,1.081,z],[1.661,.176,1.507],M.cement)
    w.box([x,1.213,z],[1.296,.166,1.27],oxide)
    w.box([x,3.535,z],[.702,4.722,.684],jade,true)
    for(const s of [-1,1]){
      w.box([x+s*.351,3.584,z],[.085,4.712,.861],dark)
      w.box([x,3.584,z+s*.342],[.847,4.711,.078],jade)
      w.beam([x,3.693,z],[x+2.35*s,5.881,z],.222,.36,steel)
      w.beam([x,4.38,z],[x+2.3*s,5.873,z],.146,.416,jade)
    }
    w.box([x,5.756,z],[1.231,.392,1.172],M.rust)
    w.box([x,5.923,z],[1.454,.184,1.414],dark)
    w.sign('stripe',[x,1.897,z+.394],.78,1.273)
    w.detail(42,()=>{
      for(let i=0;i<12;i++)for(let s of [-1,1]){
        const a=[x+s*.273,1.465+i*.351,z+.377]
        w.tube(a,add(a,Z,.046),.036,oxide,6,.026,true)
      }
    })
  }
  w.box([x,6.048,3.49],[.99,.668,7.682],jade)
  for(let side of [-1,1])w.beam([x,3.46,3.5+side*2.63],[x,6.024,3.47+side*.42],.343,.405,dark,X)
}
export function railway(w){
  const rng=random(451)
  for(const side of [-1,1]){
    const edge=side<0?-7.81:9.442
    for(let i=0;i<10;i++){
      const a=edge+side*14*i,x=a+7*side,b=x+7*side
      pier(w,x-3.14*side)
      w.box([x,7.283,3.49],[14,.442,7.5],M.stone,true,0,3)
      for(const z of [.386,2.5,4.66,6.624]){
        w.box([x,6.685,z],[14,.979,.127],jade)
        for(let t of [6.142,7.14])w.box([x,t,z],[14,.125,.442],dark)
        for(let j=0;j<9;j++)w.box([a+side*1.57*j,6.698,z],[.073,.992,.4],steel)
      }
      for(const s of [-1,1]){
        const z=3.49+s*3.594
        for(let j=0;j<7;j++){
          const p=a+side*j*2
          if(i>=7&&i<9&&s===-1)continue
          // Leave the stair landing and the boarding gangway open.
          if(side<0&&((i===0&&s===1&&(j===4||j===5))||
            (i===1&&s===-1&&(j===1||j===2))))continue
          for(let y of [7.484,8.748])w.box([p+side,y,z],[2,.164,.182],jade)
          w.box([p,8.086,z],[.1,1.247,.127],steel)
          w.beam([p,7.47,z],[p+side*2,8.74,z],.084,.085,jade)
          w.beam([p,8.74,z],[p+side*2,7.47,z],.084,.085,jade)
          w.obstacle([p+side,8.099,z],[2,1.289,.13],steel)
        }
      }
      for(const z of [1.246,2.687,4.293,5.734])w.box([x,7.666,z],[14,.135,.086],M.iron)
      for(let j=0;j<20;j++)w.box([a+side*(j+.5)*.7,7.574,3.494],[.172,.113,5.976],M.boards)
      const post=[x,7.47,.275]
      w.tube(post,add(post,Y,5.74),.115,steel,8,.078,true)
      w.beam(add(post,Y,5.35),[x,12.82,6.394],.142,.134,steel,X)
      w.beam(add(post,Y,4.084),[x,12.82,2.142],.116,.11,steel,X)
      if(i<9)for(const z of [1.97,5.02])w.cable([x,12.62,z],[x+side*14,12.62,z],.476,.026,tar)
    }
    // Twisted rails, snapped rebar, and bundles of hanging catenary wire.
    for(let i=0;i<28;i++){
      const z=rng(.183,6.75),y=rng(7.12,7.44)
      const p=[edge,y,z],b=[edge-side*rng(.54,2.3),rng(6.92,7.72),z+rng(-.146,.155)]
      w.tube(p,b,.027,oxide,6)
      w.tube(b,add(b,[-side,rng(-2,.3),.12],rng(.236,1.87)),.026,oxide,6)
    }
    for(const z of [.286,2.6,6.667]){
      w.beam([edge,6.632,z],[edge-side*rng(1.986,4.748),rng(3.198,5.74),z+.461],.743,.367,jade)
      const p=[edge,7.599,z]
      w.cable(p,add(p,[-side,-.894,.15],4.723),.421,.072,steel)
    }
    w.cable([edge+side*7,12.69,1.52],[edge-side*3.284,2.566,3.609],2.274,.049,tar)
  }
  for(let i=0;i<4;i++)w.cable([-10.28,8.482,6.992+i*.145],[10.717,9.94,6.349+i*.136],2.304+i*.734,.029,tar,20)
  w.sign('elevated',[-14.25,6.786,6.937],8.28,1.086)
}
