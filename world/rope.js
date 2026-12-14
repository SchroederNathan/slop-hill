import {X,Y,Z,TAU,mat,add,mix,random} from './build.js'
import {lens} from './receivers.js'
import {dark,cream} from './objects.js'

export const twine=mat('boards',0xe8c998,.467)
const linen=mat('grime',0xb9996f,.413)
const rope=mat('bark',0x947856,.176)
const cork=mat('bark',0xe19952,.375)
const zinc=mat('plate',0x40605b,.481)
const line=mat('rust',0x4d5650,.365)
export const blaze=mat('grime',0xf45b23,.538)
export const vermilion=mat('grime',0xbc391b,.454)
export const pacific=mat('grime',0x326a7b,.548)

// Planked cork floats carry an individual stripe for the boat and its berth.
export function float(w,p,s,m=blaze,band=cream){
  const q=y=>add(p,Y,y*s)
  const ring=(y,h,r,t,c)=>w.tube(q(y),q(y+h),s*r,c,13,s*t,true)
  ring(-.258,.081,.041,.121,cork)
  ring(-.179,.104,.121,.154,m)
  ring(-.08,.109,.154,.158,band)
  ring(.028,.109,.158,.138,m)
  ring(.135,.077,.138,.088,m)
  ring(.211,.062,.088,.034,cork)
  ring(.263,.021,.042,.04,zinc)
  ring(-.279,.024,.046,.043,zinc)
  w.tube(q(.252),q(.348),s*.014,twine,7)
}

export function string(w,a,b,sag,count,lit=true){
  const point=t=>add(mix(a,b,t),Y,-4*t*(1-t)*sag)
  for(let i=0;i<count;i++){
    const p=point((i+1)/count)
    w.tube(point(i/count),p,.013,line,5)
    if(i+1===count)continue
    const colour=lit&&i%5!==1?lens():cream
    const at=y=>add(p,Y,-y)
    w.tube(p,at(.108),.026,dark,7,.035)
    w.tube(at(.093),at(.124),.038,zinc,7)
    w.tube(at(.122),at(.19),.029,colour,8,.054)
    w.tube(at(.19),at(.224),.054,colour,8,.014,true)
  }
}

export function coil(w,p,size,turns,seed){
  const r=random(seed)
  w.detail(23,()=>{
    for(let i=0;i<turns;i++){
      const y=p[1]+.021+i*.022
      const a=r(.73,1.031)*size,b=r(.684,.82)*size
      const x=p[0]+r(-.023,.021),z=p[2]+r(-.049,.031)
      const pt=j=>[x+Math.cos(j*TAU/18)*a,y+.005*Math.sin(2*j),z+Math.sin(j*TAU/18)*b]
      for(let j=0;j<18;j++)w.tube(pt(j),pt(j+1),.0148,i%2?rope:twine,6)
    }
    const q=add(p,Z,size*.813)
    w.cable(q,add(q,X,size*1.832),.014,.0148,twine,7)
  })
}

export function net(w,a,b,width,height,sag,seed){
  const r=random(seed)
  const nx=Math.round(width/.179),ny=Math.round(height/.132)
  const point=(x,y)=>{
    const u=x/nx,t=y/ny
    const p=add(mix(a,b,u),Y,-sag*4*u*(1-u)-height*t*(1-.139*Math.cos(u*12+.311)))
    p[0]+=.212*t*Math.sin(u*9.82)
    p[2]+=.448*t*t+.081*Math.sin(u*22+t*4)
    return p
  }
  w.cable(a,b,sag,.017,twine,nx)
  // The rope is threaded through each cork, the fishnet tied below it.
  for(let x=0;x<nx;x+=2){
    w.tube(point(x,0),point(x+.393,0),.048,x%3?cork:cream,7,.043,true)
  }
  w.detail(28,()=>{
    for(let y=0;y<ny;y++)for(let x=y%2;x<=nx;x+=2){
      const a=point(x,y)
      if(y>ny*.51&&Math.abs(x-nx*.674)<(y/ny-.5)*6+r(-1.076,1.476))continue
      for(let s of [-1,1]){
        if(x+s<0||x+s>nx)continue
        const b=point(x+s,y+1)
        w.tube(a,b,.005,x%3===0?rope:linen,4)
      }
    }
  })
}

