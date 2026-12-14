import {M,mat,add,X,Y,Z,PI,TAU,steel,tar,random} from './build.js'
import {Frame} from './frame.js'
import {dark,red,cream,rubber,frame} from './objects.js'
import {lens} from './receivers.js'

const enameled=mat('grime',0xf3edd8,3.996)
const crimson=mat('stucco',0xb82b16,3.087)
const copper=mat('plate',0x3d5447)
const zinc=mat('roofing',0x474747)
const ledge=mat('stone',0xc8c1ad)
const quartz=mat('stone',0x766959)

export function tower(f,p,bulb=lens()){
  const a=new Frame(f,p)
  const radius=y=>3.33-1.273*y/20
  for(const [y,h,m] of [[0,1.11,ledge],[1.11,7.5,enameled],[7.5,11.957,crimson],[11.957,16.457,enameled],[16.457,20,crimson]]){
    a.tube([0,y,0],[0,h,0],radius(y),m,28,radius(h),true)
  }
  for(let j=0;j<5;j++){
    const y=2.389+j*3.566,r=radius(y)
    for(const side of [0,1,2,3]){
      const w=new Frame(a,[0,0,0],PI*.5*side)
      w.box([0,y,r],[.939,1.511,.188],cream)
      w.box([0,y,r+.127],[.696,1.327,.162],dark)
      w.box([0,y-.714,r+.191],[1.012,.156,.235],ledge)
      w.box([0,y,r+.216],[.045,1.34,.048],cream)
      w.box([0,y,r+.215],[.676,.055,.036],cream)
    }
  }
  a.tube([0,19.853,0],[0,20.63,0],2.137,enameled,28,3.024,true)
  a.tube([0,20.63,0],[0,20.898,0],3.224,zinc,32,3.256,true)
  a.tube([0,20.882,0],[0,21.812,0],1.828,enameled,22,1.828,true)
  a.tube([0,21.804,0],[0,23.593,0],1.816,bulb,20,1.816,true)
  a.tube([0,23.589,0],[0,23.851,0],2.248,copper,24,2.149,true)
  a.tube([0,23.851,0],[0,25.212,0],2.12,copper,24,.483,true)
  a.tube([0,25.14,0],[0,27.512,0],.147,steel,7,.055,true)
  for(let j=0;j<24;j++){
    const point=(k,r,y)=>[Math.cos(TAU*k/24)*r,y,Math.sin(TAU*k/24)*r]
    for(const y of [21.361,21.973])a.tube(point(j,3.098,y),point(j+1,3.098,y),.052,tar,6)
    a.tube(point(j,3.098,20.897),point(j,3.098,21.97),.045,tar,6)
    if(j%2===0)a.tube(point(j,1.832,21.8),point(j,1.832,23.642),.092,tar,6)
  }
  return a.at([0,22.698,0])
}
export function keeperHouse(f,p,yaw=0,k=0){
  const w=new Frame(f,p,yaw)
  w.box([0,2.273,0],[8.212,4.549,10.07],k%2?M.red:enameled)
  for(const side of [-1,1]){
    const x=side*4.589
    w.rect([0,7.213,-5.382],[x,-2.786,0],[0,0,10.764],zinc)
    w.face([-4.181,4.533,5.012*side],[4.181,4.533,5.012*side],[0,7.206,5.012*side],null,enameled)
    for(const u of [-1,1]){
      w.box([u*2.272,2.425,5.063*side],[1.581,2.042,.167],tar)
      w.box([u*2.272,2.387,5.158*side],[1.579,.079,.082],cream)
      w.box([u*2.272,2.407,5.167*side],[.079,2.022,.078],cream)
    }
  }
  w.box([.322,6.996,-2.602],[1.084,2.855,.937],M.brick)
  w.box([.322,8.312,-2.602],[1.261,.251,1.158],M.red)
  w.box([-.083,1.613,5.082],[1.486,3.23,.141],crimson)
}
export function spit(f){
  const r=random(7491)
  const rock=(i,h)=>[Math.cos(TAU*i/42)*h*1.599,Math.sin(i*3.788)*.517,Math.sin(TAU*i/42)*h]
  const ring=n=>Array.from({length:42},(_,i)=>{
    const a=rock(i,n+r(-1.6,2.6))
    a[1]+=Math.min(4.48,12.947-n*.524)+r(-.62,1.652)
    return a
  })
  let old=ring(1)
  for(const radius of [9.4,13,17.8,20.69,26.44,32.579]){
    const rim=ring(radius)
    for(let j=0;j<42;j++){
      const k=(j+1)%42
      f.face(old[j],old[k],rim[k],null,radius>15?quartz:M.moss)
      f.face(old[j],rim[k],rim[j],null,radius>15?M.stone:M.moss)
    }
    old=rim
  }
  for(let i=0;i<63;i++){
    const p=rock(i,r(23.732,31.428))
    f.box(p,[r(.59,6),r(1.376,4.285),r(1.85,7.4)],quartz,false,r(-1.6,1.7))
  }
  keeperHouse(f,[-5.616,3.611,5.441],.493)
  keeperHouse(f,[-14.251,3.163,3.288],.136,1)
  tower(f,[3.682,3.607,1.981])
}
