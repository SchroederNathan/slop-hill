// A steep-roofed row on Heron Street, the orchard keeper's cottage and the
// last occupied dwelling by the shipyard. A raised porch keeps
// the timber doors above the old flood line.
import {mat,M,X,Y,Z,PI,add,random,steel,finishes} from './build.js'
import {Frame,steps} from './frame.js'
import {cap,turn} from './form.js'
import {stoop,houses,slot,brass} from './postal.js'
import {dark,green,rubber} from './objects.js'
import {pane} from './architecture.js'
import {drape,turf,bed} from './reclamation.js'

const enamel=hex=>mat('grime',hex,1.638)
const trimBoard=enamel(0xe2d8bc),base=enamel(0x494338)
const boards=[enamel(0x77999a),enamel(0xbda462),enamel(0x924932)]
const doors=[enamel(0x8e311a),enamel(0x1c5542),enamel(0x284f53)]
const shutter=[enamel(0x203637),enamel(0x503227),enamel(0xd0c097)]
const gutter=mat('plate',0x747575,1.046)
const sides=[-1,1]
const height=[6.914,4.212,6.59]
const roof=[3.232,3.962,3.079]
const width=8.286

function doubleHung(f,x,y,w,h,k,live=false,shutters=false){
  const t=new Frame(f,[x,y,0])
  const casement=trimBoard
  t.box([0,0,.114],[w+.218,h+.233,.218],base)
  if(live){
    const glass={...mat('grime',0xcbbc98),layer:finishes.CURTAIN+k}
    t.rect([-w*.5,-h*.5,.229],[w,0,0],[0,h,0],glass,0,[[0,0],[1,0],[1,1],[0,1]])
  }else pane(t,0,0,.229,w,h,15*k+Math.round((x+3.19)*13),69)
  t.box([0,-h*.5-.091,.191],[w+.39,.148,.469],casement)
  t.box([0,h*.5+.128,.123],[w+.34,.209,.319],casement)
  for(const s of sides){
    t.box([s*(w*.5+.037),0,.229],[.089,h+.103,.096],casement)
    t.box([0,s*(h*.5-.014),.228],[w,.049,.063],casement)
    t.box([0,s*h*.266,.249],[w,.023,.053],casement)
  }
  t.box([0,0,.273],[w,.067,.069],casement)
  t.box([0,0,.263],[.042,h,.064],casement)
  if(!shutters)return
  for(const s of sides){
    const block=new Frame(t,[s*(w*.5+.317),0,.148],s*(k===1?.184:.042))
    block.box([0,0,0],[.419,h+.085,.063],shutter[k])
    block.detail(52,()=>{
      for(let j=-7;j<=7;j++){
        const q=j*h/16
        block.beam([-.162,q,.041],[.162,q,.041],.051,.039,shutter[k],Y)
      }
      for(const a of sides)block.box([0,a*h*.397,.078],[.393,.046,.027],steel)
    })
  }
}

function entrance(house,f,k){
  const {id,x}=house
  const paint=doors[k]
  const t=new Frame(f,[x,stoop,0])
  t.box([0,1.303,.106],[1.873,2.69,.212],trimBoard)
  t.box([0,1.247,.196],[1.451,2.489,.051],base)
  t.box([0,1.149,.229],[1.333,2.298,.048],paint)
  for(const s of sides){
    t.box([s*.716,1.184,.261],[.109,2.365,.099],trimBoard)
    t.box([s*.816,.314,.259],[.129,.628,.13],trimBoard)
    for(const [y,h] of [[.489,.662],[1.647,.704]]){
      const j=new Frame(t,[s*.293,y,.26])
      j.box([0,0,0],[.51,h,.023],base)
      j.box([0,0,.012],[.482,h-.041,.029],paint)
      for(const u of sides){
        j.box([u*.239,0,.033],[.024,h-.023,.048],paint)
        j.box([0,u*(h*.5-.021),.032],[.497,.026,.033],paint)
      }
    }
    for(const y of [.301,1.977])t.tube([s*.653,y,.292],[s*.653,y+.107,.292],.019,gutter,8)
  }
  t.box([0,2.426,.236],[1.383,.247,.058],dark)
  for(let j=-3;j<=3;j++){
    const m={...M.grime,layer:finishes.CURTAIN+k}
    t.box([j*.186,2.438,.272],[.168,.181,.03],m)
  }
  const u=k===2?-.531:.531
  t.box([u,1.114,.292],[.114,.266,.034],brass)
  const rings=turn(t,[u,1.167,.306],Z,[[.033,0],[.022,.044],[.044,.063],[.053,.091],[.045,.126],[.018,.143]],brass,14)
  cap(t,[u,1.167,.451],rings.at(-1),brass,Z)
  t.tube([u,1.037,.313],[u,1.037,.324],.018,rubber,10,.014,true)
  t.box([0,1.948,.328],[.397,.279,.042],brass)
  t.sign('home'+k,[0,1.948,.352],.366,.236)
  const hinge=new Frame(t,[0,1.043,.384])
  slot(hinge)
  hinge.signal(id,[0,0,.084],2**31)
  // The lamp above the door comes on only after this delivery.
  const light={...M.grime,layer:finishes.PORCH+k}
  const bulb=[0,2.804,.832]
  t.tube([0,2.968,.277],[0,2.968,.834],.027,steel,7)
  t.tube(bulb,[0,2.947,.832],.138,light,9,.128,true)
  t.tube([0,2.931,.832],[0,3.049,.832],.236,green,16,.036,true)
  t.tube([0,2.783,.832],[0,2.808,.832],.149,steel,12,.149,true)
  t.light([0,2.726,.816],[2.023,1.123,.359],4.932,id)
}

function stoopAt(f,x,k){
  const q=new Frame(f,[x,0,0])
  q.box([0,stoop-.171,1.103],[2.726,.332,2.226],M.boards,true)
  for(let i=0;i<13;i++)q.box([0,stoop-.02,.106+i*.168],[2.728,.04,.164],M.wood)
  const dz=.311
  steps(q,0,0,2.212+dz*4,1.988,stoop,4,dz,M.stone,[])
  q.box([0,.216,1.151],[2.576,.471,2.053],M.red,true)
  const y=stoop+3.214
  q.box([0,y,1.263],[3.348,.162,2.755],trimBoard)
  q.box([0,y-.117,1.293],[3.149,.106,2.631],M.boards)
  const upper=q=>y+.458-.212*q
  q.beam([0,upper(-.08),-.08],[0,upper(2.741),2.741],.101,3.481,M.roofing,X)
  q.box([0,y-.122,2.633],[3.426,.271,.094],trimBoard)
  for(const s of sides){
    const x=s*1.184
    q.box([x,stoop+.246,1.968],[.343,.548,.372],M.brick,true)
    q.box([x,stoop+.545,1.968],[.394,.124,.426],trimBoard)
    const p=[x,0,1.968]
    q.tube(add(p,Y,stoop+.578),add(p,Y,y-.115),.111,trimBoard,12,.086,true)
    q.obstacle([x,2.289,1.968],[.202,2.06,.213],trimBoard)
    for(const h of [1.311,1.392,3.369,3.482])q.tube(add(p,Y,h),add(p,Y,h+.074),.147,trimBoard,10,.138,true)
    for(const z of [1.461,2.475]){
      q.beam([x,2.987,1.968],[x,3.564,z],.128,.091,trimBoard,X)
    }
    q.box([x,1.555,1.168],[.078,.077,1.663],trimBoard)
    q.box([x,.819,1.168],[.083,.084,1.663],trimBoard)
    q.obstacle([x,1.123,1.099],[.066,.882,1.664],trimBoard)
    for(let j=0;j<10;j++)q.box([x,1.198,.448+j*.148],[.041,.716,.051],trimBoard)
    q.beam([s*1.021,1.489,2.126],[s*1.021,.951,3.417],.078,.082,trimBoard,X)
    q.box([s*1.021,.49,3.398],[.091,.98,.097],trimBoard,true)
    q.obstacle([s*1.021,.832,2.77],[.068,.868,1.438],trimBoard,0,.422)
  }
  q.box([0,stoop+.013,.872],[1.103,.026,.532],mat('cement',[0x443526,0x31422d,0x463529][k],.537))
  q.detail(22,()=>{
    for(let i=0;i<14;i++)q.box([0,stoop+.027,.642+i*.034],[1.041,.006,.016],base)
  })
}

function cottage(w,home,k){
  const f=new Frame(w,home.p,home.yaw)
  const wall=boards[k],rise=height[k],peak=rise+roof[k],d=7.663
  const brick=k===2?M.red:M.brick
  f.box([0,.381,-d*.5],[width,.766,d],brick,true)
  f.box([0,(rise+.582)*.5,-d*.5],[width,rise-.582,d],wall,true,0,2.8)
  for(let j=0;j<2;j++){
    const face=new Frame(f,[0,0,-d*j],j*PI)
    face.face([-width*.5,rise,.012],[width*.5,rise,.012],[0,peak,.012],null,wall)
    face.box([0,.793,.016],[width+.186,.138,.197],trimBoard)
    face.detail(77,()=>{
      for(let y=.943;y<peak;y+=.166){
        const span=width*Math.min(1,(peak-y)/roof[k])
        face.box([0,y,.024],[span,.034,.04],wall)
      }
    },true)
    for(const s of sides){
      const x=(width*.5+.326)*s
      face.beam([x,rise-.23,.363],[0,peak+.091,.363],.246,.214,trimBoard,Z)
      face.beam([x*.937,rise-.25,.483],[0,peak-.127,.483],.047,.049,trimBoard,Z)
      face.box([s*(width*.5-.087),rise*.5,.063],[.19,rise,.186],trimBoard)
      if(k!==1)doubleHung(face,s*1.922,5.318,1.246,1.923,k,false,true)
      if(j)doubleHung(face,s*1.912,2.439,1.379,1.778,k,false,true)
    }
    doubleHung(face,0,rise+(k===1?.893:.964),k===1?1.227:.839,k===1?1.536:1.109,k,!j&&k===1,true)
    face.box([0,rise-.139,.08],[width+.368,.129,.202],trimBoard)
  }
  for(const a of sides){
    const edge=a*(width*.5+.439)
    f.beam([edge,rise-.286,-d*.5],[0,peak+.074,-d*.5],.131,d+1.04,M.roofing,Z)
    f.tube([edge,rise-.349,.354],[edge,rise-.349,-d-.413],.079,gutter,9)
    const drain=[edge-a*.548,0,.163]
    f.tube(drain,add(drain,Y,rise-.799),.051,gutter,9)
    f.tube(add(drain,Y,rise-.799),[edge,rise-.349,.163],.052,gutter,7)
    const side=new Frame(f,[width*a*.5,0,-d*.5],a*PI/2)
    for(let j=0;j<3;j++)for(let i=0;i<(k===1?1:2);i++){
      doubleHung(side,(j-1)*2.361,2.363+i*2.864,1.174,1.838,k)
    }
    side.box([0,.793,0],[d+.276,.136,.19],trimBoard)
    side.detail(61,()=>{
      for(let y=.943;y<rise;y+=.166)side.box([0,y,.024],[d,.033,.045],wall)
    },true)
    f.detail(84,()=>{
      for(let j=0;j<12;j++){
        const z=.315-j*.744
        f.beam([a*3.991,rise-.323,z],[edge,rise-.394,z],.113,.129,M.wood,Z)
      }
    })
  }
  f.box([-2.746,peak-1.193,-5.728],[.644,3.719,.792],M.red)
  f.box([-2.746,peak+.621,-5.728],[.803,.151,.904],M.brick)
  for(let z of [-5.515,-5.927]){
    f.tube([-2.741,peak+.696,z],[-2.741,peak+1.077,z],.143,brick,9,.156,true)
    f.tube([-2.741,peak+1.077,z],[-2.741,peak+1.083,z],.113,rubber,11,.111,true)
  }
  const x=home.x<0?2.012:-2.012
  // The bay has two glazed sashes and a narrow sill deep
  // enough to keep the pot plants out of reach of the tide.
  f.box([x,2.233,.399],[2.787,2.896,.782],wall,true)
  f.box([x,.735,.398],[2.993,.23,.927],brick,true)
  f.box([x,3.694,.436],[3.146,.143,1.062],trimBoard)
  const bay=new Frame(f,[x,0,.782])
  for(const s of sides)doubleHung(bay,s*.665,2.419,1.078,1.817,k,true)
  f.box([x,1.312,.968],[2.693,.251,.419],k===1?M.wood:green)
  for(let j=-3;j<=3;j++)f.plant('flower_gazania',[x+j*.367,1.431,.968],.787,j*.671)
  f.obstacle([x,1.201,.974],[2.729,.408,.418],M.wood)
  stoopAt(f,home.x,k)
  entrance(home,f,k)
  const r=random(431+k*53)
  const at=p=>f.at(p)
  drape(w,at([x+.14,rise-.119,.223]),home.yaw,2.173,k===1?1.85:2.65,r)
  drape(w,at([home.x-1.147,3.795,2.688]),home.yaw,.683,1.056,r)
  bed(w,at([x,0,2.238]),[1.879,1.118],r,1.43)
  bed(w,at([x*.306,0,2.596]),[.597,1.294],r,1.31)
  for(const a of sides)turf(w,at([home.x+1.496*a,0,2.873]),.461,11,r)
}
export function stoops(w){
  houses.forEach((house,k)=>cottage(w,house,k))
}
