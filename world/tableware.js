import {mat,Y,Z,TAU,add,random,finishes} from './build.js'
import {Frame} from './frame.js'
import {loft,turn,cap,trim} from './form.js'
import {insert} from './label.js'

const o=[0,0,0]
const ivory=mat('grime',0xece2c7,.24)
const glaze=(m=ivory)=>({...m,layer:finishes.GLAZE,span:.214})
const green=glaze(mat('grime',0x204e44))
const faded=glaze(mat('grime',0x987147))
const cobalt=glaze(mat('grime',0x2a4462))
const cream=glaze()
const coffee={...mat('grime',0x583219,.239),layer:finishes.DREGS}
const lees={...coffee,t:[103,60,28]}
const glass=[0x8b2512,0x315148,0x4a7231,0x5d7c76,0x874420,0x334c42].map(c=>({
  ...mat('grime',c,.321),layer:finishes.FLINT
}))
const lids=[0xb93c2e,0xd8d0ba,0xd59031,0x489182,0xb4322a].map(c=>({
  ...mat('plate',c,.295),layer:finishes.TIN
}))
const onShelf=([x,y,z])=>random(Math.round(492.17*x-1781.3*z+753*y))

// A separate paper band wraps about two thirds of the circumference.
// Let the dried glue lift in a few narrow waves along the lower edge.
function label(f,key,r,y,s,rand){
  const a=rand(-.53,.53)
  const wave=rand(0,TAU)
  const {m,uv}=insert('wrap'+key,4)
  const n=20
  const rows=[0,1].map(j=>Array.from({length:n+1},(_,i)=>{
    const t=i/n,h=a+(t-.5)*4.586
    const glue=.00039+.0022*Math.max(0,Math.sin(46*t+wave))**4*(1-j)
    const radius=(r+glue)*s
    return [radius*Math.sin(h),s*(y+j*.068+.0011*Math.sin(t*5.1+wave)),radius*Math.cos(h)]
  }))
  loft(f,rows,m,{uv:(_,i,j)=>uv(i/n,1-j)})
}
function crown(f,y,s,k){
  const rows=[[.018,0],[.018,.003],[.017,.009],[.015,.011],[.012,.0115]].map(([r,h],j)=>
    Array.from({length:36},(_,i)=>{
      const a=i/36*TAU
      const x=(r+(i%2===0&&j<3?.0019*(1-j*.34):0))*s
      return [x*Math.sin(a),(y+h)*s,x*Math.cos(a)]
    }))
  loft(f,rows,lids[k%5],{closed:true,span:.096})
  cap(f,[0,(y+.0113)*s,0],rows.at(-1),lids[k%5],Y)
}

export function bottle(w,p,k=1,s=1,name=k%6){
  const rand=onShelf(p)
  const tinted=glass[k%6],stout=k%3===0
  const neck=stout?.22:.261
  const a=stout?.161:.141
  if(w.baking){
    w.detail(18,()=>{
      w.tube(p,add(p,Y,s*a),s*.039,tinted,8,s*.039,true)
      w.tube(add(p,Y,s*a),add(p,Y,s*neck),s*.028,tinted,7,s*.014,true)
    },true)
    return
  }
  w.detail(18,()=>{
    const f=new Frame(w,p,rand(-.94,.94))
    const body=[[.026,0],[.034,.0005],[.038,.004],[.0396,.011],
      [.0396,.018],[.039,.022],[.039,a-.007],[.0396,a],[.0389,a+.006],
      [.035,a+.013],[.021,a+.025],[.016,a+.032],[.0145,neck-.017],
      [.0159,neck-.015],[.0162,neck-.011],[.0144,neck-.01],[.0144,neck]]
    turn(f,o,Y,body.map(pair=>pair.map(v=>v*s)),tinted,18)
    label(f,name,.039,.044,s,rand)
    crown(f,neck-.004,s,k)
  })
}

export function mug(w,p,m=ivory){
  if(w.baking){
    w.detail(16,()=>w.tube(p,add(p,Y,.097),.041,m,9,.048,true),true)
    return
  }
  w.detail(16,()=>{
    const rand=onShelf(p),f=new Frame(w,p,rand(-.78,.77))
    const body=glaze(m),stripe=m.t[0]<165?cream:rand()<.47?green:cobalt
    const foot=[[.027,.001],[.033,0],[.036,.001],[.036,.005],[.039,.007],[.041,.012],
      [.043,.024],[.046,.072],[.0465,.078],[.0466,.08],[.0468,.083],[.047,.088],
      [.0473,.095],[.0478,.098],[.0469,.1],[.044,.1008],[.0429,.099],[.0428,.096],
      [.042,.082],[.0418,.075],[.0414,.069],[.040,.042],[.038,.026],[.036,.017],[.031,.013]]
    const chipped=rand()<.54?Math.floor(rand(9,25)):-1
    const rows=foot.map(([r,y],j)=>Array.from({length:28},(_,i)=>{
      const a=i*TAU/28
      const chip=j>=12&&j<=17&&i===chipped?.005:0
      return [r*Math.cos(a),y-chip,-r*Math.sin(a)]
    }))
    loft(f,rows,(i,j)=>{
      if(j===8||j===10)return stripe
      if(j>=13&&j<=16&&i===chipped)return faded
      if(j===19)return lees
      return j>14?cream:body
    },{closed:true,span:.186})
    cap(f,[0,.012,0],rows.at(-1),lees,Y)
    // The clay strap widens into the two points where the potter attached it.
    const handle=[[.044,.083,0],[.052,.083,0],[.063,.085,0],[.075,.084,0],[.082,.078,0],
      [.084,.068,0],[.082,.056,0],[.077,.046,0],[.066,.035,0],[.055,.028,0],[.042,.026,0]]
    trim(f,handle,i=>.0069+.0049*Math.exp(-1.32*Math.min(i,10-i)),body,9,false,Z)
    const y=rand(.019,.048),a=.036+(y-.017)*.168
    const surface=turn(f,o,Y,[[a,y+.0015],[a-.003,y],[.027,y-.0002]],coffee,24)
    cap(f,[0,y-.0003,0],surface.at(-1),coffee,Y)
  })
}

export function saucer(w,p,scale=1,dirty=false){
  const f=new Frame(w,p)
  const rim=[[.054,.001],[.067,0],[.07,.001],[.073,.006],[.089,.009],[.118,.021],
    [.143,.0285],[.146,.03],[.147,.032],[.146,.034],[.14,.0345],[.134,.033],
    [.131,.032],[.128,.031],[.119,.028],[.105,.022],[.086,.015],[.071,.012],[.056,.011]]
  const rings=turn(f,o,Y,rim.map(pair=>pair.map(v=>v*scale)),(i,j)=>j===10||j===12?green:cream,28)
  const ceramic=dirty?{...cream,layer:finishes.DREGS}:cream
  cap(f,[0,.011*scale,0],rings.at(-1),ceramic,Y,.056*scale)
}
