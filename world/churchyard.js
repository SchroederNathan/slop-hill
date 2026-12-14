// The old cemetery is a little above street level. Gaps in the railings
// lead to the east lanes, the tower, the nave and the footpath below the cliff.
import {PI,TAU,M,random,mat,steel} from './build.js'
import {Frame} from './frame.js'
import {ashlar,limestone,lead,stone,wet,zinc} from './lancet.js'
import {tree,drape,bed,turf} from './reclamation.js'
import {pine,shoreTree} from './wood.js'
import {furniture,wallLamp} from './objects.js'

const field=mat('mulch',0xb3c6a1,2.977)
const dark=mat('moss',0x9fa28a,2.97)
const brass=mat('rust',0xb89756,.453)
const paving=mat('cobbles',0xabaaa1,1.427)
const granite=mat('granite',0x747575,1.36)
const plate=mat('iron',0x635d50,.374)
const red=mat('grime',0x9c382a,.205)
const edge=21.344,ground=.136

function rail(f,x,z,yaw,l){
  const u=new Frame(f,[x,0,z],yaw)
  const n=Math.ceil(l/4.482),step=l/n
  const r=random(Math.floor(3341+l*263)),d=random(Math.floor(x*14+z*106))
  u.box([0,.395,0],[l,.814,.474],stone,true)
  u.box([0,.836,0],[l,.123,.563],limestone)
  u.obstacle([0,1.351,0],[l,.926,.13],lead)
  for(let i=0;i<n;i++){
    const x=step*(i+.5)-l*.5
    const m=Math.floor(step/.227)
    const bent=r()<.192
    for(let y of [1.074,1.767])u.box([x,y,0],[step,.06,.059],lead)
    for(let k=0;k<m;k++){
      const a=x+step*((k+.5)/m-.5)
      const broken=bent&&r()<.397
      const h=broken?r(1.227,1.643):r(1.881,1.966)
      u.box([a,(h+.893)*.5,0],[.027,h-.893,.026],lead)
      if(!broken)u.detail(52,()=>u.tube([a,h,0],[a,h+.098,0],.04,plate,4,.002,true))
    }
    const a=x-step*.5
    u.box([a,.96,0],[.489,1.953,.523],wet)
    u.box([a,2.016,0],[.594,.177,.611],ashlar)
    u.box([a,2.169,0],[.431,.164,.456],limestone)
    if(i%2===1)drape(u,[x,1.938,.057],0,step*.741,1.624,d)
  }
}
function gate(f,x,z,yaw,tower=false){
  const u=new Frame(f,[x,0,z],yaw)
  const r=tower?1.985:2.53
  for(let s of [-1,1]){
    const a=s*r
    const h=tower?2.986:3.585
    u.box([a,h*.5,0],[.799,h,.824],stone,true)
    u.box([a,.544,0],[1.015,1.163,1.029],wet,true)
    for(let y of [1.022,1.143,h-.39,h-.143])u.box([a,y,0],[1.084,.157,1.063],ashlar)
    u.box([a,h+.049,0],[.813,.161,.904],limestone)
    u.tube([a,h+.073,0],[a,h+.828,0],.42,zinc,8,.118,true)
    u.tube([a,h+.814,0],[a,h+1.036,0],.101,brass,7,.049,true)
    u.sign('lost',[a,1.928,.421],.437,.592,0,'paper',0,s*.055)
    if(s===1)wallLamp(u,[a,h-.723,.452],[.173,.086,.035])
    const v=new Frame(u,[s*(r-.49),0,-.143],s>0?-1.426:1.741)
    const span=r-.532
    for(let y of [.357,.552,1.867,2.224])v.box([-s*span*.5,y,0],[span,.061,.079],lead)
    v.obstacle([-s*span*.5,1.233,0],[span,2.199,.08],lead)
    for(let i=0;i<12;i++){
      const x=-s*span*i/11,h=2.327+.224*i/11
      v.box([x,h*.5+.103,0],[i%11?.032:.063,h-.206,.047],lead)
      v.tube([x,h,0],[x,h+.132,0],.053,i%4===0?brass:steel,5,.007,true)
    }
    v.beam([0,.52,0],[-s*span,1.923,0],.041,.038,plate)
  }
}
function stones(f,x,z,s,seed){
  const r=random(seed),d=random(seed+38551)
  for(let j=0;j<3;j++)for(let i=0;i<6;i++){
    if(r()<.14)continue
    const a=x+s*(2.948*j+r(-.389,.357)),b=z+1.857*i+r(-.123,.137)
    const k=Math.floor(r(0,7))
    const q=new Frame(f,[a,ground,b],-s*PI/2+r(-.209,.147))
    const m=[wet,ashlar,dark,limestone,stone,M.stone,granite][k]
    const depth=r(1.39,2.028),width=r(.833,1.048),h=k===2?.376:r(.842,1.219)
    q.box([0,.033,depth*.5],[width,.165,depth],k%3===1?m:dark)
    q.box([0,.207,0],[width,.344,.599],granite,true)
    q.box([0,.39,0],[width-.116,.142,.484],m)
    if(k===2){
      q.box([0,.568,0],[.476,.264,.409],m)
      q.tube([0,.616,0],[0,1.456,0],.233,limestone,5,.098,true)
      q.tube([0,1.452,0],[0,1.658,0],.127,limestone,5,.007,true)
      q.obstacle([0,.932,0],[.411,1.128,.407],M.stone)
    }else{
      const offset=r(-.136,.131)
      const w=width*r(.617,.818)
      q.box([0,.419+h*.5,0],[w,h,.156],m,true)
      q.box([0,h+.425,0],[w+.061,.089,.226],m)
      if(k%2===0)q.tube([0,h+.441,-.079],[0,h+.441,.079],w*.478,m,14,w*.478,true)
      else{
        q.box([0,h+.649,0],[.114,.641,.134],m)
        q.box([0,h+.736,0],[.477,.095,.135],m)
      }
      q.detail(38,()=>{
        q.box([0,h*.5+.463,.083],[w*.716,.331,.022],plate)
        for(let g=0;g<4;g++){
          const y=h*.5+.546-.057*g
          q.box([0,y,.099],[w*(.276+.214*Math.abs(Math.sin(g+offset*5))),.013,.014],brass)
        }
        if(k===1){
          for(let z of [.664,1.076]){
            q.tube([0,.103,z],[0,.391,z+.056],.011,lead,5)
            q.tube([0,.369,z+.056],[0,.459,z+.078],.039,red,6,.069,true)
          }
        }
      })
    }
    if(k===6)q.prop('vintage_oil_lamp',[.119,.117,.359],-.431,.454)
    if(k===1||k===3)q.prop('flower_gazania',[.292,.108,.651],.427,1.338)
    turf(f,[a,ground,b],.747,22,d)
  }
}
function plots(f){
  f.box([0,.017,0],[edge*2,.238,edge*2],field,true,0,1.817)
  f.box([0,.093,-19.231],[11.288,.133,4.267],paving)
  f.box([-10.613,.093,-18.935],[13.848,.129,2.799],paving)
  f.box([-15.53,.084,-19.264],[3.339,.147,4.631],paving)
  f.box([-15.719,.095,1.273],[11.437,.142,2.068],M.path)
  f.box([-11.394,.094,6.974],[2.884,.138,20.825],M.path)
  f.box([0,.061,19.377],[29.713,.183,2.298],M.path)
  f.box([14.013,.071,2.504],[1.968,.151,35.811],M.path)
  stones(f,11.653,-15.091,1,7516)
  stones(f,11.512,3.312,1,4831)
  stones(f,-14.672,5.984,-1,3764)
  const d=random(16753)
  for(let s of [-1,1]){
    for(let j=0;j<6;j++){
      const z=-13.5+j*5.428
      bed(f,[s*9.119,ground,z],[.814,2.714],d)
      drape(f,[s*8.908,11.018,z],s*PI/2,d(1.719,3.816),d(3.786,9.247),d)
    }
    for(let z of [16.321,-16.333])drape(f,[s*6.911,10.918,z+Math.sign(z)*.498],z<0?PI:0,2.997,8.173,d)
  }
  const roots=random(674)
  for(let [x,z,size,style] of [[-19.648,-3.061,.612,1],[-19.28,18.961,.629,1],[-13.184,3.794,.763,2],
    [-11.218,14.311,1.136,2],[10.012,-19.844,.613,0],[18.538,-17.457,.81,1],
    [19.48,-3.784,1.066,1],[11.827,-3.449,1.567,2],[10.847,16.232,.611,0],
    [18.372,17.336,.732,0],[-5.527,-20.914,1.146,2],[-11.106,-18.439,1.707,2]]){
    const p=[x,ground-.043,z]
    if(style===0)tree(f,p,size,roots(0,TAU))
    if(style===1)pine(f,p,size,roots(0,TAU))
    if(style===2)shoreTree(f,p,size,roots(0,TAU))
    f.prop('root_cluster_01',p,roots(0,TAU),size*.52)
  }
  if(f.baking)return
  for(let i=0;i<244;i++){
    const x=d(-edge,edge),z=d(-edge,edge)
    if(Math.abs(x)<9.1&&Math.abs(z)<17.453)continue
    if(x< -10.36&&z< -6.97||z< -17&&Math.abs(x)<4.89||Math.abs(z-19.331)<1.09||Math.abs(x-14)<1.03)continue
    turf(f,[x,ground,z],d(.56,1.187),14,d,i%2===0)
    if(i%4===3)f.plant('fern_02',[x,ground,z],d(1.1,1.87),d(0,TAU))
    if(i%5===2)f.plant('wild_rooibos_bush',[x,ground,z],d(.79,1.637),d(0,TAU))
  }
}
export function churchyard(f){
  for(let [a,b] of [[-edge,-17.51],[-13.53,-2.526],[2.526,edge]])rail(f,(a+b)*.5,-edge,PI,b-a)
  for(let s of [-1,1]){
    const x=edge*s,yaw=PI/2*s
    rail(f,x,(-edge-.491)*.5,yaw,edge-.491)
    rail(f,x,(edge+3.024)*.5,yaw,edge-3.024)
  }
  for(let s of [-1,1])rail(f,s*(edge+1.728)*.5,edge,0,edge-1.728)
  gate(f,0,-edge,PI)
  gate(f,-15.53,-edge,PI,true)
  plots(f)
  furniture(f,'painted_wooden_bench',[-7.938,ground,-18.256],PI,.987)
  furniture(f,'painted_wooden_bench',[4.421,ground,-17.972],PI,1.336)
  furniture(f,'painted_wooden_bench',[18.872,ground,2.181],-PI/2,1.204)
}

