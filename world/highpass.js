// The west abutment has sunk into the soil. The east approach snapped
// at an expansion joint. Both surviving decks can still be walked.
import {PI,TAU,M,X,Y,Z,add,scale,random,steel,tar,mat} from './build.js'
import {Frame} from './frame.js'
import {car} from './motor.js'
import {dark,dirty,green,red,frame,rubber,furniture,litter} from './objects.js'
import {lens} from './receivers.js'
import {drape,turf} from './reclamation.js'
import {mound} from './damage.js'
import {slab,scatter} from './fragments.js'
import {white,gold} from './avenues.js'

export const gradeY=6.569,highCentre=121.239
const cream=mat('cement',0xb5b5ab,2.721)
const clinker=mat('ruin',0xb3afa6,2.338)
const deck=mat('asphalt',0xafc2c6,3.713)
const patina=mat('plate',0x4c6963,1.393)
const old=mat('rust',0xb78969,.917)
const steelBlue=mat('plate',0x76858a,.896)
const clearance=mat('grime',0xecaf48,1.068)
const half=4.648
const deckAt=(x,y=gradeY,z=0)=>[x,y,highCentre+z]

function support(w,x,wide){
  const u=new Frame(w,deckAt(x,0),PI/2)
  const h=gradeY-1.59
  const t=wide?.94:.778
  for(let side of [-1,1]){
    const edge=side*1.288
    u.box([edge,h/2,0],[t,h+.11,1.401],cream,true,0,2.6)
    u.box([edge,.434,0],[t+.388,.926,1.82],clinker,true)
    u.beam([edge,h-1.596,0],[side*3.631,h+.107,0],.83,1.338,cream)
    u.box([edge,1.232,.719],[.212,.564,.034],clearance)
    u.sign('stripe',[edge,1.877,.721],.326,.803)
    u.sign('stripe',[edge,1.871,-.722],.326,.803,PI)
    u.tube([edge-.325*side,.105,-.803],[edge-.325*side,h,-.803],.074,steel,8)
    for(let y of [.839,3.721,4.463])u.box([edge-.325*side,y,-.801],[.208,.056,.171],old)
  }
  u.box([0,h-.187,0],[8.931,.688,1.767],clinker)
  for(let i=-2;i<=2;i++){
    u.box([i*1.777,h+.193,0],[.769,.139,1.253],tar)
    u.box([i*1.777,h+.32,0],[.81,.123,1.313],old)
  }
  for(let s of [-1,1]){
    const f=new Frame(u,[s*1.757,0,0],s*PI/2)
    f.sign('notice',[.121,2.171,.049],.391,.58,0,'paper',0,-.115)
    f.sign('lost',[-.225,1.776,.056],.29,.374,0,'paper',0,.069)
  }
}

// In section coordinates, walking uphill to the east is -Z. Carry the
// road surface, paint, seams, rails and collision through one pitch.
function section(w,a,b,start,end,seed,damage=0){
  const f=new Frame(w,deckAt(a,start),-PI/2),delta=b-a
  const length=Math.hypot(delta,end-start),theta=Math.atan2(end-start,delta)
  const up=[0,Math.cos(theta),Math.sin(theta)],forward=[0,-up[2],up[1]]
  const axes=[X,up,forward],r=random(seed)
  const p=(x,h,d)=>add(add([x,0,0],up,h),forward,-d)
  const box=(x,h,d,dx,dy,dz,m,solid=false,density=0)=>{
    const centre=p(x,h,d)
    f.cuboid(centre,axes,[dx,dy,dz],m,density)
    if(solid)f.obstacle(centre,[dx,dy,dz],m,0,theta)
  }
  const beam=(x,h,dx,dy,m,solid=false)=>box(x,h,length/2,dx,dy,length,m,solid)
  beam(0,-.331,half*2,.469,clinker,true)
  box(0,-.058,length*.5,half*2-.041,.116,length,deck,true,2.511)
  for(let i=-2;i<=2;i++){
    beam(i*1.777,-.917,.213,.796,patina)
    beam(i*1.777,-.581,.608,.144,patina)
    beam(i*1.777,-1.264,.562,.138,steel)
  }
  for(let x of [-.095,.095])beam(x,.006,.103,.011,gold)
  for(let side of [-1,1]){
    beam(side*3.444,.007,.115,.011,white)
    beam(side*4.421,-.337,.496,.697,cream)
    beam(side*4.477,-.187,.464,.223,clinker)
    beam(side*4.45,-.642,.543,.134,cream)
    f.tube(p(side*4.116,-.714,0),p(side*4.116,-.714,length),.139,steel,8)
    const n=Math.ceil(length/2.544)
    for(let i=0;i<n;i++){
      const d=length*i/n,run=length/n
      const fractured=(damage<0&&i===0)||(damage>0&&i===n-1)
      if(fractured){
        for(let k=0;k<7;k++){
          const depth=d+run*(k/7)
          const o=p(side*4.297,r(.026,.286),depth)
          f.tube(o,add(o,[side*r(-.13,.347),r(.117,.789),r(-.341,.429)],1),.018,old,6)
        }
        const v=p(side*4.41,.57,damage<0?d+run:d)
        f.beam(v,add(v,[side*.821,-.937,-damage*2.17],1),.239,.113,steel,X)
      }else{
        const x=side*4.342
        box(x,.331,d+run*.5,.427,.676,run-.015,i%5===1?clinker:cream,true)
        box(x,.714,d+run*.5,.461,.079,run-.017,cream)
        box(x,.837,d+.08,.134,.289,.12,old)
        box(x,.998,d+run*.5,.126,.129,run+.003,steel,true)
        if(i%2===0)box(side*4.111,.57,d+.132,.022,.089,.218,side>0?red:clearance)
      }
      if(i%2===0)box(side*2.84,-.886,d+.079,2.103,.089,.118,old)
    }
  }
  for(let i=0;i<3;i++)box(0,.009,.067+.108*i,8.241,.013,.042,steel)
  for(let d=1.416;d<length;d+=3.656){
    const t=r(-.8,.806)
    box(0,-.952,d+.134,7.296,.521,.14,patina)
    for(let s of [-1,1]){
      box(s*3.787,-.976,d+.134,.071,.726,.073,steel)
      box(s*4.122,-.709,d+.134,.436,.339,.051,old)
      if(r()<.334)box(s*1.985+t,.012,d,1.46,.012,.045,dark)
    }
  }
}
function lampPost(w,x,z,left){
  const f=new Frame(w,[x,gradeY,z],left?0:PI)
  f.tube([0,.379,0],[0,5.711,0],.11,patina,8,.064)
  f.tube([0,5.702,0],[0,6.523,.546],.066,patina)
  f.tube([0,6.518,.545],[0,6.978,2.152],.063,steelBlue)
  f.tube([0,6.971,2.137],[0,7.064,2.898],.054,steelBlue)
  f.box([0,7.012,2.897],[.41,.142,1.187],patina)
  f.box([0,6.916,2.897],[.384,.093,1.126],dirty)
  f.box([0,1.051,0],[.27,.816,.286],steel)
  f.box([0,1.011,.147],[.126,.312,.038],frame)
}
function split(w){
  const r=random(82092),d=random(3683)
  for(let [x,s] of [[35.71,1],[37.993,-1]]){
    for(let i=0;i<35;i++){
      const z=r(-4.599,4.599),y=r(gradeY-.426,gradeY-.091)
      const p=deckAt(x-.12*s,y,z),q=add(p,[r(.386,.866)*s,r(-.33,.068),r(-.197,.197)],1)
      const e=add(q,[r(.138,.418)*s,r(-.671,.277),r(-.129,.431)],1)
      w.tube(p,q,.022,old,5)
      w.tube(q,e,.022,steel,6)
      if(i%2===1)slab(w,deckAt(x-.03*s,gradeY-.092,z),r(.43,1.153),r(.36,.92),.37,r(0,TAU),r(-.217,.162),.245*s,clinker,r)
    }
    scatter(w,deckAt(x-1.68*s),[2.093,4.693],137,.244,d)
    drape(w,deckAt(x,gradeY-.248,3.059),s*PI/2,2.996,2.761,d)
  }
  for(let i=-2;i<=2;i++){
    const a=deckAt(35.679,gradeY-1.096,i*1.777)
    const b=add(a,[1.867,-1.116,r(-.213,.167)],1)
    w.beam(a,b,.641,.161,patina)
    for(let j of [-.326,.281])w.beam(add(a,Y,j),add(b,Y,j),.101,.534,old)
    w.cable(b,deckAt(38.12,gradeY-.833,i*1.767),r(.543,2.599),.036,tar)
  }
  for(let i=0;i<7;i++){
    const p=deckAt(36.841,gradeY-.04+i*.001,-1.106+i*.298)
    w.box(p,[3.812,.14,.278],i%3?M.boards:M.wood,false,r(-.054,.047))
    for(let side of [-1,1])w.box(add(p,X,1.407*side),[.039,.157,.039],steel)
  }
  w.obstacle(deckAt(36.857,gradeY-.052,-.2),[3.743,.176,2.04],M.boards)
  for(let s of [-1,1]){
    const z=-.2+s*1.071
    for(let x of [35.132,38.54]){
      w.box(deckAt(x,gradeY+.486,z),[.091,1.062,.098],M.boards,true)
      w.box(deckAt(x,gradeY+.903,z),[.097,.198,.102],clearance)
    }
    w.cable(deckAt(35.132,gradeY+.924,z),deckAt(38.54,gradeY+.924,z),.228,.027,old)
    w.obstacle(deckAt(36.831,gradeY+.401,z),[3.417,.819,.04],old)
  }
  for(let x of [35.719,37.982])for(let z of [-2.603,2.412]){
    w.obstacle(deckAt(x,gradeY+.371,z),[.257,.763,2.717],M.rust)
    w.box(deckAt(x,gradeY+.548,z),[.129,.31,2.698],old)
    for(let k of [-.931,.94])w.box(deckAt(x,gradeY+.432,z+k),[.132,.868,.146],steel)
    w.sign('stripe',deckAt(x+(x<37?-.07:.07),gradeY+.538,z),2.682,.286,x<37?-PI/2:PI/2)
  }
  mound(w,36.943,highCentre-2.29,2.372,3.183,1.215,r)
  mound(w,37.341,highCentre+2.889,2.114,2.428,.997,r)
}
function parade(w){
  const r=random(1715),d=random(33182)
  for(let [x,z,angle,k,style] of [
    [-16.431,-2.523,.241,6,3],[-9.567,-2.17,.036,5,1],[-4.444,-2.39,-.131,4,2],
    [2.221,2.124,.121,2,3],[7.734,2.526,-.064,7,0],[13.576,2.27,-.167,1,3],
    [18.69,-2.63,-.12,3,3],[25.459,-1.973,.461,2,2],[31.311,2.326,.157,0,0]
  ]){
    car(w,deckAt(x,gradeY-.036,z),angle+(z<0?PI/2:-PI/2),k,style)
    scatter(w,deckAt(x,gradeY,z),[3.031,1.61],74,.139,d)
    litter(w,deckAt(x,gradeY,z),[2.816,1.227],d,5)
    turf(w,deckAt(x-1,gradeY,z),1.093,22,d)
  }
  furniture(w,'covered_car',deckAt(7.937,gradeY,-2.332),1.379,1.134)
  furniture(w,'covered_car',deckAt(-11.263,gradeY,2.324),-1.242,.926)
  for(let [x,z] of [[10.714,-.856],[-16.163,1.776],[21.786,2.175],[28.591,-1.094]]){
    w.prop('vintage_suitcase',deckAt(x,gradeY,z),r(0,TAU),r(.792,1.188))
    w.prop('cardboard_box_01',deckAt(x+.676,gradeY,z-.094),r(0,TAU),1.056)
    w.prop('metal_jerrycan',deckAt(x+.793,gradeY,z+.423),r(0,TAU),.984)
  }
  for(let x of [-17.908,6.669,32.158]){
    lampPost(w,x,highCentre-4.391,true)
    lampPost(w,x-3.761,highCentre+4.391,false)
  }
  for(let s of [-1,1]){
    const z=highCentre+4.683*s
    for(let x=-17;x<=35;x+=d(8.27,14.331)){
      drape(w,[x,gradeY+.718,z],s===1?0:PI,d(3.1,7.831),d(2.416,6.143),d)
      turf(w,[x,gradeY,highCentre+s*3.795],.434,33,d,true)
    }
  }
}
function overhead(w){
  const f=new Frame(w,[4.834,gradeY,highCentre-4.793],PI)
  for(let x of [-3.485,3.485]){
    f.box([x,.772,0],[.21,3.183,.132],steel)
    f.beam([x,-.472,.021],[x,.746,-.557],.098,.12,tar,X)
    f.box([x,-.194,.151],[.429,.497,.139],old)
  }
  for(let y of [.082,1.961])f.box([0,y,.083],[7.667,.132,.133],patina)
  f.box([0,.967,.146],[6.74,1.75,.107],steelBlue)
  f.sign('south',[0,.975,.207],6.583,1.66)
  for(let x of [-2.433,0,2.433]){
    f.box([x,-.012,.504],[.069,.129,.866],steel)
    f.box([x,.124,.888],[.842,.281,.281],old)
    f.box([x,.174,.742],[.693,.169,.051],lens())
    f.light([x,.329,.618],[.231,.197,.137],1.98)
  }
  for(let x of [-1.441,8.053]){
    f.box([x,-.657,.024],[1.292,.882,.122],rubber)
    f.tube([x,-.662,.104],[x,-.663,.212],.322,x>0?lens(7):green,16,.316,true)
  }
}
export function highPass(w){
  section(w,-49.728,-20.885,-.052,gradeY,1711)
  section(w,-20.885,35.716,gradeY,gradeY,7481,1)
  section(w,37.989,68.781,gradeY,-.077,9922,-1)
  for(let [x,i] of [[-19.648,1],[-9.864,0],[10.166,1],[22.021,0],[32.224,1],[38.927,0]])support(w,x,i)
  for(let [a,b] of [[-49.728,-20.885],[68.781,37.989]]){
    const s=Math.sign(b-a)
    const n=19,step=Math.abs(b-a)*.77/n
    for(let i=2;i<n;i++){
      const x=a+step*(i+.5)*s,h=gradeY*.77*i/n-.293
      w.box(deckAt(x,h*.5),[step+.012,h,8.673],clinker,true)
      for(let k of [-1,1]){
        const f=new Frame(w,deckAt(x,0,4.378*k),k>0?0:PI)
        const y=h-.927
        if(y>.04)f.box([0,y*.5,0],[.156,y,.212],cream)
      }
    }
    const x=a+s*step*(n-.5)
    w.box(deckAt(x,2.016),[1.457,4.04,9.188],cream,true)
    // Retaining fill follows the underside of the tilted slab.
    const theta=Math.atan2(gradeY,b-a)
    const i=[Math.cos(theta),Math.sin(theta),0],j=[-s*i[1],Math.abs(i[0]),0]
    const p=deckAt((a+b)*.5,gradeY*.5-1.499)
    w.cuboid(p,[scale(i,s),j,Z],[Math.hypot(b-a,gradeY)-.051,1.809,8.639],clinker)
  }
  split(w)
  parade(w)
  overhead(w)
}
