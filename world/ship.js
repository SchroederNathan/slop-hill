import {pilothouse} from './pilothouse.js'
import {gear} from './seamanship.js'
import {M,mat,PI,TAU,X,Y,Z,tar,steel,add,mix,plus,scale,random,clamp,unit,sub,cross} from './build.js'
import {Frame,steps} from './frame.js'

import {shipOrigin,heading} from './channel.js'
export {shipOrigin,heading}
const grey=mat('plate',0x95999a,1.66)
const red=mat('rust',0xc85839,3.75)
const salt=mat('grime',0xe8e2ce,3.12)
const orange=mat('plate',0xff8a38,1.76)
const flake=mat('rust',0x93aeb9,2.29)
const deck=mat('plate',0x8d9d92,1.82)
const black=mat('iron',0x383c3e)
const cabGlass=mat('plate',0x3e5661,1.09)
const cream=mat('cement',0xf6eedc,3)
const marks=[0,.4,1,1.7,2.5,3.4,4.3,5.2,6.2,7.2,8.3,9.5,10.7,11.9,13.1,14.3,15.6,17.2,19,21,23,25.5,27,31,36,42,48,54,60,66,72,77,80,82,84,85.5,87,88]
const bands=[-.62,1.04,2.2,3.47,3.64,4.05,5.08,6.6,8.1,9.78,10.87,11.04,12.36,12.62]

function beam(s,y){
  const near=Math.min(1,s/27)
  const width=.18+10.08*Math.sin(near*PI*.5)**.825
  const flare=clamp(y/12.62)
  const waist=1-(.36-.295*near)*(1-flare**1.35)
  return width*waist*(1-.44*clamp((s-77)/11)**2)
}
function rail(s,y,side,shift=0){
  return [side*(beam(s,y)+shift),y,-s-(1-clamp(y/12.62))*4.1*clamp(1-s/25)**2]
}

function hull(w){
  const skin=[mat('plate',0x8a3628,4.87),mat('rust',0xb7462e,4.87),mat('plate',0x455960,4.87),
    mat('plate',0x354b53,4.87),mat('grime',0xe1e0c6,4.87),mat('rust',0x715447,4.87)]
  for(const [i,m] of skin.entries())m.layer=32+i
  for(let j=0;j<marks.length-1;j++){
    const s=marks[j],t=marks[j+1],h=s<23?12.62:11.04
    for(const side of [-1,1]){
      for(let i=0;i<bands.length-1;i++){
        const a=bands[i],b=bands[i+1]
        if(b>h)continue
        const m=skin[i<=2?(i===1?1:0):i===3||i===10||i===12?4:i===4?5:i===7?3:2]
        const uv=(x,y)=>[x/4.87,y/4.87]
        w.face(rail(s,a,side),rail(t,a,side),rail(t,b,side),rail(s,b,side),m,0,[uv(s,a),uv(t,a),uv(t,b),uv(s,b)])
        if([2,5,8,10].includes(i)){
          w.beam(rail(s,b,side,.015),rail(t,b,side,.015),i===10?.134:.026,i===10?.137:.032,i===10?grey:steel,Y)
        }
      }
      const a=rail(s,h,side),b=rail(t,h,side)
      w.beam(a,b,.145,.223,steel,Y)
      if(s<23||s>=31||side>0){
        const delta=sub(b,a)
        w.obstacle(add(mix(a,b,.5),Y,.529),[.088,1.124,Math.hypot(delta[0],delta[2])+.066],steel,Math.atan2(delta[0],delta[2]))
        for(const y of [.31,.72,1.07])w.tube(add(a,Y,y),add(b,Y,y),y<1?.023:.041,salt,6)
        const n=Math.ceil((t-s)/1.55)
        for(let i=0;i<n;i++){
          const p=mix(a,b,i/n)
          w.tube(p,add(p,Y,1.13),.049,salt,6)
        }
      }
      if(s<21){
        w.detail(43,()=>{
          for(let y=.7;y<10.74;y+=.287){
            let p=rail(s,y,side,.017)
            w.tube(p,add(p,X,side*.023),.028,steel,5,.023,true)
          }
        })
      }
    }
    w.face(rail(s,h,-1),rail(s,h,1),rail(t,h,1),rail(t,h,-1),deck)
    const depth=t-s
    w.obstacle([0,h-.105,-(s+t)/2],[beam((s+t)/2,h)*2,.21,depth+.009],deck)
    const width=beam((s+t)/2,5.2)*2
    w.obstacle([0,h/2,-(s+t)/2-1.25*clamp(1-s/19)],[width,h,depth+.02],steel)
  }
  for(const s of [0,88]){
    const h=s?11.04:12.62
    for(let j=0;j<bands.length-1&&bands[j+1]<=h;j++){
      const a=bands[j],b=bands[j+1]
      w.face(rail(s,a,-1),rail(s,a,1),rail(s,b,1),rail(s,b,-1),a<3.5?red:grey)
    }
  }
  w.box([0,11.825,-23.104],[19.94,1.59,.215],flake,true)
  // Angled collision along the flared bow. The low steel plates stop the walker.
  for(const side of [-1,1]){
    for(let i=1;i<14;i++){
      const a=rail(i-1,1.,side),b=rail(i,1.,side)
      const l=sub(b,a)
      w.obstacle(mix(a,b,.5),[.2,3.3,Math.hypot(l[0],l[2])+.14],steel,Math.atan2(l[0],l[2]))
    }
  }
  w.obstacle([0,1,-4.1],[.52,2,.35],red)
}

function link(w,p,up,twist,m){
  const right=unit(cross(up,twist)),q=scale(up,.167),l=scale(right,.113)
  let a=plus(p,l)
  for(let j=1;j<=10;j++){
    const b=add(add(p,q,Math.sin(j*TAU/10)),l,Math.cos(j*TAU/10))
    w.tube(a,b,.036,m,5)
    a=b
  }
}
function hawse(w,side,s,y,r){
  const base=rail(s,y,side)
  const ahead=sub(rail(s+.08,y,side),rail(s-.08,y,side))
  const h=sub(rail(s,y+.4,side),rail(s,y-.4,side))
  const n=scale(unit(cross(ahead,h)),side)
  const dir=unit(ahead),up=unit(cross(n,dir))
  const p=add(base,n,.104)
  w.tube(add(p,n,-.18),add(p,n,.04),r*1.23,steel,20,r*1.06,true)
  w.tube(add(p,n,.041),add(p,n,.063),r*.86,black,20,r*.84,true)
  let last=add(p,dir,r)
  for(let j=1;j<=20;j++){
    const t=TAU*j/20,q=add(add(p,dir,Math.cos(t)*r),up,Math.sin(t)*r)
    w.tube(last,q,r*.115,grey,7)
    last=q
  }
  return add(p,n,.14)
}
function forecastle(w){
  for(const side of [-1,1]){
    const p=hawse(w,side,4.3,7.34,.7)
    for(const s of [3.4,6.2,14.5,18.4])hawse(w,side,s,11.74,.26)
    for(let s=18;s<81;s+=4.42)hawse(w,side,s,8.05,.237)
    const anchor=[p[0]+side*.85,.146,p[2]+1.55],d=unit(sub(p,anchor))
    w.tube(p,anchor,.069,M.iron,7)
    w.detail(64,()=>{
      for(let i=0;i<=33;i++){
        const t=i/33
        link(w,mix(p,anchor,t),d,i%2?X:Z,steel)
      }
      for(let i=0;i<19;i++){
        const c=add(anchor,[.165*side,0,.18],i)
        link(w,c,unit([.165*side,0,.18]),i%2?Y:Z,M.iron)
      }
    })
    for(let i=0;i<11;i++){
      const h=i*.41+.43,p=rail(1.62,h,side,.082)
      w.sign('depth'+i,p,.345,.275,side*.92,'paint',-.154)
    }
  }
  // Bollards, mooring winches and a braced foremast.
  for(const side of [-1,1]){
    for(let z of [-8,-16]){
      const a=[side*(z===-8?2.7:5.57),12.62,z]
      w.box(add(a,Y,.14),[1.88,.28,.84],darkHull,true)
      for(let i of [-.485,.485]){
        const b=add(a,X,i)
        w.tube(b,add(b,Y,.92),.22,steel,12,.23,true)
        w.tube(add(b,Y,.9),add(b,Y,1.),.285,steel,12,.285,true)
      }
    }
    w.cable([0,27.2,-12],[7.52*side,12.63,-18],.535,.043,tar)
    w.cable([0,25.2,-12],[4.62*side,12.63,-6],.31,.037,tar)
  }
  w.tube([0,12.61,-12],[0,28.77,-12],.37,salt,15,.174,true)
  for(const y of [18.4,22.5,26.3]){
    const x=31-y
    w.tube([-x*.38,y,-12],[x*.38,y,-12],.14,salt,8)
    w.beam([0,y-1.56,-12],[x*.31,y,-12],.097,.096,grey)
    w.beam([0,y-1.56,-12],[-x*.31,y,-12],.097,.096,grey)
    w.tube([.22,y,-12],[.22,y+1.36,-12],.043,tar)
  }
  w.cable([0,28.73,-12],[0,35,-68],4.98,.052,tar,24)
  w.cable([0,26.73,-12],[0,12.84,-1],.33,.042,tar,16)
  w.obstacle([0,17.32,-12],[.74,9.4,.74])
}
const darkHull=mat('rust',0x606a70)
const paints=[0x943828,0x2c626c,0xe79834,0x9c9680,0x264c6b,0x626d42]
export function container(w,p,yaw,col=0,blocked=true){
  const c=new Frame(w,p,yaw),paint=mat('roofing',paints[col%paints.length],2.12)
  const id=Math.floor(Math.abs(p[0]*73+p[2]*397+p[1]*59))
  const label=['logistics','bayfleet','saltworks',null,'logistics','bayfleet',null][id%7]
  c.box([0,1.29,0],[2.39,2.58,6.06],paint,blocked,0,2)
  for(const side of [-1,1]){
    for(const s of [-1,1])c.box([side*1.176,1.307,s*3.023],[.138,2.63,.147],M.rust)
    for(const y of [.071,2.54])c.box([side*1.176,y,0],[.103,.15,6.054],M.plate)
    c.box([0,1.28,side*3.047],[2.24,2.41,.052],mat('plate',paints[col%paints.length]),false)
    for(const x of [-.91,-.24,.24,.91]){
      c.tube([x,.083,side*3.101],[x,2.489,side*3.101],.033,grey,6)
      for(const y of [.45,1.97]) c.box([x,y,side*3.11],[.117,.08,.101],steel)
    }
    if(label)c.sign(label,[1.203*side,1.598,.115],label==='saltworks'?2.642:3.41,label==='logistics'?1.07:.71,side*PI/2,'paint')
    if(id%3!==1)c.sign('serial'+id%4,[1.205*side,2.072,-2.311*side],.882,.516,side*PI/2,'paint')
    c.sign('serial'+id%4,[side*.571,1.981,side*3.081],.574,.346,side>0?0:PI,'paint')
    if(id%5===1||col===0)c.sign('cautionbox',[-side*.592,.781,side*3.081],.373,.263,side>0?0:PI)

  }
}
function bridge(w){
  const m=mat('grime',0xdbd8c5,3.4)
  w.box([0,14.285,-69],[17.8,6.49,15.2],m,true,0,3)
  for(const y of [11.3,14.385,17.53]){
    w.box([0,y,-69],[19.95,.184,16.8],steel)
    w.box([0,y+.093,-69],[19.9,.135,16.79],deck,true,0,2)
  }
  for(const j of [0,1]){
    const h=13.23+j*3.08
    for(const side of [-1,1]){
      for(let i=0;i<6;i++){
        const z=-62.48-i*2.44
        w.box([side*8.91,h,z],[.176,1.07,1.41],grey)
        w.box([side*9.013,h,z],[.042,.874,1.196],cabGlass)
      }
      for(let i=0;i<7;i++)w.box([-7.2+i*2.4,h,-69+side*7.614],[1.044,.78,.086],cabGlass)
    }
  }
  // Open pilot house. Reaching the bridge is the walk's last objective.
  w.box([0,19.32,-73.423],[16.1,3.419,.293],salt,true,0,6)
  for(const side of [-1,1]){
    w.box([3.96*side,18.452,-63.615],[7.823,1.51,.34],m,true)
    w.box([8.02*side,18.394,-68.254],[.25,1.49,5.76],salt,true)
    for(let z=-63.698;z>=-73.18;z-=1.553)w.box([8.02*side,19.31,z],[.187,3.441,.186],m)
  }
  for(let i=0;i<13;i++)w.box([-7.974+i*1.329,19.972,-63.62],[.135,1.98,.21],salt)
  w.box([0,21.006,-68.553],[17.56,.385,11.19],salt,true)
  w.box([0,21.268,-68.553],[17.7,.185,11.41],red)
  w.box([-.12,18.15,-64.233],[7.366,.962,1.046],deck,true)
  for(let side of [-1,1]){
    const x=side*6.517
    steps(w,x,11.04,-47.51,1.757,3.5055,19,.321,grey)
    w.box([x,14.4695,-54.409],[1.785,.152,1.607],deck,true)
    for(const i of [-1,1]){
      const u=x+i*.861
      w.tube([u,11.04,-54.379],[u,15.552,-54.379],.061,salt)
      w.tube([u,15.552,-53.609],[u,15.552,-55.209],.045,salt)
      w.obstacle([u,15.019,-54.409],[.091,1.09,1.6],steel)
    }
    steps(w,x,14.5455,-55.209,1.757,3.145,17,.3175,grey)
  }
  w.tube([0,21.17,-68],[0,35.47,-68],.433,cream,12,.135,true)
  for(let h=22;h<34;h+=2.6){
    w.tube([-3.13,h,-68],[3.13,h,-68],.128,salt)
    w.tube([2.782,h,-68],[2.782,h+1.79,-68],.048,red)
  }
  for(const side of [-1,1])w.cable([0,33,-68],[8*side,21.34,-72.4],.356,.033,tar)
  w.tube([-.81,11.041,-81],[-.81,24.222,-81],2.713,red,20,2.08,true)
  w.tube([-.81,24.19,-81],[-.81,25.75,-81],2.12,tar,20,2.293,true)
}
export function vessel(world){
  const w=new Frame(world,shipOrigin,heading)
  hull(w)
  forecastle(w)
  bridge(w)
  gear(w)
  pilothouse(world,w)
  for(let i=0;i<2;i++)for(let j=0;j<3;j++)for(let h=0;h<2;h++){
    if(i===0&&j===0&&h===1)continue
    container(w,[-3.29+3.06*j,11.04+2.64*h,-31.13-i*8.84],.012*j,(i+j+h*2)%6)
  }
  const bowSteps=new Frame(w,[0,11.04,-25.8],PI)
  steps(bowSteps,0,0,0,2.064,1.58,9,.31,salt)
}
