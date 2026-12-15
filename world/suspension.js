// Echo Rock was supplied by hand carts. Two saddles carry the main
// wire ropes and a ladder of short hangers carries the timber roadway.
import {mat,M,PI,X,Y,Z,add,mix,random,steel,tar} from './build.js'
import {Frame,steps} from './frame.js'
import {guard,westPath} from './wharf.js'
import {wallZ} from './channel.js'
import {coil,reel,mooring} from './seamanship.js'
import {wallLamp} from './objects.js'
import {lens} from './receivers.js'

export const deck=2.59
export const spur=-134.25
export const nearEdge=-132.05
const paint=mat('iron',0x7a6b59,1.369)
const rail=mat('rust',0xb6a379,.724)
const grey=mat('cement',0x989384,2.37)
const safety=mat('grime',0xe4a448,1.136)
const tideMark=mat('moss',0x63796d,2.71)
const boards=[0x92836e,0xb3a28c,0x909791,0x8f8e7f,0x82776c].map(c=>mat('boards',c,2.672))
const gate=westPath-3.902
const flight=4.018
const start=gate-flight
const end=spur+3.094
const span=start-end
const sides=[-1,1]

function trestle(f,d,i){
  const top=6.73
  for(const side of sides){
    const x=side*1.692
    f.box([x,-3.648,-d],[1.254,6.712,1.22],grey)
    f.box([x,-.482,-d],[1.468,.349,1.599],M.stone)
    f.box([x,-4.187,-d],[1.284,1.349,1.273],tideMark)
    for(let k=0;k<6;k++){
      const h=-2.684+k*1.497
      f.box([x,h,-d],[.456,1.49,.258],paint)
      f.box([x,h,-d],[.256,1.49,.543],rail)
      f.box([x,h-.636,-d],[.612,.171,.702],steel)
      f.box([x,h-.522,-d],[.57,.058,.64],tar)
      for(const z of [-.236,.236])f.box([x,h,-d+z],[.53,1.496,.058],M.rust)
    }
    f.box([x,5.976,-d],[.417,1.812,.543],paint)
    for(let k=0;k<2;k++){
      const z=-d+(k?-.321:.321)
      f.tube([x-.154,top,z],[x+.154,top,z],.286,rail,13,.286,true)
      f.box([x,top-.318,z],[.674,.106,.559],tar)
    }
    f.tube([x,top-.472,-d],[x,top+.413,-d],.108,steel,8)
    f.tube([x,top+.391,-d],[x,top+.617,-d],.124,lens(),10,.088,true)
    f.detail(53,()=>{
      for(let j=0;j<6;j++)for(const face of sides)for(const dir of sides){
        const a=[x+.187*dir,.812+j*.866,-d+.316*face]
        f.tube(a,add(a,Z,.048*face),.048,tar,6,.042,true)
        f.tube(add(a,Y,.182),add(add(a,Y,.182),Z,.048*face),.048,steel,6,.042,true)
      }
    })
    // The landing turns north. Carry both backstays over head height
    // until they meet the buttresses behind the pedestrian rail.
    const foot=i?[side*2.629,2.087,-d-5.702]:[x,-2.872,-d+5.452]
    if(i){
      const centre=[foot[0],0,foot[2]]
      f.box(centre,[.667,3.731,.65],grey,true)
      f.box(add(centre,Y,1.843),[.741,.281,.773],rail)
      f.tube(add(foot,X,-.223),add(foot,X,.223),.164,tar,9,.163,true)
      f.beam(add(centre,Y,.33),add(foot,Z,.423),.179,.192,steel,X)
    }
    f.cable([x,top+.141,-d],foot,.337,.044,tar,10)
    f.beam([x,3.822,-d],[0,5.681,-d],.193,.251,steel,Z)
    f.beam([x,3.417,-d],[side*.973,5.582,-d],.091,.134,rail,Z)
    f.obstacle([x,2.876,-d],[.528,5.711,.566],rail)
  }
  for(const h of [5.652,6.377])f.box([0,h,-d],[3.521,.137,.351],rail)
  for(let k=0;k<8;k++)f.beam([-1.562+k*.39,k%2?5.629:6.407,-d],[-1.562+(k+1)*.39,k%2?6.407:5.629,-d],.113,.092,steel,Z)
}

function passage(f){
  const r=random(715443)
  const arch=t=>-4*t*(1-t)
  const level=t=>arch(t)*.382
  const cables=t=>6.873+arch(t)*4.279
  const count=16,each=span/count
  const at=(x,t,h=0)=>[x,level(t)+h,-span*t]
  for(let i=0;i<count;i++){
    const a=i/count,b=(i+1)/count
    const p=at(0,a),q=at(0,b)
    const run=level(b)-level(a)
    const pitch=Math.atan2(run,each)
    f.obstacle(add(mix(p,q,.5),Y,-.137),[3.142,.274,Math.hypot(each,run)],M.boards,0,pitch)
    const wood=i===8?M.wood:boards[Math.floor(r()*boards.length)]
    f.beam(at(-1.842,a,-.211),at(1.842,a,-.211),.246,.294,rail,Z)
    for(const x of [-1.381,0,1.381])f.beam(at(x,a,-.142),at(x,b,-.142),.213,.166,paint,X)
    for(let m=0;m<6;m++){
      const t=(i+(m+.5)/6)/count
      const centre=at(r(-.039,.039),t,r(-.064,-.047))
      const material=r()<.41?wood:boards[Math.floor(r()*boards.length)]
      const yaw=r(-.005,.005)
      const axes=[[Math.cos(yaw),0,Math.sin(yaw)],[0,Math.cos(pitch),Math.sin(pitch)],[-Math.sin(yaw),-Math.sin(pitch),Math.cos(pitch)]]
      f.cuboid(centre,axes,[r(3.112,3.283),.111,each/6-.013],material)
      f.detail(23,()=>{
        for(const side of sides)for(const dz of [-.069,.069]){
          const head=add(at(side*1.338,t,.007),Z,dz)
          f.tube(head,add(head,Y,.012),.022,tar,6,.018,true)
        }
      })
    }
    for(const s of sides){
      const x=s*1.446
      const post=t=>at(x,t,1.14)
      const h=t=>[s*1.657,cables(t),-span*t]
      f.tube(at(x,a,-.188),post(a),.057,tar,7,.048)
      f.tube(post(a),post(b),.046,rail,8)
      f.tube(at(x,a,.103),at(x,b,.103),.051,steel,6)
      for(let k=1;k<5;k++){
        const t=k*.2
        f.cable(at(x,a,t),at(x,b,t),.036,.0097,tar,4)
      }
      f.obstacle(at(x,(a+b)*.5,.587),[.117,1.246,each+.025],tar,0,pitch)
      for(let k=0;k<3;k++){
        const u=(i+k/3)/count,v=u+1/(count*3)
        f.tube(h(u),h(v),.054,tar,9,.054,true)
        f.tube(add(h(u),X,.093*s),add(h(v),X,.093*s),.042,steel,7)
      }
      if(i>0){
        const foot=at(s*1.697,a,-.377)
        f.tube(h(a),foot,.024,tar,7)
        f.tube(h(a),add(h(a),Y,-.197),.067,rail,7,.052,true)
        f.tube(add(foot,Y,.817),add(foot,Y,.391),.053,steel,7,.043,true)
        f.tube(add(foot,Y,.428),foot,.044,paint,7,.081,true)
        if(i%3===0)f.tube(at(x,a,1.144),at(x,a,1.219),.053,lens(),9,.047,true)
      }
    }
  }
  trestle(f,0,0)
  trestle(f,span,1)
}

export function crossing(w){
  const f=new Frame(w,[gate,0,wallZ],PI/2)
  steps(f,0,.13,0,3.117,deck-.13,12,flight/12,M.stone)
  for(const side of sides){
    f.box([side*1.674,-2.838,-2.008],[.398,5.429,4.087],grey)
    f.beam([1.518*side,-.209,0],[1.518*side,deck-.31,-4.016],.382,.397,steel,X)
    f.obstacle([1.491*side,1.951,-2.007],[.176,1.61,4.813],rail,0,Math.atan2(deck-.13,4.017))
    f.box([side*1.669,1.866,-.079],[.196,3.457,.224],rail,true)
  }
  f.box([0,3.453,-.081],[3.58,.891,.214],tar)
  for(const y of [3.024,3.879])f.box([0,y,.031],[3.653,.053,.033],safety)
  f.sign('echoGate',[0,3.454,.031],3.417,.803)
  wallLamp(f,[-1.633,2.471,.026],[.122,.076,.04])
  passage(new Frame(w,[start,deck,wallZ],PI/2))
  const z=wallZ
  w.box([spur,-1.594,z],[6.188,8.368,6.222],grey,true,0,3)
  w.box([spur,deck-.367,z],[6.369,.292,6.398],M.stone)
  w.box([spur,-1.509,z],[6.331,1.46,6.304],tideMark)
  const west=spur-2.997,east=spur+2.997,y=deck,north=z-3.004,south=z+3.004
  const left=spur-1.627,right=spur+1.627
  guard(w,[west,y,south],[east,y,south])
  guard(w,[west,y,south],[west,y,north])
  guard(w,[west,y,north],[left,y,north])
  guard(w,[right,y,north],[east,y,north])
  for(let i of sides)guard(w,[east,y,z+i*1.552],[east,y,z+i*3.004])
  const mid=(north+nearEdge)/2
  w.box([spur,y-.216,mid],[3.414,.432,north-nearEdge],M.wood,true,0,4)
  for(let i=0;i<28;i++){
    const l=(north-nearEdge)/28
    w.box([spur,y-.041,north-(i+.5)*l],[3.449,.107,l-.016],boards[(i*7+i%3)%boards.length])
  }
  for(const x of [left,right]){
    guard(w,[x,y,north],[x,y,nearEdge])
    for(let i=0;i<3;i++){
      const v=north-1.816-i*2.309
      w.tube([x,-2.886,v],[x,deck+.145,v],.194,M.bark,9,.136,true)
      w.tube([x,-1.439,v],[x,-.736,v],.215,tideMark,8)
      w.tube([x,y-.227,v],[x,y+.064,v],.173,rail,9)
    }
    w.beam([x,y-.397,north],[x,y-.397,nearEdge],.39,.25,steel,X)
  }
  for(const x of [west,east])w.prop('coast_land_rocks_02',[x,-2.31,z+.551],.28,1.05)
  reel(w,[west+.936,y,z+.457],PI/2,.841)
  coil(w,[west+1.784,y,z+1.811],.419)
  mooring(w,[east-1.341,y,south-.39])
  w.prop('lifebuoy',[west+.189,y+.471,z-1.526],PI/2,.984)
}
