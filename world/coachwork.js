// The harbour wagons and saloons are two bodies on a common running gear.
// All measurements in metres. Positive Z is the radiator end.
import {mat,PI,TAU,X,Y,Z,add,mix,scale,clamp,random,finishes} from './build.js'
import {loft,trim,turn,rim,cap} from './form.js'

const rubber=mat('cement',0x201f1f,.41)
const shadow=mat('plate',0x151411,.875)
const metal=hex=>({...mat('grime',hex,.519),layer:finishes.NICKEL})
const chrome=metal(0xaba99e)
const welt=mat('grime',0x938673,.834)
const liner=mat('plate',0x312921,.964)
const glass={...mat('grime',0x809390,1.11,'glass'),layer:finishes.SAFETY}
const textile={...mat('grime',0x5c5344,1.26),layer:53}
const pad={...textile,t:[85,71,53]}
const sides=[-1,1]
export const axles=[-1.416,1.379]
const seq=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i))
const sq=x=>x*x
const bump=(x,z,u,v,w,h)=>Math.exp(-sq((x-u)/w)-sq((z-v)/h))

function top(z){
  return .922-.016*z-.022*sq(z*.787)-.056*sq(Math.max(0,Math.abs(z)-1.704)*1.857)
}
function width(z){
  const t=Math.max(0,Math.abs(z)-1.698)
  return .911-.028*sq(z*.465)-.064*(t*1.806)**3
}
function hip(z){
  return width(z)-.083
}
function weltAt(side,z){
  return [side*hip(z),top(z),z]
}
function dent(style,x,z){
  if(style<2)return 0
  if(style===2)return .222*bump(x,z,-.265,1.679-.41*x,.623,.108)
    -.193*bump(x,z,-.482,1.916,.325,.237)+.106*bump(x,z,-.611,1.323,.173,.147)
  return -.128*bump(x,z,.476,1.77,.323,.28)+.063*bump(x,z,.284,1.53-.251*x,.464,.085)
    +.096*bump(x,z,.613,1.232,.138,.177)
}
export function bonnet(style,s,z){
  const x=s*hip(z)
  const bead=.012*bump(Math.abs(x),z,.525,1.576,.048,.582)
  return [x,top(z)+.037*(1.-s*s)+bead+dent(style,x,z)*clamp((1.-Math.abs(s))*6.),z]
}

function panels(f,m,side,style,tier){
  const n=[28,13,6][tier]
  const sections=[-2.252,-2.217,-2.117,-1.931,-.988,-.819,-.516,-.101,.106,.513,.938,1.896,2.07,2.171,2.212]
  for(const axis of axles){
    for(let i=0;i<=n;i++)sections.push(axis-.356*Math.cos(i*PI/n))
    sections.push(axis-.391,axis+.391)
  }
  const rows=[],mould=[],lip=[],sill=[]
  for(const z of sections.sort((a,b)=>a-b)){
    const dz=Math.abs(z-axles[+(z>0)])
    const y0=dz<.358?.316+Math.sqrt(Math.max(0,.356**2-dz*dz)):.19+.082*sq(z/2.2)
    const x=width(z),y=top(z),a=side
    const flare=clamp((y0-.24)*5)
    const abuse=style>=2&&z>1.76?.073*sq((z-1.76)/.48)*(side===1?1:.36):0
    const band=[
      [a*(x-.103),y0+.029,z],[a*(x-.027+flare*.042),y0,z],
      [a*(x-.014+flare*.034-abuse*.21),y0+.031,z],
      [a*(x-.007+flare*.019-abuse*.54),Math.max(y0+.045,y-.223),z],
      [a*(x-abuse),Math.max(y0+.061,y-.128),z],
      [a*(x-.009-abuse*.77),Math.max(y0+.077,y-.048),z],
      [a*(x-.023-abuse*.53),y-.016,z],weltAt(a,z)
    ]
    rows.push(band)
    mould.push(add(band[4],X,a*.004))
    if(dz<.358)lip.push(add(band[1],X,a*.001))
    if(Math.abs(z)<1.076)sill.push(add(band[1],Y,.032))
  }
  loft(f,rows,[liner,m,m,m,m,m,m],{fold:[1,4],span:1.284})
  // Fold the wing back into the nose and the gate. Otherwise the engine
  // cavity is visible through a triangular hole above the side light.
  for(const [s,row] of [[-1,rows[0]],[1,rows.at(-1)]]){
    const edge=row.at(-1),k=s>0?.017:.016
    const end=[edge[0],.672,edge[2]+s*k]
    f.face(row[4],row[5],row[6],end,m)
    f.face(row[6],edge,add(add(edge,Z,k*s),Y,-.021),end,m)
    f.face(row[3],row[4],end,[edge[0],row[3][1],edge[2]],m)
  }
  if(tier<2){
    trim(f,mould,.0177,rubber,tier?4:7,false,null,true)
    trim(f,sill,.024,liner,5)
    if(!tier)trim(f,mould.map(p=>add(p,Y,.011)),.0067,chrome,5)
  }
  for(let i=0;i<2;i++){
    const arch=lip.slice(i*(n+1),(i+1)*(n+1))
    loft(f,arch.map(p=>[p,add(p,X,-.281*side)]),shadow,{span:.793})
    if(tier<2)trim(f,arch,tier?.015:.0129,style===2?liner:chrome,6)
  }
  // The lower door stamping dies into the rear wheel arch.
  if(tier===2)return
  for(const bottom of [-1.012,-.062,.924]){
    const a=bottom<-.8?-1.362:bottom-.032
    const edge=seq(6,t=>{
      const z=a+(bottom-a)*t**1.8
      const y=top(z)-.018-(bottom<-.8?.244:.641)*t
      const inset=.008+.023*(1-t)**5+.014*t**3
      return [side*(width(z)-inset+.0085),y,z]
    })
    if(bottom<-.8){
      edge.push([side*.909,.579,-1.131],[side*.904,.437,-1.026],[side*.9,.261,-1.011])
    }
    trim(f,edge,.0069,shadow,4)
  }
  for(const z of [-.919,.088]){
    const y=top(z)-.209,x=width(z)*side
    const path=seq(10,t=>[x+side*(.002+.047*Math.sin(PI*t)**.49),y+.013*Math.sin(PI*t),z-.092+.184*t])
    f.box([x,y,z],[.016,.049,.204],rubber)
    trim(f,path,.014,chrome,7)
    if(!tier){
      const p=[x,y-.059,z-.052]
      f.tube(p,add(p,X,.013*side),.017,chrome,10,.013,true)
    }
  }
}

function horizontal(f,m,style,tier,wagon){
  const out=(s,z)=>bonnet(style,s,z)
  const across=[34,16,7][tier]
  const run=[32,11,5][tier]
  const rows=seq(run,t=>seq(across,s=>{
    const z=.83+(2.212-.83)*t
    return out(s*2-1,z)
  }))
  loft(f,rows,m,{span:1.43})
  // Fold the skirt behind the wing to seal the seam between the
  // independent wheel arch and bonnet subdivisions at each tier.
  for(const edge of [0,across]){
    const tuck=edge===0?1:-1
    loft(f,rows.map(row=>[row[edge],add(row[edge],[tuck*.006,-.022,0],1)]),m)
  }
  loft(f,rows.at(-1).map(p=>[p,add(add(p,Z,.017),Y,-.022),[p[0],.681,2.226]]),m)
  const rear=seq(tier===2?3:8,t=>seq(across,s=>out(2*s-1,-2.252+t*(wagon?.271:.686))))
  loft(f,rear,m,{span:1.36})
  loft(f,rear[0].map(p=>[p,add(add(p,Z,-.016),Y,-.021),[p[0],.704,-2.27]]),m)
  if(tier===2)return
  for(const s of sides){
    trim(f,seq(run,t=>add(out(s*.913,1.023+1.162*t),Y,.0027)),.0059,shadow,4)
    if(!wagon)trim(f,seq(10,t=>add(out(s*.866,-2.203+.478*t),Y,.0035)),.0065,shadow,4)
  }
  trim(f,seq(across,s=>add(out(s*1.837-.918,1.022+.071*(1.-sq(2*s-1))),Y,.0034)),.0061,rubber,4)
  if(tier===0){
    for(const side of sides)for(let i=0;i<18;i++){
      const x=side*(.147+.028*i)
      const a=out(x,.989+.074*(1.-sq(x)))
      f.beam(a,add(out(x,1.049+.074*(1.-sq(x))),Y,.006),.009,.009,rubber,X)
    }
  }
}

function cab(f,m,wagon,broken,tier){
  const rear=wagon?-1.855:-1.164
  const end=wagon?-2.073:-1.701
  const eaves=wagon?1.389:1.351
  const height=(s,t)=>eaves+.052*(1.-sq(s))+.029*t
  const q=[16,10,6][tier]
  const screen=(sign,s,t)=>{
    const k=1.-s*s
    const low=sign===1?.865+.118*k:end-.077*k
    const high=sign===1?.238+.096*k:rear-.071*k
    const a=[hip(low)*s,top(low)+k*.036+.003,low]
    const b=[.681*s,height(s,0),high]
    return add(mix(a,b,t),Z,.016*sign*Math.sin(PI*t)*k)
  }
  const roof=(s,t)=>{
    const z=mix(screen(-1,s,1),screen(1,s,1),t)[2]
    const arc=(1.-sq(2*t-1))
    const roll=.031*(1.-Math.abs(s)**10)
    return [s*(.681+.023*arc),height(s,arc)+.006+roll,z]
  }
  const sideWindow=(a,s,t)=>{
    const x=end+s*(.865-end)
    const arch=4*s*(1.-s)
    const where=mix(weltAt(a,x),roof(a,s),t)
    return add(where,X,a*(.014*arch+.018)*4*t*(1.-t))
  }
  const sheet=seq(tier===2?4:9,t=>seq(q,s=>roof(s*2-1,t)))
  loft(f,sheet,m,{span:1.604})
  for(const a of sides){
    const cols=seq(q,s=>s*2-1)
    const shield=seq(tier===2?1:4,t=>cols.map(s=>screen(a,s,t)))
    loft(f,shield,glass,{uv:(_,i,j)=>[i/q,j/(shield.length-1)]})
    for(const path of [shield[0],shield.at(-1)]){
      trim(f,path,.024,rubber,tier===2?4:6)
      if(!tier)trim(f,path.map(p=>add(p,Y,.023)),.006,chrome,5)
    }
    const pillar=seq(4,t=>screen(1,a,t))
    pillar[0]=mix(pillar[0],pillar[1],-.214)
    pillar[4]=mix(pillar[4],pillar[3],-.104)
    trim(f,pillar,.042,m,tier?6:12,false,null,true)
    if(tier<2){
      const foot=add(screen(1,a,0),Y,-.022)
      f.tube(foot,add(foot,Y,.042),.062,m,tier?7:12,.045,true)
    }
    const drip=seq(9,t=>roof(a,t))
    trim(f,drip,.038,m,tier?5:12,false,null,true)
    if(tier!==2){
      trim(f,drip.map(p=>add(p,X,a*.032)),.011,chrome,6)
      trim(f,pillar.map(p=>add(p,X,-a*.038)),.013,rubber,5)
    }
    const panes=wagon?[.054,.247,.623,.968]:[.093,.56,.962]
    const breaks=[0,...panes,1]
    for(let j=1;j<breaks.length;j++){
      const u=breaks[j-1],v=breaks[j]
      const corner=j===1||j===breaks.length-1
      const brokenPane=broken&&!corner&&(j===2&&a<0||j===3&&a>0)
      const frame=(s,t)=>sideWindow(a,u+(v-u)*s,t)
      if(corner||!brokenPane){
        const W=tier===2?1:4,H=tier===2?1:3
        const rows=seq(H,t=>seq(W,s=>frame(s,t)))
        loft(f,rows,corner?m:glass,{uv:(_,i,k)=>[i/W,k/H]})
      }else if(tier<2){
        // Small scallops of glass left standing inside the rubber.
        const rng=random(413+j*251)
        let previous=.371
        for(let i=1;i<=22;i++){
          const s=i/22,t=Math.max(.033,Math.pow(Math.abs(s*2-1),6)*.42+rng(-.031,.18))
          f.face(frame(s-1/22,0),frame(s,0),frame(s,t),frame(s-1/22,previous),glass)
          previous=t
        }
        f.face(frame(.02,1),frame(.071,.616),frame(.121,.894),frame(.213,1),glass)
      }
      if(v<1){
        const upright=seq(4,t=>sideWindow(a,v,t))
        trim(f,upright,j===1?.032:.037,j===1?m:rubber,tier?5:8)
        if(!tier)trim(f,upright.map(p=>add(p,X,.033*a)),.011,chrome,5)
      }
    }
    const belt=seq(14,t=>sideWindow(a,t,.005))
    trim(f,belt,.028,rubber,tier?4:7)
    if(tier<2)trim(f,belt.map(p=>add(p,X,.025*a)),.012,chrome,5)
    if(wagon){
      const rails=seq(8,t=>add(roof(.841*a,.094+.797*t),Y,.112))
      trim(f,rails,.023,chrome,tier?4:8,false,null,true)
      for(const t of [.094,.494,.891]){
        const p=roof(.841*a,t)
        f.tube(p,add(p,Y,.113),.043,liner,7,.022,true)
      }
      if(tier<2)for(const t of [.161,.773]){
        const p=add(roof(.841*a,t),Y,.104)
        f.beam(p,[0,p[1]+.017,p[2]],[.031,.052][tier],.044,rubber)
      }
    }
    if(tier<2){
      const foot=sideWindow(a,.91,.101)
      const boss=add(foot,X,a*.193)
      const p=add(boss,Y,.073)
      trim(f,[foot,add(foot,X,a*.127),boss,p],.021,chrome,7)
      const face=(z,w,h)=>rim(w,h,.371*h,tier?3:6).map(([x,y])=>add(p,[x,y,z+x*a*.203],1))
      const back=face(-.039,.194,.112)
      const front=face(.056,.059,.031)
      const surfaces=[back,face(-.035,.209,.121),face(-.023,.213,.124),face(.006,.207,.119),
        face(.025,.188,.105),face(.044,.143,.079),face(.053,.101,.055),front]
      loft(f,surfaces,m,{closed:true,fold:[1]})
      cap(f,add(p,Z,.056),front,m,Z)
      const silver=face(-.041,.177,.097)
      loft(f,[back,face(-.046,.191,.107),face(-.046,.18,.101),silver],rubber,{closed:true})
      cap(f,add(p,Z,-.043),silver,metal(0xa1b1b5),Z)
      if(!tier)trim(f,face(-.039,.198,.116),.0028,chrome,4,true,Z)
    }
  }
  if(tier<2){
    for(const a of [-.427,.433]){
      const at=(s,t)=>add(screen(1,s,t),[0,.028,.029],1)
      trim(f,[at(a+.194,0),at(a+.077,.066),at(a-.157,.115)],.011,liner,5)
      trim(f,seq(9,s=>at(a-.42+.714*s,.137-.044*s)),.013,rubber,6)
    }
    if(broken&&!tier){
      // Hairline fractures run over, and conform to, the curved windshield.
      const rng=random(10914)
      const cracks=[]
      const u=wagon?.54:-.434,v=wagon?.60:.424
      for(let j=0;j<13;j++){
        const angle=TAU*(j+rng(-.31,.29))/13
        const range=rng(.065,.398)
        const line=seq(7,t=>add(screen(1,u+range*t*Math.cos(angle)*.502+rng(-.006,.006),
          clamp(v+range*t*Math.sin(angle)+rng(-.013,.013))),[0,.003,.004],1))
        trim(f,line,i=>.00165-i*.000173,welt,3)
        cracks.push(line)
      }
      for(let j=1;j<cracks.length;j++){
        const n=Math.floor(rng(1,5))
        if(rng()>.17)f.beam(cracks[j-1][n],cracks[j][n],.0014,.0013,welt)
      }
    }
  }
}


// Soft corners keep the seatbacks, headrests and dash from reading as crates.
function seat(f,p,w,h,d,fabric,rake=.17){
  const row=(y,t)=>rim(w*t,d*t,Math.min(.062*t,.43*d*t),3).map(([x,z])=>
    add(p,[x,h*y,z-h*y*rake],1))
  const bands=[row(-.5,.83),row(-.423,1),row(.32,1),row(.454,.973),row(.5,.824)]
  loft(f,bands,fabric,{closed:true})
  cap(f,add(p,[0,h,-h*rake],.5),bands.at(-1),fabric,scale(Y,-1))
  cap(f,add(p,[0,h,-h*rake],-.5),bands[0],fabric,Y)
}

function passengerCell(f,tier,wagon){
  f.box([0,.442,-.105],[1.503,.433,4.186],liner)
  f.box([0,.772,.759],[1.538,.163,.471],rubber)
  f.box([0,.788,-1.631],[1.518,.202,wagon?.919:.396],liner)
  for(const a of sides){
    if(tier===2){
      f.box([a*.372,.931,-.073],[.576,.566,.201],textile)
      continue
    }
    f.box([a*.801,.734,-.25],[.038,.302,2.68],liner)
    seat(f,[a*.382,.861,-1.212],.723,.47,.214,pad)
    seat(f,[a*.391,.873,-.071],.603,.531,.172,textile)
    seat(f,[a*.391,1.19,-.137],.323,.17,.139,pad)
    if(!tier){
      for(let x of [-.079,.079]){
        const p=[a*.391+x,1.073,-.12]
        f.tube(p,add(p,Y,.109),.008,chrome,5)
      }
      seat(f,[a*.386,.688,.219],.61,.095,.548,pad,.04)
      for(let i=-3;i<=3;i++){
        const p=[a*.391+i*.064,.738,.044]
        trim(f,[p,add(p,[0,1,-.147],.248),add(p,[0,1,-.164],.363)],.0037,liner,4)
      }
    }
  }
  if(tier===2)return
  f.box([-.361,.87,.687],[.449,.137,.29],shadow)
  const axis=[0,.683,-.731],centre=[-.382,.898,.484]
  const steering=t=>add(add(centre,X,.171*Math.cos(t*TAU)),[0,.731,.683],.171*Math.sin(t*TAU))
  trim(f,seq(27,t=>steering(t)).slice(1),.018,rubber,6,true,axis)
  f.tube(add(centre,axis,-.229),centre,.043,rubber,11,.057,true)
  for(const t of [.018,.482,.75])f.beam(centre,steering(t),.033,.036,rubber)
  f.box([0,1.268,.238],[.261,.074,.033],rubber)
  f.beam([0,1.251,.25],[0,1.377,.247],.023,.019,chrome)
  if(!tier){
    for(let i=0;i<4;i++){
      const p=[-.498+.086*i,.878,.538]
      const a=add(p,Z,-.012)
      f.tube(p,a,.034,chrome,14,.032,true)
      f.tube(a,add(a,Z,-.003),.029,rubber,14,.029,true)
      f.beam(add(a,Z,-.004),add(a,[-.019,.008,-.007],1),.002,.003,welt)
    }
    const knob=[.03,.866,.237]
    f.tube([0,.643,.298],knob,.013,chrome,6)
    turn(f,knob,Y,[[.017,0],[.031,.011],[.034,.044],[.026,.063],[.009,.07]],pad,10)
  }
}

export function coachwork(f,m,style,tier){
  const wagon=style%2===1
  for(const side of sides)panels(f,m,side,style,tier)
  horizontal(f,m,style,tier,wagon)
  cab(f,m,wagon,style>1,tier)
  passengerCell(f,tier,wagon)
}
