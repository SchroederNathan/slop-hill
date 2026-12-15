// Last Stop was refitted in red automotive vinyl. The carcasses keep their
// square collision footprints. The channel stitching belongs to the skin.
import {M,X,Y,Z,PI,TAU,mat,add,scale,finishes} from './build.js'
import {Frame} from './frame.js'
import {rim,cap,loft,trim,turn} from './form.js'

const material=(name,tint,layer)=>({...mat(name,tint,.541),layer})
const hides=[0xa52418,0x9b1b13,0x881712,0xb93422].map(t=>material('grime',t,finishes.VINYL))
const dark=mat('plate',0x383535,.525)
const wood=mat('boards',0x754637,1.02)
const seam=mat('grime',0x54140b,.614)
const piping=material('grime',0xdfc49a,finishes.VINYL)
const chrome=material('plate',0xe3e6dc,finishes.NICKEL)
const jade=material('grime',0xc5b995,finishes.GLAZE)
const gloss=material('plate',0x822617,finishes.TIN)
const o=[0,0,0]
const sides=[-1,1]

function plinth(f,x,z,s){
  const p=[x,0,z]
  const shell=[[.251,0],[.256,.009],[.254,.022],[.242,.029],[.217,.03],
    [.213,.04],[.2,.045],[.142,.051],[.084,.087],[.071,.115],[.069,.138],
    [.066,.143],[.052,.146],[.049,.161],[.048,s]]
  turn(f,p,Y,shell,(i,j)=>j===4||j===10||j===11?dark:chrome,22)
  f.detail(16,()=>{
    for(let i=0;i<6;i++){
      const t=i/3*PI+.39
      const x1=x+.226*Math.cos(t),z1=z+.226*Math.sin(t)
      f.tube([x1,.029,z1],[x1,.037,z1],.012,dark,6,.009,true)
    }
  })
}

export function lunchStool(w,x,z,floor,k){
  const f=new Frame(w,[x,floor,z])
  const vinyl=hides[k%4]
  f.obstacle([0,.48,0],[.364,.989,.364],M.plate)
  f.detail(30,()=>{
    plinth(f,0,0,.913)
    const shoulder=[[.05,.774],[.062,.814],[.124,.868],[.206,.887],
      [.221,.893],[.223,.899],[.222,.915],[.213,.926],[.207,.93]]
    turn(f,o,Y,shoulder,chrome,28)
    const profile=[[.192,.914],[.21,.922],[.216,.932],[.217,.957],[.215,.986],
      [.211,.993],[.207,.998],[.2,1.004],[.186,1.009],[.164,1.012],[.122,1.014],[.052,1.009]]
    const rings=turn(f,o,Y,profile,vinyl,32)
    cap(f,[0,1.008,0],rings.at(-1),vinyl,Y)
    trim(f,rings[5],.0045,piping,6,true,Y)
    trim(f,rings[2],.0028,seam,5,true,Y)
    turn(f,o,Y,[[.049,.241],[.06,.249],[.067,.278],[.066,.298],[.049,.306]],dark,16)
    const wheel=Array.from({length:32},(_,i)=>{
      const t=TAU*i/32
      if(i%8===0)f.tube([.06*Math.sin(t),.28,.06*Math.cos(t)],[.209*Math.sin(t),.297,.209*Math.cos(t)],.012,chrome,7)
      return [.209*Math.sin(t),.297,.209*Math.cos(t)]
    })
    trim(f,wheel,.016,chrome,9,true,Y)
  },true)
}

function cushion(g,vinyl){
  const rows=[[.037,.38],[.013,.386],[0,.403],[.003,.449],[.011,.47],[.026,.485],
    [.057,.498],[.143,.503],[.28,.5]].map(([t,y])=>
    rim(1.798-t,.524-t,Math.min(.086,(.524-t)*.25),4).map(([x,z])=>[x,y,.242-z]))
  loft(g,rows,vinyl,{closed:true,span:.734})
  cap(g,[0,.496,.242],rows.at(-1),vinyl,Y)
  g.detail(18,()=>{
    trim(g,rows[5],.0061,piping,6,true,Y)
    trim(g,rows[1],.0051,seam,5,true,Y)
  })
}
function backrest(g,vinyl){
  // Round the upper corners and rake the back. Pull the channels tight
  // along each join, fading them out at the rolled shoulder.
  const edge=(y,z,w=1.824)=>[y,z,w]
  const profile=[edge(.421,.002),edge(.449,.117),edge(.516,.148),edge(.587,.156),edge(.782,.132),
    edge(.971,.109),edge(1.067,.105),edge(1.102,.09),edge(1.116,.072)]
  const channels=9,n=channels*6
  const rows=profile.map(([y,z,w],j)=>Array.from({length:n+1},(_,i)=>{
    const x=i/n-.5
    const waist=.5+.5*Math.cos(i/6*TAU)
    const roll=(1-(Math.abs(x)*2)**28)*.039
    const gather=.033*waist**3
    const crown=Math.min(1,j/2,(profile.length-1-j)/2)
    return [x*w,y,z+crown*(roll-gather)]
  }))
  loft(g,rows,vinyl,{span:.646})
  const bands=[[1.092,.063,1.814],[1.121,.097,1.829],[1.163,.111,1.838],
    [1.218,.103,1.834],[1.252,.073,1.779],[1.267,.014,1.717],[1.266,-.099,1.682],
    [1.244,-.164,1.72],[1.197,-.174,1.784],[1.107,-.173,1.823]]
  loft(g,bands.map(([y,z,w])=>[[-w*.5,y,z],[w*.5,y,z]]),vinyl,{span:.648})
  for(const s of sides){
    const top=bands.map(([y,z,w])=>[s*w*.5,y,z])
    const side=rows.map(row=>row[s>0?n:0])
    const ends=[...side,...top,[s*.911,.457,-.171]]
    cap(g,[s*.913,.802,-.056],s>0?ends.slice().reverse():ends,vinyl,scale(X,s))
    trim(g,[...side,...top,[s*.911,.436,-.171]],.0102,chrome,8)
  }
  const start=[-.904,1.114,.098]
  g.tube(start,[.904,1.114,.098],.0078,piping,8)
  g.detail(15,()=>{
    for(let j=1;j<channels;j++){
      const crease=rows.slice(1,-1).map(row=>add(row[j*6],Z,.002))
      trim(g,crease,.0039,seam,5)
    }
    for(const s of sides){
      for(const y of [.573,.909,1.143]){
        g.tube([s*.908,y,.051],[s*.922,y,.051],.009,chrome,8,.008,true)
      }
    }
  })
}

export function banquette(f,k){
  for(const s of sides){
    f.obstacle([s*1.193,.65,0],[.174,1.184,1.853],mat('grime',0x681d15))
    f.obstacle([s*1.09,.794,0],[.173,.765,1.807],mat('grime',0xbe2d1c))
    f.obstacle([s*.891,.208,0],[.556,.414,1.838],mat('grime',0x292a26))
    const g=new Frame(f,[s*1.105,0,0],-s*PI/2)
    const skin=hides[(k+(s>0?1:0))%4]
    g.box([0,.564,-.094],[1.822,1.125,.153],wood)
    g.box([0,.171,.217],[1.853,.321,.455],wood)
    g.box([0,.334,.252],[1.856,.063,.471],chrome)
    g.detail(33,()=>{
      backrest(g,skin)
      cushion(g,skin)
    },true)
  }
}

export function lunchTable(f){
  f.obstacle([0,.748,0],[.927,.073,1.681],mat('grime',0xc7c9bd))
  const outline=(h,t)=>rim(.927-t,1.681-t,.084-t*.33,5).map(([x,y])=>[x,h,-y])
  const profile=[[.709,.061],[.711,.013],[.719,.002],[.726,0],[.732,.004],
    [.736,.007],[.754,.007],[.758,.003],[.77,0],[.776,.007],[.781,.012],[.785,.018],[.792,.024],[.798,.049]]
  const rows=profile.map(([y,w])=>outline(y,w))
  loft(f,rows,(i,j)=>j>10?jade:j===5?gloss:chrome,{closed:true,span:.714})
  cap(f,[0,.798,0],rows.at(-1),jade,Y)
  cap(f,[0,.709,0],rows[0].reverse(),wood,scale(Y,-1))
  for(const t of [-.43,.43])plinth(f,0,t,.711)
}

