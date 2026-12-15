// Echo Rock was a boat shed before the survey moved in. The new gallery
// retained the slip rails, roof trusses and a strip of the old tile dado.
import {recordingPost} from './recorder.js'
import {collection} from './collection.js'
import {specimen} from './specimen.js'
import {M,mat,PI,X,Y,Z,add,scale,random,steel,tar,glass} from './build.js'
import {Frame} from './frame.js'
import {lamp,wallLamp,green} from './objects.js'
import {drape} from './reclamation.js'

const old=mat('cement',0xb8b7ac,3.93)
const tin=mat('roofing',0x818989,2.06)
const roof=mat('pitch',0x625c54,2.86)
const wood=mat('wood',0x826245,3.38)
const dry=mat('boards',0x8c7864,2.371)
const rail=mat('rust',0x9eaa9e,2.31)
const tile=mat('tile',0x88aaa7,1.389)
const bleach=mat('stucco',0xb9b19d,3.491)
const sides=[-1,1],end=12.496,front=8.86,interval=4.632
const back=front-4*interval
const depth=front-back
const height=x=>5.623+5.133*(1-(x/end)**2)
const curve=(x,z,h=0)=>[x,height(x)+h,z]

function column(f,x,z){
  const sign=Math.sign(x)
  f.box([x,1.349,z],[.781,2.695,.917],old,true,0,2.7)
  f.box([x,2.692,z],[.904,.139,1.057],M.stone)
  f.box([x,4.171,z],[.481,3.962,.497],steel)
  for(const side of sides){
    f.box([x+side*.263,4.176,z],[.109,3.822,.673],rail)
    f.box([x+side*.267,2.855,z],[.14,.34,.694],tar)
    f.box([x,5.535,z+side*.229],[.591,.183,.272],wood)
  }
  f.box([x,5.388,z],[.93,.317,.963],rail)
  f.beam([x,3.129,z],curve(x-sign*3.379,z,-.644),.367,.548,wood,Z)
  f.beam([x,3.765,z],curve(x-sign*3.379,z,-.644),.072,.541,rail,Z)
  f.detail(42,()=>{
    for(let i=0;i<5;i++){
      const y=3.021+i*.491
      for(let dir of sides){
        const p=[x-sign*.333,y,z+dir*.19]
        f.tube(p,add(p,X,-.059*sign),.039,steel,6,.046,true)
      }
    }
  })
}

function supports(f){
  for(let i=0;i<=4;i++){
    const z=front-i*interval
    for(let sign of sides)column(f,sign*end,z)
    const slices=24
    for(let j=0;j<slices;j++){
      const a=(2*j/slices-1)*end,b=(2*(j+1)/slices-1)*end
      const p=h=>curve(a,z,h),q=h=>curve(b,z,h)
      for(const h of [-.141,-.955])f.beam(p(h),q(h),.217,.292,wood,Z)
      for(const h of [-.237,-.842])f.beam(p(h),q(h),.238,.056,rail,Z)
      f.beam(p(-.139),p(-.945),.128,.116,green,Z)
      for(let s of sides){
        const u=scale(Z,s*.111)
        f.beam(add(p(j%2?-.174:-.927),u,1),add(q(j%2?-.927:-.174),u,1),.067,.095,rail,Z)
      }
    }
    if(i===2)continue // Clear the ribs underneath the centre truss.
    f.tube([-end,5.251,z],[end,5.251,z],.027,tar,6)
    for(const x of [-9.021,-4.463,0,4.463,9.021]){
      f.tube([x,5.25,z],curve(x,z,-.916),.023,tar,7)
      f.tube([x,5.158,z],[x,5.414,z],.056,rail,7)
    }
  }
  for(let i=0;i<=24;i++){
    const x=(i/12-1)*end
    if(Math.abs(x)<4.05&&i%2)continue
    f.beam(curve(x,back-.711),curve(x,front+1.431),.121,.227,wood,X)
    if(i%4===0)f.beam(curve(x,back-.729,-.145),curve(x,front+1.433,-.145),.091,.092,rail,X)
  }
}

function canopy(f){
  const r=random(789473)
  const lookout=f.lookout([0,6.191,-.053])
  const pane={...glass,lookout}
  // Broken lights over the ribs of the specimen are open to the sky.
  for(let i=0;i<4;i++){
    const z0=front-i*interval+(i===0?1.366:0)
    const z1=front-(i+1)*interval-(i===3?.631:0)
    for(let j=0;j<24;j++){
      const x=(j/12-1)*end,x2=((j+1)/12-1)*end
      const window=j>=8&&j<16
      const ruin=i===2&&j<8&&j>2||i===1&&j>=15&&j<21
      const open=ruin?r()<.573:window?r()<.463:false
      if(!open){
        const rise=window?.042:.162
        const a=curve(x,z0,rise),b=curve(x2,z0,rise),c=curve(x2,z1,rise),d=curve(x,z1,rise)
        f.face(a,b,c,d,window?pane:roof)
        if(!window){
          const h=-.096
          f.face(curve(x,z1,h),curve(x2,z1,h),curve(x2,z0,h),curve(x,z0,h),i===1&&j%7===0?bleach:tin)
        }
      }else if(r()<.7){
        const t=z1+(z0-z1)*r(.18,.948)
        f.face(curve(x,z0,.019),curve(x2,z0,.019),curve(x2,z0-r(.06,.69),.019),
          curve(x,t,.019),window?pane:tin)
        if(window){
          f.face(curve(x,z1,.022),curve(x2,z1,.022),curve(x+r(.137,.819),z1+r(.123,1.802),.022),null,pane)
        }else{
          const a=curve(x,z0,-.037),b=curve(x2,z0,-.037)
          f.face(a,b,add(b,[0,-1.714,-.461],1),add(a,[-.44,-1.419,-.968],1),M.rust)
        }
      }
      if(window||ruin){
        f.beam(curve(x,z1,.084),curve(x,z0,.084),.072,.074,rail,X)
        for(let k=1;k<=3;k++){
          const z=z0+(z1-z0)*k*.25
          f.beam(curve(x,z,.078),curve(x2,z,.078),.071,.052,rail,Z)
        }
      }
    }
  }
  for(const z of [front+1.408,back-.673]){
    for(let i=0;i<24;i++){
      const x=(i/12-1)*end,y=((i+1)/12-1)*end
      f.beam(curve(x,z),curve(y,z),.153,.417,rail,Z)
    }
  }
  for(const side of sides)for(const z of [front,back]){
    f.cable([end*side,5.842,z],[end*side,5.913,z-Math.sign(z)*9.291],.621,.041,tar,21)
  }
}

function windowStrip(f,a,b,low,high,n,r,k,broken=.211){
  const glassware={...glass,lookout:k}
  for(const y of [low,high])f.box([(a+b)/2,y,0],[b-a,.12,.156],rail)
  const width=(b-a)/n
  for(let i=0;i<n;i++){
    const x=a+width*i,x2=x+width,z=.013
    f.box([x,(low+high)/2,0],[.09,high-low,.13],tar)
    const h=(high-low)*.694+low
    f.box([x+width*.5,h,0],[width,.068,.128],rail)
    const cut=r()
    if(cut<broken){
      const split=x+width*r(.206,.843)
      f.face([x,h,z],[split,h,z],[x,h-r(.244,.877),z],null,glassware)
      f.face([x2,low,z],[x,low,z],[x,low+r(.015,.246),z],[x2,low+r(.083,.566),z],glassware)
    }else f.rect([x,low,z],[width,0,0],[0,h-low,0],glassware)
    if(r()>.218)f.rect([x,h,z],[width,0,0],[0,high-h,0],glassware)
  }
  f.box([b,(low+high)/2,0],[.09,high-low,.13],tar)
}

function wall(f,r){
  for(const s of sides){
    const u=new Frame(f,[s*end,0,(front+back)*.5],s*PI/2)
    const k=u.lookout([s*2.3,2.203,-.071])
    u.box([0,.516,0],[depth,1.036,.338],tile,true,0,3)
    u.box([0,1.054,.012],[depth,.154,.482],old)
    u.box([0,4.957,0],[depth,1.093,.278],tin)
    for(let j=0;j<4;j++){
      const x=interval*(j-2),off=x+.5*interval
      if(j===0&&s===1||j===2&&s===-1){
        u.box([off,2.828,-.127],[interval,3.444,.392],bleach,true,0,3.9)
        u.box([off,1.398,-.344],[interval,.64,.086],tile)
      }else{
        windowStrip(u,x+.131,x+interval-.131,1.139,4.447,5,r,k)
        u.obstacle([off,2.633,0],[interval-.071,3.119,.086],steel)
      }
      u.box([off,5.592,.327],[interval,.161,.788],rail)
    }
    for(let j=0;j<3;j++){
      const x=(j-1)*interval
      u.tube([x,.047,.493],[x,5.668,.493],.106,green,8)
      for(let k=0;k<4;k++)u.tube([x,.35+1.391*k,.493],[x,.451+1.391*k,.493],.132,rail,9)
    }
  }

  const u=new Frame(f,[0,0,front])
  const k=u.lookout([2.71,2.338,.534])
  for(const [a,b] of [[-end,1.13],[5.299,end]]){
    u.box([(a+b)/2,.718,0],[b-a,1.432,.483],tile,true,0,3.42)
    u.box([(a+b)/2,1.432,.016],[b-a,.156,.584],old)
    windowStrip(u,a,b,1.481,4.258,Math.floor((b-a)/1.018),r,k,.416)
    u.obstacle([(a+b)/2,2.859,0],[b-a,2.81,.138],old)
  }
  u.box([0,4.914,0],[end*2,1.312,.677],old,true,0,3.134)
  u.box([0,4.294,.371],[end*2,.166,.287],tar)
  u.box([1.136,2.165,0],[.413,4.363,.833],bleach,true,0,3.69)
  u.box([5.292,2.165,0],[.418,4.363,.822],bleach,true,0,3.69)
  u.box([-.117,4.977,.37],[12.752,1.596,.077],green)
  u.sign('echoSurvey',[-.117,4.965,.417],12.72,1.562)
  const door=new Frame(u,[5.069,0,.15],1.04)
  door.box([-1.072,1.931,.04],[2.14,3.86,.198],dry,true)
  for(const x of [-1.992,-.132])door.box([x,1.931,.173],[.171,3.863,.089],green)
  for(const h of [.226,3.637])door.box([-1.071,h,.181],[2.101,.189,.069],green)
  door.beam([-.166,3.613,.186],[-1.939,.284,.186],.128,.099,green,Z)
  door.tube([-1.832,1.131,.251],[-1.832,1.442,.251],.033,rail,7)
  for(const x of [1.147,5.282])wallLamp(u,[x,2.941,.434],[.168,.106,.049])
  for(const s of sides)for(let j=0;j<5;j++){
    const x=9.47-j*1.896
    const h=height(x)-1.309
    if(h<5.824)continue
    windowStrip(u,x*s-.94,x*s+.94,5.511,h,2,r,k,.276)
  }
  for(const s of sides){
    const x=s*9.612
    for(let i=0;i<7;i++)u.beam([x-2.674,1.757+i*.327,.18],[x+1.711,1.613+i*.327,.18],.047,.216,i===6?wood:dry,Z)
  }
  const v=new Frame(f,[0,0,back],PI)
  for(const s of sides){
    const mid=s*9.381
    v.box([mid,.743,0],[6.228,1.499,.392],tile,true,0,3)
    v.box([mid,3.429,.09],[6.228,3.987,.196],tin,true)
    v.box([s*6.239,2.523,.051],[.392,5.119,.494],old,true)
    v.beam([s*6.171,3.728,0],[s*4.64,4.998,.122],.143,.226,rail,Z)
  }
  v.box([0,5.177,.046],[24.919,.667,.478],old)
  v.box([0,4.891,.198],[24.926,.184,.237],green)
  const over=new Frame(f,[1.697,0,back-1.779])
  over.box([0,4.496,0],[13.668,.281,3.711],tin)
  for(const s of sides){
    const a=s*6.683
    over.box([a,2.178,-1.728],[.213,4.449,.241],green,true)
    over.beam([a,3.033,-1.72],[a,4.34,-.437],.197,.188,steel,X)
    over.beam([a,3.14,-1.72],[a-s*1.177,4.351,-1.72],.157,.176,steel,Z)
  }
  over.box([0,4.229,-1.723],[13.644,.326,.191],steel)
  over.box([0,4.269,1.632],[13.664,.294,.224],green)
  over.box([0,3.951,1.642],[4.606,1.224,.161],old)
  over.sign('echoDocks',[0,3.951,1.729],4.534,1.179)
}

export function research(w,f){
  supports(f)
  canopy(f)
  specimen(f,height)
  wall(f,random(9725))
  const g=random(229)
  for(const x of [-9.971,6.8,10.213])drape(f,[x,height(x)-.651,front+1.344],0,g(3.119,4.493),g(2.191,5.923),g)
  for(const x of [-8.326,8.326])for(const j of [0,2,4]){
    const z=front-j*interval
    lamp(f,[x,3.817,z],.349,1.431,j===2||x<0&&j===4?[.386,.213,.083]:null)
  }
  f.cable([-11.133,5.231,2.33],[-3.116,8.884,1.244],2.347,.027,tar,14)
  f.cable([9.736,7.021,-1.901],[12.211,5.402,-5.678],2.616,.022,tar,14)
  collection(f)
  recordingPost(f)
  w.rooms.push({name:'echo',p:f.at([0,4.533,(front+back)*.5]),half:[end,4.813,depth*.5],yaw:f.yaw,shelter:.862})
}
