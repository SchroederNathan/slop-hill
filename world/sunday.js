// Sunday. A suspended fin-whale mount. +Z runs from the skull to the tail.
// The vertebrae, processes, ribs, jaws and four digits of each forelimb are
// distinct, with fine iron rods tying the separate parts to the exhibition.
import {PI,TAU,mat,add,mix,sub,len,unit,cross,scale,X,Y,Z,tar,steel,random} from './build.js'

const outer=mat('grime',0xe2d4ac,.618)
const bone=mat('grime',0xf5e8ca,.847)
const end=mat('cement',0xbdad8b,.391)
const cream=mat('stucco',0xeae4ce,1.728)
const dark=mat('iron',0x453923,.386)

// Transport the oval cross-section by projecting the previous X axis onto
// the new tangent plane. This keeps the seams continuous around bent ribs.
function curved(w,points,radii,m,ratio=1,count=6,initial=X){
  let old,axis=initial,previousNormals
  for(let i=0;i<points.length;i++){
    const p=points[i]
    const n=unit(sub(points[Math.min(i+1,points.length-1)],points[Math.max(0,i-1)]))
    const v=unit(cross(n,axis))
    axis=unit(cross(v,n))
    const normals=[],ring=[]
    for(let j=0;j<count;j++){
      const theta=j/count*TAU
      const u=scale(axis,Math.cos(theta)),h=Math.sin(theta)
      ring.push(add(p,add(u,v,ratio*h),radii[i]))
      normals.push(unit(add(u,v,h/ratio)))
    }
    for(let j=0;j<count;j++){
      const k=(j+1)%count
      if(old)w.face(old[j],old[k],ring[k],ring[j],m,0,null,[previousNormals[j],previousNormals[k],normals[k],normals[j]])
      if(i===0)w.face(p,ring[k],ring[j],null,end)
      else if(i===points.length-1)w.face(p,ring[j],ring[k],null,end)
    }
    old=ring;previousNormals=normals
  }
}
function boneBetween(w,a,b,r){
  const p=t=>mix(a,b,t)
  curved(w,[a,p(.125),p(.48),p(.89),b],[r*.986,r,r*.631,r*.933,r*.916],bone,1,6,Math.abs(b[0]-a[0])<len(sub(b,a))*.776?X:Y)
}
function path(t){
  const y=6.737+.456*Math.sin(t*4.68)+.237*Math.sin(t*8.23)
  return [.93*t*t*Math.sin(5.728*t),y,-4.982+14.356*t]
}
function column(w){
  const N=61,r=random(7465)
  const place=i=>.5*(1-Math.cos(i/N*PI))*.37+.63*i/N
  for(let i=0;i<N;i++){
    const t=place(i),a=path(t),b=path(place(i+1))
    const p=mix(a,b,.5),d=.174*(1+.281*Math.sin(PI*t))*(1.-.878*t**3)
    const h=.359+.491*Math.sin(t*PI)-.333*t
    w.tube(a,b,d*.86,end,9,d*.86,true)
    w.tube(mix(a,b,.136),mix(a,b,.929),d,i%3===0?bone:outer,9,d*.983,true)
    w.tube(mix(a,b,.091),mix(a,b,.134),d*1.046,cream,9,d*1.041)
    if(i>=56)continue
    const apex=add(p,[0,1.,.406],h)
    const base=add(p,Y,d*.6)
    w.tube(base,apex,d*.476,bone,6,d*.193,true)
    w.tube(add(apex,[0,-.051,-.091],1),add(apex,Z,.027),d*.197,outer,7,d*.243,true)
    for(let s of [-1,1]){
      const wing=add(p,[s*(.288+.43*Math.sin(3.363*t)),.008,.126],1-t*t)
      w.tube(add(p,X,s*d*.611),wing,d*.437,outer,6,d*.173,true)
      w.tube(wing,add(wing,Y,r(.053,.097)),d*.196,bone,6,d*.194,true)
      if(t>.526&&t<.841)w.tube(add(p,X,s*d*.743),add(p,[0,-1,.633],.36*(1-t)),.033,outer,5,.019,true)
    }
  }
  // Fifteen pairs sweep slightly backwards. An open sternum hangs below.
  for(let k=0;k<15;k++){
    const t=k/15
    const q=.039+.287*t
    const a=path(q),size=.731+.576*Math.sin(.185+t*PI)-.399*t**3
    const depth=2.641*size*(1.-.23*t),width=1.374*size
    for(let s of [-1,1]){
      const at=(x,y,z)=>add(a,[s*x*width,y*depth,z*(.682+t*.897)],1)
      curved(w,[at(.178,.007,0),at(.453,.008,-.013),at(.773,-.108,.019),at(.978,-.331,.111),
        at(1,-.602,.246),at(.89,-.835,.491),at(.686,-.951,.656),at(.381+.221*t,-.99,.778)],
        [.093,.064,.063,.056,.061,.058,.043,.024].map(v=>v*(1.13-.31*t)),k%4?bone:outer,1.438,7,Z)
    }
  }
}
function skull(w){
  const occ=path(0)
  const at=(x,y,z)=>add(occ,[x,y,z],1)
  curved(w,[at(0,.04,-.04),at(0,.064,-.439),at(0,.041,-.957),at(0,-.093,-1.415),at(0,-.178,-1.908)],
    [.377,.837,.944,.666,.343],cream,.671,14)
  for(let s of [-1,1]){
    const v=(x,y,z)=>at(s*x,y,z)
    const ridge=[v(.33,.399,-.73),v(.599,.268,-1.741),v(.516,.211,-2.618),v(.331,.093,-3.614),v(.092,-.113,-4.811)]
    curved(w,ridge,[.304,.247,.196,.129,.052],bone,.786,8)
    curved(w,[v(.873,-.15,-.684),v(1.084,-.286,-1.478),v(.952,-.352,-2.73),v(.545,-.376,-3.793),v(.141,-.206,-4.847)],
      [.172,.224,.196,.122,.063],outer,.724,8)
    const palate=[v(.926,-.074,-.661),v(1.172,-.118,-1.53),v(.963,-.318,-2.74),v(.566,-.341,-3.87),v(.127,-.148,-4.809)]
    for(let i=0;i<4;i++)w.face(ridge[i],ridge[i+1],palate[i+1],palate[i],outer)
    curved(w,[v(.852,-.087,-.741),v(1.201,-.352,-1.033),v(1.374,-.671,-1.682),v(1.398,-.791,-2.429),
      v(1.143,-.922,-3.587),v(.698,-.897,-4.325),v(.272,-.657,-4.852),v(.071,-.581,-4.92)],
      [.247,.216,.178,.134,.107,.093,.071,.056],bone,1.364,9)
    curved(w,[v(.217,.314,-.71),v(.914,.438,-.773),v(1.39,.231,-.975),v(1.479,.094,-1.325),v(1.091,-.277,-1.711)],
      [.186,.144,.113,.084,.162],cream,1.294,8)
    w.tube(v(1.28,-.623,-1.462),v(1.401,.108,-1.214),.06,outer,7,.081,true)
    w.tube(v(.636,-.85,-4.351),v(.181,-.071,-4.551),.014,dark,5)
    for(let i=1;i<4;i++)w.tube(ridge[i],v(.042,-.29,-1.05-i*.86),.066,outer,6,.046,true)
  }
  w.tube(at(0,-.353,-.782),at(0,-.171,-4.847),.186,bone,11,.056,true)
}
function fin(w,s){
  const a=path(.126)
  const p=(x,y,z)=>add(a,[s*x,y,z],1)
  const shoulder=p(1.673,-1.341,.116),elbow=p(2.372,-1.96,.652),hand=p(3.119,-2.271,1.347)
  const scapula=[p(1.531,-.301,-.417),p(1.89,-.213,-.041),p(2.014,-.363,.821),
    p(1.887,-.672,1.182),p(1.757,-.981,.717),p(1.646,-1.219,.327)]
  for(let i=1;i<scapula.length;i++)w.face(shoulder,scapula[i-1],scapula[i],null,cream)
  for(let j of [0,2,4])w.tube(shoulder,scapula[j],.108,outer,7,.026,true)
  boneBetween(w,shoulder,elbow,.214)
  for(let dz of [-.149,.149])boneBetween(w,add(elbow,Z,dz),add(hand,Z,dz*1.34),.122)
  for(let k=0;k<4;k++){
    let last=add(hand,Z,(k-1.5)*.154)
    const n=[4,6,5,4][k]
    for(let j=0;j<n;j++){
      const next=add(last,[s*.173,-.088+.024*j,.216+k*.032],1-.076*j)
      boneBetween(w,last,mix(last,next,.94),.081-.009*j)
      last=next
    }
  }
}
export function sunday(w){
  skull(w)
  column(w)
  for(let side of [-1,1])fin(w,side)
  for(let t of [0,.317,.672,.959]){
    const p=path(t)
    const z=Math.round((p[2]+11.745)/3.3557)*3.3557-11.745
    for(let s of [-1,1]){
      const top=[1.651*s,9.904,z]
      w.tube(add(p,X,s*.071),top,.019,tar,5)
      w.tube(add(top,Y,-.223),top,.064,steel,7,.057,true)
    }
  }
}
