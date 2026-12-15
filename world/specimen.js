// NC-08, a 13.7 metre humpback. The mount has no teeth and no flukes.
// The lower jaw hangs on a separate pair of slings. Phalanges fan out
// beneath the shoulder, while the tail carries a row of chevron bones.
import {mat,finishes,add,X,Y,Z,clamp,mix,unit,random,steel,tar} from './build.js'
import {Frame} from './frame.js'
import {shape,branch} from './organic.js'
import {loft,turn} from './form.js'

const ivory=c=>({...mat('stone',c,.785),layer:finishes.BONE})
const aged=ivory(0xb8a179)
const sun=ivory(0xeddab4)
const bone=ivory(0xdac39c)
const joint=ivory(0x9a805e)
const sides=[-1,1]
const boneAxes=[X,Y,Z]
const tube=(f,p,m=bone,n=9,k=7)=>branch(f,p,m,n,k)
const end=(f,p,s,m=aged,a=boneAxes,n=9,k=5)=>shape(f,p,a,s,m,n,k)
const axis=x=>[x,5.617+.461*Math.cos((x+.687)*.417)+.049*x,.311*Math.sin(.564*x+.78)]
const at=(x,y=0,z=0,r)=>{
  const p=axis(x)
  const q=[x,p[1]+y,p[2]+z]
  if(r!==undefined)q.push(r)
  return q
}

function spine(f){
  const links=[]
  // Short, closely packed cervical vertebrae, then the thoracic and
  // lumbar series. Taper both the centra and processes at the peduncle.
  for(let i=0;i<7;i++)links.push([-.035*i-2.874,.039,.356-i*.006])
  links.reverse()
  for(let i=0;i<14;i++)links.push([-2.747+i*.204,.184,.309+i*.0051])
  for(let i=0;i<10;i++)links.push([.131+i*.267,.237,.376-i*.006])
  let p=2.674
  for(let i=0;i<23;i++){
    const d=.266-i*.00789
    links.push([p,d*.871,.299-i*.01064])
    p+=d
  }
  for(const [i,[x,w,h]] of links.entries()){
    const q=axis(x)
    const support=clamp((x+3.23)*2,.296,1)*clamp((6.724-x)*.54,.079,1)
    const side=h*.5
    const height=support*(.47+.173*Math.sin(x*.491+.736))
    const a=x=>add(q,X,x*w)
    turn(f,q,X,[[.057*h,-w*.488],[side,-w*.479],[.477*h,-w*.312],
      [.402*h,-w*.11],[.431*h,.207*w],[side,.411*w],[.514*h,.478*w],[.059*h,.481*w]],i%7===4?aged:bone,i<42?9:7)
    if(i<53)f.tube(a(.436),add(axis(links[i+1][0]),X,-links[i+1][1]*.424),side*.581,joint,7)
    if(i<7||i>49)continue
    const k=.094*support
    for(const s of sides){
      const p=s*side
      tube(f,[at(x,0,p*.465,k*.636),at(x,.146*support,p*.717,k*.742),
        at(x+.053*support,.243*support,0,k*.739)],bone,4,6)
      if(i<38){
        const reach=s*(.479+.164*Math.sin(x*1.126+1.312))*support
        tube(f,[at(x,.031,p*.641,k*.876),at(x+.035,.029,reach*.731,k*.551),
          at(x+.014,-.039,reach,.048*support)],i%9===0?sun:bone,4,6)
      }
    }
    tube(f,[at(x+.033*support,.169*support,0,k*.857),
      at(x+height*.187,height*.787,0,k*.447),at(x+height*.413,height,0,k*.386)],bone,4,6)
    if(i>=34&&i<47){
      const h=.349*support
      tube(f,[at(x,0,side*.72,k*.527),at(x+.031,-h*.616,0,k*.339),
        at(x+h*.629,-h,0,k*.263)],aged,4,6)
      tube(f,[at(x,0,-side*.72,k*.484),at(x+.024,-h*.573,0,k*.298)],bone,2,5)
    }
  }
  return links.slice(7,21)
}

function thorax(f,links,r){
  for(let i=0;i<links.length;i++){
    const [x]=links[i],v=i/13
    const width=.714+.461*Math.sin(.229+v*2.866)-.113*v
    const depth=1.84+.162*Math.sin(v*5.61)-.533*v
    for(const s of sides){
      const u=s*width*r(.989,1.011)
      const d=depth*r(.974,1.024)
      const a=.17+v*.477
      const tail=clamp((i-9)*.171)
      const k=r(.906,1.092)
      const pt=(dx,y,z,h)=>at(x+dx,y*d,z*u,h*k)
      tube(f,[pt(0,.044,.288,.072),pt(-.014,.004,.611,.063),pt(a*.16,-.133,.904,.059),
        pt(a*.49,-.391,1.044,.049),pt(a*.73,-.714+.171*tail,.884,.043),
        pt(a*.947,-.911+.278*tail,.576,.041),pt(a*1.137,-1+.338*tail,.129+v*.261,.029)],i%4===0?sun:bone,15,7)
      if(i%2===0)end(f,pt(.017,.01,.438,0).slice(0,3),[.141,.122,.138],aged,boneAxes,7,4)
    }
  }
  const stern=at(-2.469,-1.836,0)
  end(f,stern,[.557,.161,.592],bone)
  for(const s of sides){
    tube(f,[at(-2.292,-1.824,.03*s,.137),at(-1.936,-1.951,.144*s,.072),
      at(-1.326,-1.943,.217*s,.027)],bone,8)
  }
}

function head(f){
  const p=at(-3.499,-.237)
  end(f,p,[1.557,1.347,1.654],bone,boneAxes,19,11)
  end(f,at(-3.858,-.087),[1.374,.776,1.633],sun,boneAxes,16,9)
  end(f,at(-3.018,-.051),[.498,.526,.641],aged)
  for(const s of sides){
    // A pair of thin, bowed maxillae with separate premaxillary ridges.
    const rows=[],lower=[]
    for(let i=0;i<=27;i++){
      const t=i/27,x=-3.792-t*3.063
      const wide=.741*(1-t)**.569+.131*Math.sin(3.07*t)+.034
      const h=-.136-.28*t+.125*Math.sin(t*3.4)
      const piece=(k,y)=>at(x,h+y*(1-.717*t),s*k*wide).slice(0,3)
      rows.push([piece(.032,.164),piece(.316,.081),piece(.643,.048),piece(.92,.008),piece(1,-.071),piece(.936,-.144)])
      lower.push([piece(.936,-.144),piece(.691,-.151),piece(.232,-.127),piece(.031,-.054),piece(.032,.164)])
    }
    loft(f,rows,[sun,bone,bone,bone,aged],{span:.39})
    loft(f,lower,[aged,bone,bone,sun],{span:.51})
    tube(f,[at(-3.222,-.062,s*.613,.261),at(-3.84,-.141,s*.73,.187),
      at(-4.881,-.408,s*.676,.07),at(-6.22,-.427,s*.326,.046),at(-6.84,-.483,s*.037,.047)],aged,19,8)
    tube(f,[at(-3.392,.338,s*.237,.166),at(-3.932,.255,s*.211,.122),
      at(-4.488,.024,s*.156,.085),at(-6.792,-.326,s*.063,.039)],sun,18,8)
    // Orbit and zygomatic arch.
    tube(f,[at(-3.926,-.16,s*.586,.16),at(-3.713,-.254,s*.863,.117),
      at(-3.51,-.457,s*.93,.073),at(-3.129,-.327,s*.687,.121)],bone,12,9)
    tube(f,[at(-3.933,-.249,s*.68,.129),at(-3.688,-.591,s*.921,.062),
      at(-3.422,-.648,s*.861,.086),at(-3.228,-.487,s*.686,.144)],sun,11,7)
    end(f,at(-3.222,-.548,s*.551),[.424,.416,.423],joint)
    // Mandible hangs well below the top of the skull. It is broad at the
    // joint and rounds across the tip without meeting its opposite.
    tube(f,[at(-3.267,-.593,s*.591,.224),at(-3.544,-.946,s*.814,.189),
      at(-4.198,-1.179,s*.971,.161),at(-5.312,-1.183,s*.908,.115),
      at(-6.371,-1.004,s*.51,.094),at(-6.745,-.827,s*.177,.083),
      at(-6.803,-.782,s*.052,.052)],bone,28,11)
    tube(f,[at(-3.812,-1.096,s*.911,.124),at(-3.769,-.756,s*.829,.049),
      at(-3.819,-.692,s*.811,.024)],aged,6,8)
    for(let j=0;j<4;j++){
      const x=-4.064-.568*j,z=(.913-j*.119)*s
      f.tube(at(x,-.141-.053*j,z*.836),at(x,-1.123+.056*j,z),.0047,tar,5)
    }
  }
  tube(f,[at(-3.481,-.818,0,.164),at(-3.513,-1.02,0,.091),at(-3.043,-1.392,0,.053)],aged,11,7)
}

function flipper(f,s,r,hang){
  // The scapula is a fan, followed by a short humerus, the radius and
  // ulna, the wrist and four progressively shorter articulated digits.
  const q=x=>at(x,-1.246,s*1.211)
  const a=[-2.606,-.981,s*1.205]
  const root=at(...a)
  const rows=[]
  for(let i=0;i<=16;i++){
    const t=i/16
    const offset=Math.sin(t*Math.PI)
    const low=at(-2.951+.703*t,-.982-.256*offset,s*(1.121+.143*offset))
    const high=at(-2.976+1.184*t,-.769+.331*offset,s*(.93+.121*t))
    rows.push([low,add(mix(low,high,.214),Z,.049*s),add(mix(low,high,.772),Z,.036*s),high])
  }
  loft(f,rows,bone,{span:.637})
  tube(f,[root,at(-2.169,-.489,s*1.067,.061),at(-1.809,-.762,s*1.043,.03)]
    .map((p,i)=>[...p.slice(0,3),i?p[3]:.104]),aged)
  const jointA=q(-2.614)
  const elbow=at(-2.127,-1.558,s*1.687)
  const hand=at(-1.447,-1.961,s*2.477)
  end(f,jointA,[.44,.391,.312],bone)
  tube(f,[[...jointA.slice(0,3),.184],at(-2.369,-1.421,s*1.368,.103),[...elbow.slice(0,3),.149]],sun,9,9)
  for(const dir of sides){
    const offset=dir*.116
    tube(f,[add(elbow,X,offset).concat(.091),add(mix(elbow,hand,.47),X,offset*1.371).concat(.056),
      add(hand,X,offset).concat(.088)],bone,8,7)
  }
  for(let i=0;i<6;i++)end(f,add(add(hand,X,(i%3-1)*.147),Z,s*Math.floor(i/3)*.123),
    [.148,.127,.159],i%2?bone:aged,boneAxes,7,4)
  for(let i=0;i<4;i++){
    const n=[5,9,8,4][i],d=i-1.5
    let start=add(add(hand,X,d*.128),Z,.191*s)
    for(let j=0;j<n;j++){
      const h=r(.93,1.032)*(.384-.024*j)
      const a=j/n
      const dir=unit([.736+.234*d+.511*a,-.361-.233*a,s*(.94-.134*d-.131*a)])
      const finish=add(start,dir,h)
      const radius=(.064-.035*a)*r(.864,1.134)
      tube(f,[start.concat(radius),mix(start,finish,.47).concat(radius*.676),
        add(finish,dir,-.016).concat(radius*.89)],i===1?sun:bone,4,6)
      start=finish
    }
    if(i===1)hang(start,.006)
  }
}

export function specimen(frame,roof){
  const f=new Frame(frame,[-1.183,-.142,-.619],-.216)
  const rng=random(179947)
  const hang=(foot,radius)=>{
    const p=f.at(foot)
    // Pick a purlin which still spans the missing panes of glass.
    const pitch=12.496/12
    let r=Math.round(p[0]/pitch)
    if(Math.abs(r)<4)r=2*Math.round(r*.5)
    const x=r*pitch
    const top=[x,roof(x)-.087,p[2]]
    frame.tube(p,top,radius,tar,6)
    frame.box(top,[.191,.168,.105],steel)
  }
  f.detail(100,()=>{
    const links=spine(f)
    head(f)
    thorax(f,links,rng)
    for(const s of sides)flipper(f,s,rng,hang)
  },true)
  for(const x of [-5.679,-3.664,-1.527,.811,3.583,6.292]){
    const a=axis(x),d=x< -3.46?1.183:0
    hang(add(a,Y,-d),.0091)
  }
}
