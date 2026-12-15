// The flood carried the postal floatplane off its mooring on East Reach.
// Positive Z points at the hub. One float still supports the boarding steps.
import {mat,PI,TAU,X,Y,Z,finishes,rot,add,plus,mix,scale,unit,sub} from './build.js'
import {Frame} from './frame.js'
import {loft,turn,trim,rim,cap} from './form.js'
import {rubber,dirty,frame,red} from './objects.js'

export const spot=[95.412,0,36.806],course=-1.191
export const airPoint=p=>plus(spot,rot(p,course))
export const floor=1.668,door=-.783
export const paint=col=>({...mat('grime',col,1.624),layer:finishes.AIRFRAME})
export const ochre=paint(0xffaf26),cream=paint(0xece2c7),oxide=paint(0xa92919),blue=paint(0x123d40)
export const alu={...mat('grime',0xacaeab,.85),layer:finishes.NICKEL}
const seam=mat('plate',0x433b2b,.729)
const inner=mat('grime',0x757d6d,1.93)
const tint=mat('grime',0x708489,2.34,'glass')
const sides=[-1,1]
export const sections=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i))

// A little asymmetric at the step, changing from a knife edge at the bow
// to a hard chine amidships and a narrow upturned stern.
function float(f,side){
  const x=side*1.473
  const corners=[
    [-3.553,.124,.346,.646],[-3.312,.245,.329,.67],[-2.640,.294,.241,.673],
    [-1.567,.336,.148,.71],[-.461,.369,.101,.721],[-.425,.37,.022,.721],
    [.55,.39,-.061,.716],[1.427,.39,-.074,.707],[2.574,.377,.055,.716],
    [3.078,.336,.173,.726],[3.443,.281,.304,.759],[3.689,.219,.446,.798],
    [3.853,.134,.589,.832],[3.947,.051,.723,.867],
  ]
  const rows=corners.map(([z,w,a,b])=>{
    const h=b-a
    const point=(s,y)=>[x+w*s,a+h*y,z]
    return [point(-.75,.95),point(-.945,.888),point(-1,.79),point(-1,.503),point(-.997,.411),
      point(-.946,.31),point(-.812,.229),point(0,0),point(.812,.229),point(.946,.31),
      point(.997,.411),point(1,.503),point(1,.79),point(.945,.888),point(.75,.95),point(0,1.)]
  })
  loft(f,rows,[cream,cream,ochre,oxide,blue,blue,blue,blue,blue,blue,oxide,ochre,cream,cream,alu,alu],
    {closed:true,span:1.104,fold:[0,3,6,7,8,12,14]})
  for(const row of [rows[0],rows.at(-1)])cap(f,mix(row[0],row[10],.5),row,blue,Z)
  for(const j of [0,6,8,14])trim(f,rows.map(row=>row[j]),.016,j===0||j===14?alu:seam,5)
  for(const [z,length,h] of [[-2.519,1.827,.667],[.67,4.54,.684],[3.145,1.11,.724]]){
    f.obstacle([x,h*.5,z],[.672,h,length],alu)
  }
  for(const z of [-2.926,-1.882,-.161,.946,2.726]){
    const h=z<-1?.677:.719
    f.tube([x,h-.07,z],[x,h+.006,z],.156,alu,16,.156,true)
    f.tube([x,h+.007,z],[x,h+.014,z],.119,frame,16,.119,true)
    f.box([x,h+.023,z],[.113,.023,.023],seam)
    for(let i=0;i<8;i++){
      const a=i*PI/4
      f.box([x+.138*Math.sin(a),h+.012,z+.138*Math.cos(a)],[.014,.009,.014],seam)
    }
  }
  for(const z of [-1.719,1.697]){
    const y=z<0?.682:.708
    const a=[x,y,z],b=[side*.879,1.746,z*.867]
    f.beam(a,b,.116,.183,alu,Z)
    f.beam(a,[0,1.455,z*.981],.088,.105,alu,Z)
    f.box([x,y+.017,z],[.365,.058,.249],seam)
    f.tube(a,[0,y,z],.064,alu,8)
    f.tube(a,[x,.669,-z],.025,blue,5)
    f.tube([x+side*.257,y,z],[x+side*.257,y+.116,z],.038,seam,8)
    f.box([x+side*.257,y+.124,z],[.061,.047,.214],alu)
    // A short box surrounds the struts but leaves the boarding flight free.
    f.obstacle([x*.847,1.089,z*.928],[.484,.947,.165],alu)
  }
  const rudderZ=-3.668
  f.box([x,.471,-3.516],[.144,.174,.303],rubber)
  f.tube([x,.147,rudderZ],[x,.977,rudderZ],.033,seam,7)
  f.box([x,.291,rudderZ-.146],[.041,.386,.303],blue,false,.228)
  f.cable([x,.947,rudderZ],[x+.128,.794,-2.39],.087,.013,alu)
  f.detail(36,()=>{
    for(const row of rows.slice(1,-1)){
      for(const i of [0,1,4,5,9,10,13,14]){
        f.box(row[i],[.021,.022,.016],seam)
      }
    }
    for(let j of [1,13])for(let i=1;i<rows.length;i++){
      const a=rows[i-1][j],b=rows[i][j],n=Math.ceil((b[2]-a[2])/.124)
      for(let k=0;k<n;k++)f.box(mix(a,b,k/n),[.016,.016,.016],alu)
    }
  })
}

const shape=[
  [-1.112,1.693],[-1.046,1.533],[-.746,1.321],[-.413,1.22],
  [0,1.181],[.413,1.22],[.746,1.321],[1.046,1.533],[1.112,1.693],
  [1.119,1.91],[1.127,2.016],[1.128,2.243],[1.125,2.309],[1.102,2.504],
  [1.043,3.362],[.982,3.603],[.864,3.794],[.642,3.917],[.338,3.971],[0,3.984],
  [-.338,3.971],[-.642,3.917],[-.864,3.794],[-.982,3.603],[-1.043,3.362],
  [-1.102,2.504],[-1.125,2.309],[-1.128,2.243],[-1.127,2.016],[-1.119,1.91],
]
const section=z=>shape.map(([x,y])=>[x,y,z])
const band=i=>i<8?blue:i===9||i===11||i===26||i===28?cream:i===10||i===27?oxide:ochre

function tail(f){
  const rows=[[-7.958,.087,.176,3.186],[-7.737,.149,.203,3.197],[-7.057,.197,.241,3.201],
    [-6.216,.322,.36,3.146],[-4.328,.641,.648,2.904],[-2.856,.93,.915,2.659],
    [-2.239,1,1,2.584]].map(([z,w,h,y])=>shape.map(([x,v])=>[x*w,y+(v-2.584)*h,z]))
  loft(f,rows,i=>band(i),{closed:true,span:1.487})
  for(const row of rows.slice(1,-1))trim(f,row,.008,seam,4,true,Z)
  cap(f,[0,3.214,-7.958],rows[0],ochre,Z)
  f.obstacle([0,2.86,-3.346],[1.74,1.79,2.214],ochre)
  f.obstacle([0,3.142,-5.486],[.943,1.28,2.123],ochre)
  f.obstacle([0,3.19,-7.247],[.433,.641,1.431],ochre)
  const plane=(at,stations,m)=>{
    const foil=stations.map(([s,chord,width,sweep])=>sections(23,t=>{
      const theta=TAU*t*23/24
      return at(s,sweep+chord*Math.cos(theta),width*Math.sin(theta)*(1+.62*Math.cos(theta)))
    }))
    loft(f,foil,m,{closed:true,span:1.32})
    const [s,,,z]=stations.at(-1)
    const normal=unit(sub(at(s,z,0),at(0,z,0)))
    cap(f,at(s,z,0),foil.at(-1),m,normal)
    for(const strip of foil.slice(1,-1))trim(f,strip,.0083,seam,4,true)
    return foil
  }
  for(const a of sides){
    const wing=plane((s,z,v)=>[a*s,3.201+.043*s+v,z],[[0,1.16,.114,-6.886],[.673,1.049,.092,-6.934],
      [1.71,.905,.071,-6.971],[2.046,.851,.064,-7.017],[2.53,.732,.058,-7.047],
      [2.789,.578,.049,-7.056],[2.952,.335,.044,-7.061],[2.992,.14,.03,-7.086]],ochre)
    for(let j of [7,17])trim(f,wing.map(row=>row[j]),.016,seam,6)
    f.tube([a*.29,2.798,-6.46],[a*1.824,3.23,-6.293],.032,alu,6)
    f.tube([a*.09,5.355,-6.971],[a*1.889,3.35,-6.59],.017,alu,5)
    f.obstacle([a*1.523,3.264,-6.934],[2.8,.104,1.762],ochre)
  }
  const rudder=plane((s,z,v)=>[v,3.238+s,z],[[0,1.84,.196,-6.297],[.436,1.327,.154,-6.803],
    [.831,1.127,.135,-6.994],[1.12,1.061,.114,-7.062],[1.886,.871,.079,-7.238],
    [2.166,.762,.064,-7.328],[2.353,.582,.051,-7.393],[2.414,.403,.037,-7.41]],oxide)
  for(let j of [7,17])trim(f,rudder.map(row=>row[j]),.016,seam,6)
  f.tube([0,5.604,-7.531],[0,5.759,-7.531],.091,red,12,.074,true)
  f.cable([0,5.573,-7.048],[0,4.716,.326],.087,.012,seam,16)
}

function boarding(f){
  const steps=10,depth=.328,span=1.25
  for(let i=0;i<steps;i++){
    const x=-1.036-(steps-i-.5)*depth
    const h=floor*(i+1)/steps
    f.box([x,h-.05,door],[depth+.004,.1,span],Mfloor,true)
    f.box([x-depth*.5+.009,h-.043,door],[.033,.074,span+.033],i<2||i===9?ochre:alu)
    for(const s of sides)f.box([x,h-.103,door+s*span*.5],[.113,.18,.04],alu)
  }
  for(const a of sides){
    const z=door+a*.635
    f.beam([-4.317,.022,z],[-1.071,1.629,z],.075,.127,alu,Z)
    f.tube([-4.159,1.024,z],[-1.164,2.568,z],.037,ochre,8)
    for(const x of [-4.148,-3.218,-2.149,-1.17]){
      const y=(x+4.317)*.51
      f.tube([x,y-.034,z],[x,y+.936,z],.023,seam,7)
    }
    f.obstacle([-2.673,1.201,z],[3.652,.949,.048],alu,0,0,.472)
  }
  f.obstacle([-2.716,.356,door],[3.048,.18,1.067],alu,0,0,.472)
  // Door folded back against the rear skin.
  const doorPanel=new Frame(f,[-1.21,2.643,-2.249],-PI/2-.117)
  doorPanel.box([0,0,0],[1.332,1.838,.081],blue,true)
  doorPanel.box([0,0,.037],[1.258,1.735,.023],inner)
  const border=rim(1.237,1.681,.086,5).map(([x,y])=>[x,y,.058])
  trim(doorPanel,border,.017,alu,6,true,Z)
  doorPanel.box([-.448,-.143,.113],[.287,.047,.104],seam)
  for(let i=0;i<5;i++)doorPanel.box([0,-.472-.06*i,.074],[.739,.018,.032],alu)
}
const Mfloor=mat('plate',0x5c6260,.784)

function panes(f,s,start,end){
  const width=end-start
  const n=Math.max(1,Math.round(width/.973))
  const windowAt=(z,t)=>[s*(1.102-.059*t),2.504+.858*t,z]
  for(let k=0;k<n;k++){
    const a=start+k*width/n,b=start+(k+1)*width/n
    const dz=b-a
    const c=(a+b)*.5
    // Inscribe the rounded rubbers into a rectangular skin opening by
    // connecting each rim vertex to the corresponding boundary ray.
    const around=rim(dz-.149,.704,.143,6)
    // Include all four corners of the outer opening even for an oblong
    // pane, where none of the evenly sampled arc points aim at a corner.
    for(let a of sides)for(let b of sides){
      const radius=.143,cx=(dz-.149)*.5-radius,cy=.352-radius
      const dx=dz*.5,dy=.429
      const r=dx*cx+dy*cy,s=dx*dx+dy*dy
      const u=(r+Math.sqrt(Math.max(0,r*r-s*(cx*cx+cy*cy-radius*radius))))/s
      if(dx*u>cx&&dy*u>cy)around.push([a*dx*u,b*dy*u])
    }
    around.sort(([x,y],[u,v])=>Math.atan2(y,x)-Math.atan2(v,u))
    const hole=[],outside=[]
    for(const [x,y] of around){
      const scale=1/Math.max(Math.abs(x*2/dz),Math.abs(y/.429))
      hole.push(windowAt(c+x,.5+y/.858))
      outside.push(windowAt(c+x*scale,.5+y*scale/.858))
    }
    loft(f,[hole,outside],ochre,{closed:true})
    trim(f,hole,.032,rubber,7,true,X)
    trim(f,hole.map(p=>add(p,X,-s*.029)),.017,alu,6,true,X)
    const center=windowAt(c,.5)
    cap(f,center,hole,tint,scale(X,s))
    f.box([s*1.082,2.932,a],[.106,.889,.053],inner)
    f.detail(24,()=>{
      for(let j=0;j<hole.length;j+=2){
        const q=mix(hole[j],outside[j],.68)
        f.box(q,[.021,.018,.018],alu)
      }
    })
  }
}

function cabin(f){
  const a=door-.732,b=door+.732
  const z=[-2.239,a,b,.883,1.919]
  const rows=z.map(section)
  loft(f,rows,(i,j)=>{
    if(i===13||i===24||j===1&&i>=23)return null
    return band(i)
  },{closed:true,span:1.27,fold:[8,23,29]})
  f.box([-1.102,floor-.009,door],[.114,.034,1.491],alu)
  panes(f,1,z[0],z.at(-1))
  panes(f,-1,z[0],a)
  panes(f,-1,b,z.at(-1))
  const h=3.886-floor
  f.box([0,floor-.068,-.115],[2.241,.136,4.421],Mfloor,true)
  f.box([0,3.883,-.125],[1.717,.094,4.18],inner,true)
  f.obstacle([0,1.431,-.064],[1.722,.429,4.235],blue)
  f.box([0,2.731,-2.161],[2.092,2.171,.123],inner,true)
  f.obstacle([1.097,floor+h*.5,-.154],[.107,h,4.116],ochre)
  for(const [u,v] of [[z[0],a],[b,z.at(-1)]]){
    f.obstacle([-1.097,floor+h*.5,(u+v)*.5],[.107,h,v-u],ochre)
  }
  for(const s of sides)for(const [u,v] of s===1?[[z[0],z.at(-1)]]:[[z[0],a],[b,z.at(-1)]]){
    const length=v-u,c=(u+v)*.5
    f.box([s*1.049,2.078,c],[.091,.796,length],inner)
    f.box([s*1.056,2.472,c],[.136,.064,length],alu)
    f.box([s*.992,3.48,c],[.074,.281,length],inner)
    f.tube([s*.902,3.657,u],[s*.902,3.657,v],.032,alu,7)
    for(let t=u+.114;t<v;t+=.567)f.box([s*.993,2.069,t],[.043,.753,.041],alu)
  }
  for(const q of [a,b]){
    const edge=[[-1.104,1.693,q],[-1.112,2.43,q],[-1.046,3.34,q],[-.982,3.603,q]]
    trim(f,edge,.044,rubber,8)
    trim(f,edge.map(p=>add(p,X,.054)),.036,alu,6)
  }
  for(let t of z){
    trim(f,section(t).slice(14,25).map(([x,y,z])=>[.968*x,y-.051,z]),.029,alu,7)
  }
  for(let x of [-.898,-.672,-.391,-.094,.201,.489,.782])f.box([x,floor+.003,-.043],[.013,.007,4.233],seam)
  for(let q of [-1.799,.357,1.748]){
    f.box([0,3.811,q],[.468,.07,.129],alu)
    f.box([0,3.762,q],[.343,.031,.082],dirty)
  }
  // Two dim, warm bulbs in the airframe.
  for(let q of [-1.799,1.748])f.light([0,3.688,q],[.26,.143,.038],3.278)
  boarding(f)
}

export function airframe(w){
  const f=new Frame(w,spot,course)
  for(const s of sides)float(f,s)
  tail(f)
  cabin(f)
  w.rooms.push({name:'airmail',p:f.at([0,2.712,.328]),half:[1.132,1.349,2.638],yaw:course,shelter:1.161})
  return f
}
