import {M,PI,TAU,X,Y,Z,add,mat,steel,tar,District,finishes} from './build.js'
import {Frame} from './frame.js'
import {label,rubber,red,green,cream} from './objects.js'

const amber=mat('grime',0xd9a237,.643)
const oxide=mat('rust',0x654438,.654)
const rail=mat('plate',0x76867a,.832)
const bronze=mat('iron',0xcdab5d,.218)
const black=mat('plate',0x282a28,.717)
const chain=mat('rust',0xc7c1ad,.391)
const brass={...mat('iron',0xfbd092,.38),layer:finishes.BRASS}
const lemon=mat('grime',0xffd60a,.182)
const lac=mat('grime',0x6a3727,.97)
const salt=mat('grime',0xb99769,.541)
const body=[0xb76236,0x4e6a61,0x774637,0x9a2721,0x374657,0xbd904f,0x81422e,0x3e2f24]
const steelwork=mat('plate',0x476957,1.417)

export const straight=6.686,radius=3.543,circuit=straight*4+TAU*radius
export const count=40
const inks=['#721d1e','#1e4654','#275643','#232123']
export function issue(n){
  const id=(n*31)%count
  return {
    ink:inks[id%12===0?(id===36?1:0):Math.floor(id/12)],
    symbol:[8,4,0,5][id%4],
    bands:1+(Math.floor(id/4)+1)%3,
    notch:Math.floor(id/12)%3,
    locker:((n*5+6)%8)+1,
  }
}
// Distance round the track is continuous at the four tangencies. The long
// cam gradually lowers bags for inspection at the eastern end of the hall.
export function station(metres){
  const turn=PI*radius
  let x,z,yaw,s=metres%circuit
  if(s<0)s+=circuit
  if(s<2*straight){
    x=s-straight;z=radius;yaw=0
  }else if(s<2*straight+turn){
    yaw=(s-2*straight)/radius;x=straight+radius*Math.sin(yaw);z=radius*Math.cos(yaw)
  }else if(s<4*straight+turn){
    x=3*straight+turn-s;z=-radius;yaw=PI
  }else{
    yaw=PI+(s-4*straight-turn)/radius;x=-straight+radius*Math.sin(yaw);z=radius*Math.cos(yaw)
  }
  const d=(x+straight+radius)/(2*(straight+radius))
  const y=5.689-1.982*d*d*(3-2*d)
  return {p:[x,y,z],yaw}
}

function rounded(w,cx,y,z,xr,yr,r,depth,m){
  // Small bevels turn the leather over the edge of each shell half.
  const p=(i,b,t)=>{
    const ang=(Math.floor(i/5)+(i%5)*.25)*PI*.5
    const sx=i>=5&&i<15?-1:1,sy=i>=10?-1:1
    return [cx+sx*(xr-r)+Math.cos(ang)*(r-b),y+sy*(yr-r)+Math.sin(ang)*(r-b),z+depth*t]
  }
  for(let j=0;j<20;j++){
    const k=(j+1)%20
    w.face(p(j,0,0),p(k,0,0),p(k,0,.84),p(j,0,.84),m)
    w.face(p(j,0,.84),p(k,0,.84),p(k,.013,1),p(j,.013,1),m)
    w.face([cx,y,z+depth],p(j,.013,1),p(k,.013,1),null,m)
  }
}
// Measured from the floor when set down, or below the hook on the goods line.
export function stubAt(k){
  return [-.079,-1.27-(k%3)*.086+.215+(k%4)*.022,.111+.02*(k%3)+.017]
}
export function bag(w,k,bottom=0,checked=false){
  const leather=mat(k%3?'grime':'plate',body[k],.586+.131*k)
  const x=.338+(k%3)*.047,h=.215+(k%4)*.022
  const top=bottom+2*h,y=bottom+h
  const tuck=k%2?lac:rubber,d=.111+.02*(k%3),r=.065
  for(const s of [-1,1]){
    rounded(w,0,y,0,x,h,r,s*d,leather)
    w.box([s*(x-.002),y,0],[.012,h*1.62,.023],tuck)
    w.box([0,y+s*h,0],[2*x-.11,.012,.023],tuck)
    for(const t of [-1,1]){
      const u=s*x*.616
      w.box([u,y,t*(d+.002)],[.042,2*h-.023,.011],k%2?rubber:salt)
      w.box([u,y+t*h,0],[.042,.012,d*2],k%2?rubber:salt)
      if(checked&&t===1){
        const by=y+h*.48
        for(const r of [-1,1]){
          w.tube([u+r*.0239,by-.029,d+.012],[u+r*.0239,by+.031,d+.012],.004,bronze,7)
          w.tube([u-.025,by+r*.03,d+.012],[u+.025,by+r*.03,d+.012],.0046,bronze,7,.0046,true)
          for(let j=0;j<33;j++){
            const v=bottom+.013+(h*2-.029)*j/32
            const a=u+.016*r
            w.face([a-.0006,v-.004,d+.008],[a+.0013,v-.003,d+.008],
              [a+.0006,v+.004,d+.008],[a-.0012,v+.003,d+.008],k%2?salt:oxide)
          }
          for(let j=0;j<9;j++){
            const lo=z=>[r*(x-.061)+(r*.049)*Math.sin(z*Math.PI/16),
              y+s*(h-.06)+s*.048*Math.cos(z*Math.PI/16),d+.004]
            if(j)w.tube(lo(j-1),lo(j),.0035,lac,5)
          }
        }
        w.tube([u-.022,by,d+.012],[u+.022,by,d+.012],.003,brass,7)
        w.tube([u,by-.031,d+.016],[u,by+.009,d+.011],.0027,brass,6)
        for(let j=1;j<=6;j++){
          const hole=[u,by-j*.042,d+.0067]
          w.tube(hole,add(hole,Z,.0018),.004,black,9,.0038,true)
        }
        for(const v of [-.076,.054]){
          w.box([u,by+v,d+.009],[.046,.009,.008],tuck)
          w.box([u,by+v-.0061,d+.011],[.045,.0018,.003],bronze)
        }
      }else{
        w.box([u,y+h*.48,t*(d+.009)],[.051,.067,.008],brass)
        w.box([u,y+h*.48,t*(d+.014)],[.032,.041,.005],tuck)
      }
      const a=s*(x-.045)
      for(const v of [-1,1]){
        w.box([a,y+v*(h-.034),t*d],[.064,.054,.014],tuck)
        w.tube([a,y+v*(h-.031),t*d],[a,y+v*(h-.031),t*(d+.012)],.006,brass,6,.006,true)
      }
    }
    const b=.101*s
    w.box([s*x*.392,top+.009,0],[.085,.023,.065],bronze)
    w.beam([b,top+.005,0],[b*.836,top+.083,0],.015,.026,brass)
  }
  w.tube([-.092,top+.079,0],[.092,top+.079,0],.019,tuck,9,.019,true)
  if(checked){
    const [cx,cy,cz]=stubAt(k)
    const pin=[cx,cy+.112,cz+.001]
    for(let s of [-1,1]){
      const root=[cx+s*.003,top+.035,.012],edge=[cx+s*.008,top+.003,d+.007]
      w.tube(root,edge,.0026,cream,6)
      w.tube(edge,pin,.0021,cream,5)
    }
    w.tube(pin,add(pin,Z,.004),.0074,brass,12,.0062,true)
    return {top,x,d}
  }
  const side=k%3===1?-.131:.147
  w.beam([side,top,0],[side,y+.14,d+.017],.005,.005,cream)
  w.box([side,y+.076,d+.021],[.082,.133,.008],label,false,-.122)
  for(let i=0;i<=3;i++)w.box([side,y+.097-i*.018,d+.026],[i===3?.036:.057,.004,.006],tar,false,-.122)
  w.box([side,y+.117,d+.028],[.019,.013,.003],red)
  return {top,x,d}
}
export function suitcase(k){
  const w=new District()
  const {top}=bag(w,k,-1.27-(k%3)*.086,true)
  const hook=top+.093
  w.tube([0,-.121,0],[0,hook+.034,0],.014,chain,7)
  for(let i=0;i<6;i++){
    const p=j=>[0,hook+.012+.047*Math.cos(j*.738),.046*Math.sin(j*.738)]
    w.tube(p(i),p(i+1),.009,steel,6)
  }
  w.tube([0,-.169,0],[0,-.111,0],.036,bronze,9)
  for(let s of [-1,1]){
    w.box([.011*s,-.084,.068*s],[.165,.123,.032],oxide)
    for(let x of [-.057,.057])w.tube([x,-.05,s*.034],[x,-.05,s*.097],.044,steel,9,.043,true)
  }
  return w.finish()
}
export function ribbon(){
  const w=new District()
  for(let s of [-1,1]){
    const o=[.073,-.764,.029]
    w.tube(o,add(o,Z,.027),.022,lemon,8,.018,true)
    for(let j=0;j<12;j++){
      const p=(i,b)=>{
        const a=i*PI/12
        return [o[0]+s*.109*Math.sin(a),o[1]+.023*Math.sin(2*a)+Math.sin(a)*.052+b,o[2]+.023*Math.cos(a)]
      }
      w.face(p(j,-.011),p(j+1,-.011),p(j+1,.011),p(j,.011),lemon)
    }
    let a=o
    for(let j=1;j<=8;j++){
      const b=[o[0]+s*(.009+.079*j/8)+.076*j/8+.008*Math.sin(j*.779),o[1]-(s<0?.036:.029)*j,o[2]+.129*Math.min(1,j/2)+.01*Math.sin(j)]
      w.face(a,b,add(b,X,.036),add(a,X,.036),lemon)
      a=b
    }
  }
  return w.finish()
}

function overhead(f){
  const segments=128
  for(let i=0;i<segments;i++){
    const a=station(i*circuit/segments).p,b=station((i+1)*circuit/segments).p
    f.beam(a,b,.146,.085,rail,Y)
    f.beam(add(a,Y,.224),add(b,Y,.224),.146,.091,steelwork,Y)
    f.beam(add(a,Y,.105),add(b,Y,.105),.054,.214,oxide,Y)
    if(i%5===0){
      f.tube(add(a,Y,.192),[a[0],7.962,a[2]],.038,black,7)
      if(Math.abs(a[0])>straight){
        const x=Math.round(a[0]/2.227)*2.227
        f.beam([a[0],7.961,a[2]],[x,7.961,a[2]+.021],.129,.138,steelwork,Y)
      }
      f.box(add(a,Y,.32),[.284,.113,.282],amber)
    }
  }
  for(let j=-5;j<=5;j++){
    const x=j*2.227
    f.box([x,7.976,0],[.163,.224,12.83],steelwork)
    f.tube([x,7.924,0],[x,7.921+5.711*Math.sqrt(1-(x/15.8)**2),0],.046,black,7)
    for(let s of [-1,1]){
      f.beam([x,8.013,s*6.077],[x,7.962,s*7.2],.129,.138,oxide,Y)
    }
  }
  for(let s of [-1,1]){
    for(let v of [-1,1]){
      const x=11.237*s,z=5.336*v
      if(x>0&&z<0)continue
      f.box([x,3.997,z],[.251,8.004,.213],steelwork,true)
      for(let a of [-1,1]){
        f.box([x+.138*a,3.958,z],[.058,7.919,.354],girderPaint)
        f.beam([x,6.719,z],[x+1.613*a,7.936,z],.118,.149,steel)
      }
      f.box([x,.243,z],[.524,.486,.539],M.stone)
      for(let j=0;j<4;j++)f.box([x,.596+j*.261,z],[.352,.126,.367],amber)
    }
    f.box([0,7.947,s*5.351],[24.327,.381,.223],oxide)
    f.box([0,7.968,s*3.543],[18.131,.235,.197],steelwork)
    for(let x of [-8.668,-4.467,0,4.467,8.668]){
      if(x>7&&s<0)continue
      f.prop('hanging_industrial_lamp',[x,5.264,s*5.728],0,.887)
      f.tube([x,6.186,s*5.728],[x,7.919,s*5.362],.024,black)
    }
  }
}
const girderPaint=mat('rust',0x637063,.727)

export const starter=[4.788,0,5.887]
function drive(f){
  const q=new Frame(f,starter,-.312)
  q.box([0,.076,0],[1.291,.152,1.124],M.stone)
  q.box([0,.824,0],[.932,1.515,.707],steelwork,true)
  q.box([0,1.661,0],[1.061,.271,.797],oxide)
  q.box([0,.681,.363],[.834,.894,.063],metalPaint)
  q.box([0,1.364,.369],[.872,.573,.089],black)
  q.box([0,1.364,.418],[.822,.537,.017],rail)
  for(let j=-4;j<=4;j++)q.box([0,.689+j*.063,.396],[.571,.024,.031],black)
  for(let s of [-1,1]){
    q.box([s*.176,1.362,.424],[.085,.404,.026],black)
    for(let y of [1.197,1.544])q.tube([s*.174,y,.434],[s*.174,y,.528],.039,bronze,9)
    q.tube([s*.437,1.802,-.274],[s*.437,7.845,-.274],.04,rail,9)
  }
  const m={...red,layer:finishes.DRIVE}
  for(let s of [-1,1])q.beam([s*.182,1.352,.448],[s*.182,1.525,.701],.047,.046,m)
  q.tube([-.259,1.525,.701],[.259,1.525,.701],.052,m,14,.054,true)
  q.sign('fuse',[0,.892,.427],.386,.168)
  q.sign('serial3',[0,.246,.402],.34,.095,0,'paint')
  q.box([0,2.674,-.268],[2.45,.662,.108],black)
  q.sign('cottage',[0,2.674,-.206],2.391,.59)
  q.box([0,2.073,-.274],[.543,.219,.173],oxide)
  q.box([0,2.078,-.177],[.39,.099,.047],{...M.grime,layer:finishes.POWER})
  q.cable([-.396,1.739,-.27],[.374,2.69,-.252],.368,.024,rubber,6)
  q.cable([-.418,2.712,-.283],[.478,4.82,-1.739],.446,.032,rubber,6)
  q.signal(27,[0,1.436,.692],2**35)
  q.light([0,2.059,.978],[.904,.476,.128],3.301,27)
  for(let i=0;i<3;i++){
    const z=-1.293-i*.489
    q.tube([-.742,.62,z],[.544,.62,z],.209,green,14,.209,true)
    for(let j=0;j<8;j++)q.tube([-.61+j*.13,.62,z],[-.551+j*.13,.62,z],.236,rail,11)
    for(let s of [-1,1]){
      q.tube([-.113+s*.557,.601,z],[-.113+s*.557,.071,z],.096,steel)
      q.box([-.113+s*.557,.096,z],[.405,.192,.416],tar)
    }
  }
  q.obstacle([-.096,.448,-1.793],[1.33,.836,1.417],M.iron)
  q.tube([-.796,.638,-2.283],[-.801,4.276,-2.282],.082,ironPaint)
  q.tube([-.798,4.277,-2.28],[.342,4.277,-1.917],.082,ironPaint)
}
const metalPaint=mat('plate',0xb4a581,.783),ironPaint=mat('iron',0x5d635b,.862)
export function luggage(w,origin){
  const f=new Frame(w,origin)
  w.circuit=circuit
  w.freight=f.at([0,4,0])
  overhead(f)
  drive(f)
}
