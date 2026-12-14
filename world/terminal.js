// Morrow Quay. Eight bays at 5.5 m between centres, with the lower promenade
// converted to a flood shelter. The old street exits are still passable.
import {M,steel,glass,mat,tar,PI,X,Y,Z,add,sub,mix,scale,plus,random,TAU} from './build.js'
const brass=mat('plate',0xe7b87c,.85)
const jade=mat('rust',0x73b3a2,1.07)
const dark=mat('rust',0x88928b,1.63)
const painted=mat('panel',0x5e9189,1.95)
const flaking=mat('ruin',0xe5e0cc,3.35)
const border=mat('cement',0xd6c3aa,1.54)
const yellow=mat('grime',0xfac34d,.84)
const PI2=PI/2
export const brazier=[4.15,0,6.35]

function archedLight(w,at,side,rand,portal=false){
  const x=side*10.98, mid=6.56, base=portal?3.42:1.28, rad=2.19
  const p=(u,y,t=0)=>[x-side*t,y,at+u]
  const ring=(angle,r,t=0)=>p(Math.cos(angle)*r,mid+Math.sin(angle)*r,t)
  // Stone voussoirs, recessed lintel, brick spandrel and radial glazing bars.
  for(let j=0;j<20;j++){
    const a=j/20*PI,b=(j+1)/20*PI,aa=ring(a,rad),bb=ring(b,rad)
    const ua=ring(a,rad+.31),ub=ring(b,rad+.31)
    w.face(ua,ub,[ub[0],9.44,ub[2]],[ua[0],9.44,ua[2]],M.ruin)
    w.face(aa,bb,ring(b,rad,-.48),ring(a,rad,-.48),M.brick)
    w.face(ring(a,rad,.122),ring(b,rad,.122),ring(b,rad+.31,.122),ring(a,rad+.31,.122),j%2?border:M.cement)
    w.beam(ring(a,rad,.029),ring(b,rad,.029),.093,.135,dark,X)
    w.beam(ring(a,rad+.31,.095),ring(b,rad+.31,.095),.042,.11,M.cement,X)
    w.beam(ring(a,.5),ring(b,.5),.04,.068,dark,X)
    if(j%2===0)w.beam(ring(a,.5),ring(a,rad),.053,.071,dark,X)
    if(rand()>.44)w.face(ring(a,.5,-.022),ring(b,.5,-.022),ring(b,rad,-.022),ring(a,rad,-.022),glass)
  }
  for(const s of [-1,1]){
    w.box(p(2.345*s,(base+mid)/2,-.22),[.47,mid-base,.31],flaking,true,0,4)
    w.box(p(2.32*s,(base+mid)/2,.065),[.17,mid-base,.24],M.cement)
    w.box(p(2.22*s,(base+mid)/2,.15),[.08,mid-base,.065],border)
    w.box(p(2.36*s,mid-.093,.1),[.42,.2,.54],border)
  }
  if(!portal){
    w.box(p(0,base/2,-.19),[.5,base,5],painted,true,0,9)
    w.box(p(0,.14,.1),[.155,.285,5.06],M.stone)
    w.obstacle(p(0,base+2.55),[.09,5.1,4.41],glass)
  }else{
    w.box(p(0,base-.24,-.22),[.49,.46,4.98],M.brick)
    for(const k of [-1,1])w.box(p(1.95*k,1.5,-.22),[.5,3,.9],M.brick,true,0,5)
    w.sign('market',p(0,2.83,.19),2.56,.58,PI2,'sign')
  }
  w.box(p(0,base,.032),[.79,.185,4.96],border)
  w.box(p(0,base-.118,.07),[.56,.108,4.78],M.cement)
  const bottom=base+.086, n=6, rows=portal?4:6
  for(let j=0;j<=rows;j++){
    const y=bottom+(mid-bottom)*j/rows
    w.box(p(0,y),[.13,(j===rows||j===2)?.094:.036,4.4],dark)
    for(let k=0;k<=n;k++){
      const u=-rad+2*rad*k/n
      if(!j)w.box(p(u,(bottom+mid)/2),[.089,mid-bottom,k%3===0?.078:.036],dark)
      if(k===n||j===rows)continue
      const i=u+2*rad/n,h=y+(mid-bottom)/rows
      const a=p(u,y,-.026),b=p(i,y,-.026),c=p(i,h,-.026),d=p(u,h,-.026)
      const chance=rand()
      if(chance>.36)w.face(a,b,c,d,glass)
      else if(chance>.12){
        const f=mix(a,c,rand(.28,.82)),g=mix(b,d,rand(.27,.69))
        w.face(a,b,f,null,glass)
        w.face(c,d,g,null,glass)
        w.face(d,a,mix(a,c,.18),null,glass)
      }
    }
  }
}

const arch=(z,u,inner=0)=>[(10.89-inner*.61)*Math.sin(u*PI2),9.42+(4.7-inner)*Math.cos(u*PI2),z]
function roof(w,rng){
  const count=24
  for(let k=0;k<=8;k++){
    const z=-24+k*5.5
    for(let j=0;j<count;j++){
      const a=j*2/count-1,b=(j+1)*2/count-1
      const p=arch(z,a),q=arch(z,b),i=arch(z,a,.88),o=arch(z,b,.88)
      w.beam(p,q,.22,.21,dark);w.beam(i,o,.175,.157,dark)
      w.beam(j%2?p:i,j%2?o:q,.081,.107,steel)
      if(j%4===0)w.beam(p,i,.135,.145,steel)
      if(k===8)continue
      w.beam(p,add(p,Z,5.5),.096,.143,steel,Y)
      const solid=Math.abs((a+b)/2)>.62||k===7||k===0||j===11||j===12
      for(let f=0;f<4;f++){
        const off=5.5*f/4
        const r=add(p,Z,off),s=add(q,Z,off)
        const u=add(s,Z,1.375),v=add(r,Z,1.375)
        const torn=(k===5||k===4)&&j>2&&j<8&&rng()>.36
        if(!torn&&solid)w.face(r,s,u,v,rng()<.26?M.rust:M.roofing)
        if(!solid&&!torn){
          const value=rng()
          if(value>.35)w.face(r,s,u,v,glass)
          else if(value>.17)w.face(r,s,mix(v,s,.44),null,glass)
          if(f!==0)w.beam(r,s,.042,.06,tar)
        }
      }
      w.detail(30,()=>{
        for(const v of [i,p]){
          w.tube(add(v,Z,-.118),add(v,Z,.118),.047,steel,7,.047,true)
        }
      })
    }
    if(k===0||k===8)continue
    for(const side of [-1,1]){
      const x=side*10.39
      w.beam([x,6.9,z],[side*7.32,12.1,z],.198,.174,steel)
      w.beam([x,8.52,z],[side*6.88,11.56,z],.14,.144,steel)
      w.box([x,8.41,z],[.54,.35,.46],M.rust)
      w.tube([x,9,z],[0,10.4,z],.028,steel,6)
      w.box([side*7.85,11.54,z],[.24,.55,.25],steel)
    }
    w.tube([0,10.45,z],[0,13.75,z],.048,jade,6)
    w.tube([-8.86,10.4,z],[8.86,10.4,z],.044,steel,6)
    for(const x of [-4.5,4.5]){
      const y=rng(6.25,8.62)
      w.tube([x,10.4,z],[x,y,z],.016,tar,5)
      w.tube([x,y,z],[x,y-.2,z],.088,tar,8)
      w.tube([x,y-.2,z],[x,y-.47,z],.16,jade,16,.447,true)
      w.tube([x,y-.46,z],[x,y-.49,z],.46,dark,16,.46,true)
      w.tube([x,y-.49,z],[x,y-.57,z],.21,border,14,.154,true)
    }
  }
  for(const side of [-1,1]){
    const x=side*10.95
    w.box([x,9.58,-2],[.81,.6,44.6],M.ruin)
    for(const h of [9.12,9.29,9.84])w.box([x-side*.21,h,-2],[.64,.124,44.52],border)
    w.box([side*10.5,9.04,-2],[.35,.21,44],steel)
    w.tube([side*10.38,8.75,-24],[side*10.38,8.75,20],.1,dark,9)
  }
}

function endWall(w,z,entrance){
  const k=entrance?1:-1
  const bottom=entrance?0:1.44
  for(const s of [-1,1]){
    w.box([s*7.18,bottom+2.3,z],[7.74,4.6,.71],flaking,true,0,6)
    w.box([s*7.16,bottom+.81,z+.383*k],[7.69,1.62,.114],painted,false,0,6)
    w.box([s*7.13,bottom+1.68,z+.427*k],[7.67,.13,.185],border)
    w.box([s*7.8,7.45+bottom*.5,z],[6.4,5.78-bottom,.63],M.brick,true,0,4)
    for(const x of [3.35,4.58,10.46]){
      w.box([s*x,bottom*.5+4.72,z],[.51,9.44-bottom,.9],M.cement,true,0,5)
      w.box([s*x,bottom+.74,z],[.74,1.48,1.07],painted,true)
      w.box([s*x,bottom+1.48,z],[.86,.17,1.18],border)
    }
    for(let j=0;j<8;j++){
      const a=.43+j*.57/8,b=a+.57/8
      const p=arch(z,s*a),q=arch(z,s*b)
      if(q[1]>10.34)w.face(p,q,[q[0],10.34,z],[p[0],10.34,z],M.ruin)
    }
  }
  w.box([0,4.37+bottom,z],[9.65,1.23,.74],M.cement,true,0,6)
  w.box([0,3.8+bottom,z+.11*k],[9.83,.18,1.12],M.stone)
  if(!entrance)w.box([0,3.31,z],[6.6,3.84,.51],M.brick,true,0,4)
  for(let i=0;i<=14;i++){
    const a=i/7-1,b=(i+1)/7-1,x=a*4.5
    const top=9.36+3.55*Math.sqrt(Math.max(0,1-a*a))
    const nxt=9.36+3.55*Math.sqrt(Math.max(0,1-b*b))
    w.box([x,(5+bottom+top)/2,z],[i%2?.05:.124,top-5-bottom,.18],dark)
    if(i===14)break
    w.beam([x,top,z],[b*4.5,nxt,z],.27,.84,M.stone)
    w.face([x,top,z],[b*4.5,nxt,z],[b*4.5,13.97,z],[x,13.97,z],M.ruin)
    for(let j=0;j<8;j++){
      const h=5+bottom+j*.92
      if(h>=Math.min(nxt,top))break
      w.box([x+.322,h,z],[.643,.061,.15],dark)
      if((i+j*3)%5)w.face([x,h,z],[b*4.5,h,z],[b*4.5,Math.min(h+.92,nxt),z],[x,Math.min(h+.92,top),z],glass)
    }
  }
  if(entrance){
    for(const x of [-2.7,2.7])w.box([x,1.8,z],[.15,3.6,.39],jade,true)
    w.sign('platform',[0,4.42,z+.395],5.72,.93)
    for(const [x,sign] of [[-7.1,'evacuate'],[7.1,'refuge']])w.sign(sign,[x,2.96,z+.374],2.65,1.74)
  }else{
    w.sign('shelter',[0,3.47,z-.27],5.6,1.77,PI,'graffiti')
  }
}

function masonry(w,rng){
  // Sunlit wall and deep gallery wall. The opening in bay five exits to the market.
  for(let i=0;i<=8;i++){
    const z=-24+i*5.5
    for(let side of [-1,1]){
      const x=11.17*side
      w.box([x,4.74,z],[.85,9.48,.56],M.ruin,true,0,6)
      w.box([x-side*.38,4.54,z],[.63,9.08,.59],flaking,true,0,6)
      w.box([x-side*.46,1.02,z],[.76,2.04,.785],painted,true,0,5)
      for(let h of [.173,2,6.5,8.88]){
        w.box([x-side*.525,h,z],[.86,.2,.89],border)
        w.box([x-side*.51,h-.14,z],[.84,.084,.82],M.stone)
      }
      if(i%2===1||side>0){
        w.tube([side*10.214,.075,z+.237],[side*10.214,8.91,z+.237],.076,jade,10)
        for(let h of [.34,1.45,2.63,4.35,6.23,8.1])
          w.tube([side*10.214,h,z+.237],[side*10.214,h+.091,z+.237],.097,steel,10,.097,true)
      }
    }
    if(i===8)break
    archedLight(w,z+2.75,-1,rng,i===4)
    const open=[1,3,5].includes(i)
    if(open){
      for(const j of [-1,1])w.box([11.1,1.61,z+2.75+1.865*j],[.53,3.22,1.215],painted,true,0,8)
      w.box([11.1,3.55,z+2.75],[.53,.76,5.06],M.cement,true)
      w.sign(i===3?'clinic':i===5?'office':'exit',[10.81,3.51,z+2.75],2.63,.58,-PI2)
    }else{
      w.box([11.1,1.97,z+2.75],[.53,3.94,5.04],M.ruin,true,0,9)
      w.box([10.8,.776,z+2.75],[.09,1.55,5.04],painted,false,0,7)
      w.box([10.765,1.61,z+2.75],[.16,.12,5.04],border)
    }
    w.box([11.13,6.68,z+2.75],[.58,5.52,5.03],i%2?flaking:M.panel,true,0,4)
    w.box([10.81,6.535,z+2.75],[.132,3.07,3.528],tar)
    for(let j=0;j<=6;j++)w.box([10.732,6.535,z+1.02+j*.576],[.08,3.07,.043],M.plate)
    for(let j=0;j<=3;j++)w.box([10.721,5.044+j,z+2.75],[.113,.075,3.55],M.plate)
    w.box([10.761,4.918,z+2.75],[.42,.174,3.9],M.cement)
  }
  endWall(w,-24,true);endWall(w,20,false)
}

function promenade(w){
  // The stairs use their real treads as Exact3 colliders.
  w.rect([-11,0,12.2],[22,0,0],[0,0,-36.2],M.tile,14)
  w.obstacle([0,-.3,-5.9],[22,.6,36.2],M.tile)
  w.box([0,.698,17.5],[22,1.396,5],M.brick,true)
  w.rect([-11,1.44,20],[22,0,0],[0,0,-5],M.stone,12)
  w.obstacle([0,1.414,17.5],[22,.052,5],M.stone)
  for(let i=0;i<8;i++){
    const z=12.2+.35*i
    const h=(i+1)*.18
    w.box([0,h/2,z+.175],[12,h,.35],M.cement,true,0,7)
    w.box([0,h+.002,z+.041],[12,.016,.094],border)
    w.box([0,h-.031,z-.008],[12,.052,.028],dark)
    for(let j=0;j<30;j++)w.box([-5.85+j*.398,h+.013,z+.048],[.28,.006,.023],yellow)
  }
  for(const side of [-1,1]){
    w.box([side*8.5,.72,13.6],[5,1.44,2.8],M.stone,true,0,7)
    w.box([side*8.58,1.647,12.356],[5.01,.415,.38],M.ruin,true,0,8)
    w.box([side*8.58,1.875,12.356],[5.091,.111,.458],M.cement)
    w.tube([side*10.26,7.82,-23.53],[side*10.26,7.82,19.5],.047,jade,8)
    for(const u of [2.83,5.807]){
      const x=side*u
      for(let i=0;i<3;i++){
        const z=12.29+i*1.38,h=(1+i*3.8)*.18
        w.tube([x,h-.115,z],[x,h+.909,z],.039,jade,10,.039,true)
        w.tube([x,h,z],[x,h+.091,z],.093,steel,10,.08,true)
      }
      for(let ht of [.52,.914]){
        const p=[x,.053+ht,11.87],q=[x,1.45+ht,14.71]
        w.tube(p,q,.044,steel,10,.044,true)
        w.tube(q,add(q,Z,.75),.044,steel,10,.044,true)
      }
      w.obstacle([x,1.18,13.666],[.115,2.36,3.45],steel)
    }
    for(let z=-23.75;z<12;z+=.5){
      if(z>0&&z<2.55)continue
      w.box([side*8.96,.006,z],[.194,.016,.485],M.panel)
    }
  }
}

function gallery(w){
  for(const [x,z,width,length] of [[8.912,-12.76,3.79,22.25],[8.912,9.05,3.79,6.03],
    [7.39,2.2,.747,7.67],[10.317,2.2,.98,7.67]]){
    w.box([x,3.86,z],[width,.4,length],M.stone,true,0,4)
  }
  w.box([7.057,3.745,-5.91],[.28,.56,35.95],M.rust)
  for(let j=0;j<=6;j++){
    const z=-23.425+j*5.5,x=7.193
    w.box([x,.29,z],[.74,.58,.75],M.cement,true)
    w.box([x,1.9,z],[.39,3.58,.49],jade,true)
    for(const k of [-1,1]){
      w.box([x,1.858,z+k*.229],[.473,3.62,.055],steel)
      w.beam([x,2.6,z],[x,3.68,z+k*1.08],.152,.21,steel,X)
    }
    w.box([x,3.405,z],[.618,.3,.741],M.plate)
  }
  for(let i=0;i<60;i++){
    const z=-23.6+i*.59
    w.tube([7.095,4.035,z],[7.095,5.082,z],i%3?.022:.045,jade,6)
    if(!(i%3))w.tube([7.095,4.028,z],[7.095,4.152,z],.086,steel,8,.076,true)
  }
  for(const h of [4.18,4.56,5.092])w.tube([7.095,h,-23.64],[7.095,h,12.02],.047,steel,8)
  w.obstacle([7.05,4.638,-5.91],[.112,1.15,35.95],steel)
  w.box([8.91,4.585,11.985],[3.67,1.05,.17],jade,true)
  // Stair from the side arcade to its balcony.
  for(let i=0;i<22;i++){
    const z=5.6-i*.33,h=(i+1)*4.06/22
    w.box([8.82,h-.088,z],[1.86,.176,.33],M.boards,true)
  }
  for(const x of [7.901,9.736]){
    w.beam([x,.01,5.77],[x,3.985,-1.56],.19,.13,steel,X)
    w.tube([x,.92,5.77],[x,4.99,-1.56],.043,jade,8)
    for(let i=0;i<=22;i+=2)w.tube([x,i*4.06/22,5.77-i*.33],[x,i*4.06/22+.91,5.77-i*.33],.031,steel,7)
  }
}

function clock(w){
  const p=[.48,6.47,-5.325],q=t=>[p[0],p[1],p[2]+t]
  for(let x of [-.71,.71])w.tube([p[0]+x,7.48,p[2]],[p[0]+x,13.87,p[2]],.051,steel)
  w.tube(q(-.27),q(.27),1.36,jade,36,1.36,true)
  for(const side of [1,-1]){
    w.tube(q(.274*side),q(.311*side),1.284,brass,48,1.284,true)
    w.tube(q(.314*side),q(.328*side),1.205,mat('grime',0xe2d9bc,2.8),48,1.205,true)
    w.tube(q(.331*side),q(.451*side),.111,dark,12,.084,true)
    const tip=(theta,r,z=.345)=>[p[0]+side*r*Math.sin(theta),p[1]+r*Math.cos(theta),p[2]+side*z]
    for(let i=0;i<60;i++){
      const a=TAU*i/60
      w.beam(tip(a,1.13),tip(a,i%5?1.066:.926),i%5?.018:.076,.015,tar)
    }
    for(let a of [2.76,-1.34])w.beam(tip(a,-.15,.393),tip(a,a<0?.953:.714,.393),a<0?.062:.117,.039,tar)
  }
}

export function station(w){
  const rng=random(4057)
  promenade(w)
  masonry(w,rng)
  roof(w,rng)
  gallery(w)
  clock(w)
  w.fire([brazier[0],.74,brazier[2]],1)
  w.prop('barrel_stove',brazier,.4)
  w.obstacle([brazier[0],.415,brazier[2]],[.54,.83,.54],M.iron)
  w.prop('metal_office_desk',[5.57,0,5.79],-.25)
  w.obstacle([5.57,.39,5.79],[1.5,.784,.7],steel,-.25)
  w.prop('vintage_radio_transceiver',[5.385,.79,5.904],-.31)
  w.signal(0,[5.385,1.041,5.904])
}
