// Rest pose in metres, swimming along +X. Each tier is lofted from the
// same sections. A second shape channel describes the ventral pleats,
// pigments and the base of the two long swept pectoral fins.
import {PI,TAU,X,Y,Z,add,plus,scale,sub,cross,unit,dot,random,clamp,mix} from './build.js'
import {path} from './organic.js'
import {ease} from './sounding.js'

const sides=[-1,1]
const sgnPow=(x,n)=>Math.sign(x)*Math.abs(x)**n
const centreline=path([
  // x, lateral line, breadth, dorsal and ventral radius
  [-7.861,.014,.076,.061,.05],[-7.547,.009,.238,.119,.128],
  [-7.129,.012,.325,.223,.212],[-6.634,-.033,.357,.374,.327],
  [-5.832,-.106,.517,.58,.532],[-4.859,-.162,.683,.749,.726],
  [-4.183,-.13,.841,.831,.864],[-3.684,-.107,.993,.981,.985],
  [-3.14,-.116,1.117,1.028,1.081],[-2.284,-.102,1.294,1.154,1.224],
  [-1.412,-.056,1.456,1.326,1.356],[-.291,-.023,1.554,1.477,1.436],
  [.573,-.054,1.555,1.531,1.493],[1.262,-.047,1.501,1.51,1.402],
  [1.983,-.049,1.428,1.416,1.338],[2.629,-.06,1.352,1.167,1.157],
  [3.385,-.021,1.189,.814,.971],[4.084,.019,1.011,.514,.72],
  [4.623,.053,.779,.323,.5],[4.918,.064,.533,.215,.34],
  [5.078,.068,.291,.138,.197],[5.129,.066,.015,.018,.018],
])
// Distance, leading edge, trailing edge, thickness and dihedral. A
// V-shaped notch interrupts the trailing edge at the line of the spine.
const lobe=path([[0,-7.061,-7.93,.166,0],[.124,-7.03,-8.233,.187,-.021],
  [.373,-6.948,-8.343,.187,-.063],[.72,-6.927,-8.409,.151,-.09],
  [1.362,-7.156,-8.423,.132,-.143],[1.936,-7.475,-8.342,.094,-.108],
  [2.356,-7.846,-8.394,.057,-.067],[2.733,-8.219,-8.524,.041,.048],
  [2.929,-8.533,-8.661,.021,.062],[3.016,-8.729,-8.737,.005,.047]])
const flipper=path([[1.174,1.621,.014,.218,-.373],[1.533,1.528,.142,.198,-.418],
  [1.826,1.296,.083,.174,-.485],[2.265,1.058,-.261,.152,-.541],
  [2.836,.648,-.817,.141,-.612],[3.462,.129,-1.148,.124,-.639],
  [4.001,-.365,-1.573,.081,-.69],[4.373,-.769,-1.803,.069,-.789],
  [4.698,-1.373,-2.02,.052,-.812],[4.986,-1.938,-2.24,.036,-.776],
  [5.079,-2.261,-2.272,.009,-.72]])
const sickle=path([[.47,-2.424,-4.713,.31],[.762,-2.743,-4.312,.29],
  [.966,-3.141,-4.11,.204],[1.087,-3.413,-4.044,.137],
  [1.232,-3.595,-4.084,.076],[1.333,-3.771,-4.183,.036],
  [1.399,-4.021,-4.238,.021],[1.421,-4.236,-4.251,.005]])

// Grids share their circular seam. Finite differences along the skin
// preserve curved normals even on the thin, scalloped edges of a fin.
function rings(out,n,m,row){
  const rows=[]
  for(let j=0;j<=m;j++){
    const around=row(j/m)
    const band=[]
    for(let i=0;i<n;i++)band.push(around(i/n*TAU))
    rows.push(band)
  }
  const start=out.pos.length/3
  for(let j=0;j<=m;j++)for(let i=0;i<n;i++){
    const band=rows[j],k=(i+1)%n
    const [p,part,fin,ventral,detail]=band[i]
    out.pos.push(...p)
    out.code.push(part,fin,ventral,detail)
    const du=sub(band[k][0],band[(i+n-1)%n][0])
    const dv=sub(rows[Math.min(j+1,m)][i][0],rows[Math.max(j-1,0)][i][0])
    const normal=unit(cross(du,dv))
    out.normal.push(...normal)
    if(j===m)continue
    const a=start+n*j+i,b=start+n*j+k
    out.idx.push(a,b,b+n,a,b+n,a+n)
  }
}
function spot(out,centre,n,u,width,height,depth,part,shade,nr=8,h=4,fin=0){
  const side=unit(cross(n,u))
  const along=cross(side,n)
  rings(out,nr,h,t=>{
    const a=PI*(t*.998-.499)
    const base=add(centre,n,depth*Math.sin(a)),r=Math.cos(a)
    return angle=>[add(add(base,along,width*r*Math.cos(angle)),side,height*r*Math.sin(angle)),part,fin,Math.sin(a),shade]
  })
}
function line(out,points,thickness,part,tone,m=7,guide=Y){
  let up=guide
  rings(out,m,points.length-1,t=>{
    const i=Math.round(t*(points.length-1)),p=points[i]
    const axis=unit(sub(points[Math.min(points.length-1,i+1)],points[Math.max(0,i-1)]))
    if(Math.abs(dot(axis,up))>.994)up=Z
    const v=unit(cross(axis,up))
    up=cross(v,axis)
    const r=thickness*(.093+.907*Math.sin(PI*t)**.431)
    return a=>[add(add(p,up,r*Math.cos(a)),v,r*Math.sin(a)),part,0,Math.cos(a),tone]
  })
}
function section(x){
  let low=0,high=1
  for(let i=0;i<14;i++){
    const t=.5*(low+high)
    if(centreline(t)[0]>x)high=t
    else low=t
  }
  return centreline((low+high)*.5)
}
function lip(x){
  return 1.624+.063*Math.sin((x-1.9)*1.271)-.062*ease(3.712,4.825,x)
}
function outline(q,a,detail=1){
  const [x,y,w,h,d]=q
  const c=Math.cos(a),s=Math.sin(a),angle=Math.acos(clamp(c,-1,1))
  const jaw=ease(1.57,2.45,x)*ease(5.13,4.817,x)
  const opening=angle-lip(x)
  const ridge=1-.047*jaw*Math.exp(-((opening/.057)**2))+.032*jaw*Math.exp(-(((opening-.112)/.092)**2))
  const chin=ease(-1.918,.463,x)*ease(5.123,4.13,x)*ease(1.881,2.159,angle)
  const line=Math.sin((PI-angle)*52.21+x*.926)
  const grooves=detail*chin*(.00585*line-.0017*line*line)
  const keel=.31*ease(-3.861,-6.481,x)
  const r=1+grooves
  const z=sgnPow(s,1-.067*jaw)*(1-keel*c*c)
  const top=c>0?h:d
  const midrib=.046*jaw*Math.exp(-((angle/.083)**2))*(.72+.207*Math.sin(x*10.2))
  return [x,y+top*sgnPow(c,1-.084*jaw)*r+midrib,w*z*ridge*r]
}
function hide(out,lod){
  const n=[184,88,36][lod]
  const m=[168,87,41][lod]
  rings(out,n,m,t=>{
    const row=centreline(t)
    return a=>{
      const angle=Math.acos(clamp(Math.cos(a),-1,1))
      return [outline(row,a,lod?0:1),0,0,Math.cos(a),angle]
    }
  })
  rings(out,[32,19,11][lod],[23,12,8][lod],t=>{
    const [y,fore,aft,w]=sickle(t)
    return a=>{
      const c=Math.cos(a)
      const x=aft+(fore-aft)*(.5+.5*c)
      return [[x,y,-w*Math.sin(a)*(.876+.227*c)],6,0,t,c]
    }
  })
}


export function flukeEdge(u){
  const [span,fore,,w,offset]=lobe(Math.abs(u))
  return [fore-.012,offset-ease(1.514,2.86,span)*.042-.24*w,span*Math.sign(u)]
}

// The leading edge is thick, the scalloped trailing edge is sharp. The
// fluke halves share vertices at the notch instead of two overlapping tips.
function fins(out,lod){
  rings(out,[46,24,12][lod],[134,64,34][lod],u=>{
    const t=Math.abs(2*u-1),s=u>.5?1:-1
    const [span,fore,aft,w,offset]=lobe(t)
    const z=span*s
    const serration=(.027*Math.sin(span*31.41+s)+.013*Math.cos(span*53.5))*ease(2.956,2.456,span)
    const tip=ease(1.514,2.86,span)
    return a=>{
      const c=Math.cos(a),b=Math.sin(a),k=.5+.5*c
      const x=fore*k+(aft+serration)*(1-k)
      const y=offset+w*sgnPow(b,.83)*(1+.547*c)+tip*.158*(.73-k)+.039*(1-k)
      return [[x,y,z],4,0,b,t]
    }
  })
  for(const side of sides){
    const section=t=>{
      const [span,fore,aft,r,y]=flipper(t)
      const swell=Math.sin(31.21*t)+.26*Math.cos(56.03*t)
      const leading=fore+(.048*swell+.057*Math.cos(t*53.4))*ease(.995,.896,t)
      const trailing=aft+.041*Math.sin(span*27.01)*ease(5.013,4.277,span)
      return {span,leading,trailing,r,y}
    }
    rings(out,[30,16,10][lod],[82,37,16][lod],t=>{
      const {span,leading,trailing,r,y}=section(t)
      return a=>{
        const c=Math.cos(a*side),b=Math.sin(a*side),k=.5+.5*c
        const x=trailing+(leading-trailing)*k
        const h=y+r*b*(1+.39*c)-.106*c*Math.sin(t*2.746)
        return [[x,h,span*side],5,side,b,t]
      }
    })
    for(let j=0;j<10;j++){
      const t=.093+j*.085
      const {span,leading,y}=section(t)
      const half=.089*(1-.431*t)
      spot(out,[leading-.039,y-.099*Math.sin(t*2.746),span*side],X,Y,half,.138,half,5,t,lod===2?6:9,lod===2?3:5,side)
    }
  }
}

// The tubercles follow three longitudinal lines on the rostrum. Limpets
// and small conical barnacles follow the old scars and the lower jaw.
function rostrum(out,lod){
  const g=random(647351)
  function bump(q,a,r,tag){
    const p=outline(q,a)
    const n=unit([.142+ease(4.2,5.19,q[0])*.611,Math.cos(a),Math.sin(a)])
    const centre=add(p,n,-.14*r)
    spot(out,centre,n,X,r*1.126,r,r*.729,7,tag,lod?7:11,lod?4:6)
    if(lod>0)return
    const tangent=unit(cross(n,X))
    const along=cross(tangent,n)
    const root=add(p,n,r*.569)
    spot(out,root,n,X,r*.23,r*.219,r*.081,3,.8,7,3)
    for(let j=0;j<3;j++){
      if(g()<.52)continue
      const base=add(add(root,along,r*g(-.73,.664)),tangent,r*g(-.61,.589))
      const scale=r*g(.12,.351),exposure=g(.312,.917)
      const radius=[1.1,.9,.646,.573,.412],height=[-1.13,.262,.786,.887,.428]
      rings(out,8,4,t=>{
        const k=Math.round(t*4),o=add(base,n,height[k]*scale)
        return angle=>{
          const d=scale*radius[k]*(.95+.17*Math.sin(angle*5))
          const v=add(add(o,along,d*Math.cos(angle)),tangent,d*Math.sin(angle))
          return [v,2,0,k===4?0:.72+Math.sin(angle*5)*.28,exposure]
        }
      })
    }
  }
  const mid=[2.482,2.774,3.119,3.311,3.681,3.917,4.274,4.596,4.931,5.064]
  for(let j=0;j<mid.length;j++)bump(section(mid[j]),g(-.027,.038),g(.062,.114),.14)
  for(const side of sides){
    for(let j=0;j<13;j++){
      const x=2.687+.189*j+g(-.039,.044)
      bump(section(x),side*(1.188+g(-.133,.109)),g(.066,.129),.38)
      if(lod===0&&j%2===0)bump(section(x+.039),side*g(.47,.74),g(.048,.082),.286)
      if(j>6)bump(section(x-.046),side*g(1.788,2.136),g(.092,.168),.176)
    }
    // Individual lips around the blowholes and the low splash guard.
    const crown=x=>outline(section(x),.092*side)
    const raised=[.04,.076,.118,.132,.108,.08,.036]
    const points=raised.map((r,j)=>add(add(crown(1.629+.096*j),Z,r*.615*side),Y,.036))
    line(out,points,.0413,7,.01,10)
    const peak=add(crown(1.92),Y,.058)
    spot(out,peak,unit([.179,1,.066*side]),unit([.989,-.242,.16*side]),.223,.071,.032,3,.216,13,7)
    const jaw=[]
    for(let i=0;i<=51;i++){
      const x=1.692+(5.117-1.692)*i/51
      const lower=outline(section(x),side*lip(x))
      jaw.push(add(lower,Z,side*.007))
    }
    line(out,jaw,.025,1,.062,lod===0?7:5)
    const lid=outline(section(1.658),1.631*side)
    const n=[.044,.061,side]
    spot(out,lid,unit(n),X,.236,.143,.071,7,.337,15,7)
    spot(out,add(lid,Z,side*.061),unit(n),X,.102,.067,.032,3,.141,16,8)
    spot(out,add(lid,Z,side*.092),unit(n),X,.044,.043,.008,1,.518,10,5)
    spot(out,add(lid,Z,side*.099),unit(n),X,.027,.031,.006,3,1.,10,5)
  }
  const brow=[]
  for(let j=-12;j<=12;j++){
    const t=j/12
    brow.push(add(outline(section(2.292-.467*t*t),.323*t),Y,.01))
  }
  line(out,brow,.091,7,.213,11,Z)
}

export function humpback(lod=0){
  const out={pos:[],normal:[],code:[],idx:[]}
  hide(out,lod)
  fins(out,lod)
  if(lod<2)rostrum(out,lod)
  const Index=out.pos.length/3<65535?Uint16Array:Uint32Array
  return {pos:new Float32Array(out.pos),normal:new Float32Array(out.normal),
    code:new Float32Array(out.code),idx:new Index(out.idx)}
}
