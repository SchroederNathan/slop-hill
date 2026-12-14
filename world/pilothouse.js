import {M,mat,PI,TAU,X,Y,Z,steel,tar,add,rot,random,scale,mix} from './build.js'
import {Frame} from './frame.js'
import {chart,board,lamp,wallLamp,frame,dark,dirty,cream,letter,furniture,red,grey,sheet,mug,litter,rubber} from './objects.js'
import {lens,desk} from './receivers.js'
import {scope,equipment} from './station.js'

const walnut=mat('boards',0x795137,1.096)
const marine=mat('grime',0x405d55,1.579)
const enamel=mat('grime',0xbcb390,1.57)
const brass=mat('iron',0xc39a52,.68)
const tarred=mat('grime',0x302d25,.478)
const level=17.6905
const scopeFace={...M.grime,layer:67}
function radar(w,p,yaw,k=1){
  const f=new Frame(w,p,yaw)
  const size=.929*k
  f.box([0,.519*k,0],[1.193*k,1.029*k,.561*k],marine)
  f.box([0,.54*k,.27*k],[1.139*k,1.028*k,.056*k],frame)
  f.tube([0,.54*k,.295*k],[0,.54*k,.347*k],.487*k,tar,26,.496*k,true)
  f.rect([-size/2,.54*k-size/2,.349*k],[size,0,0],[0,size,0],scopeFace,0,[[0,0],[1,0],[1,1],[0,1]])
  f.tube([0,.54*k,.345*k],[0,.54*k,.413*k],.462*k,rubber,29,.468*k)
  for(const s of [-1,1]){
    for(let j=0;j<4;j++){
      const a=[s*.506*k,(.117+.067*j)*k,.291*k]
      f.tube(a,add(a,Z,.068*k),.027*k,j===2?brass:tarred,8,.025*k,true)
    }
    f.box([s*.449*k,.945*k,.314*k],[.159*k,.061*k,.038*k],s===-1?lens(3):lens())
  }
  f.light([0,.598*k,.637*k],[.021,.114,.074],1.899)
}
function gauge(f,p,r,angle){
  f.tube(p,add(p,Z,.067),r,brass,14,r*1.017,true)
  f.tube(add(p,Z,.065),add(p,Z,.071),r*.879,cream,16,r*.875,true)
  const pt=(a,s)=>add(add(p,Z,.073),[Math.sin(a),Math.cos(a),0],s*r)
  for(let j=-5;j<=5;j++)f.beam(pt(j*.373,.649),pt(j*.373,.801),.008,.007,j===5?red:rubber)
  f.beam(pt(0,0),pt(angle,.669),.018,.018,red)
  f.tube(pt(0,0),add(p,Z,.081),r*.133,tar,8,r*.139,true)
}
function helm(w,p){
  const f=new Frame(w,p,PI)
  f.box([0,.513,0],[.612,1.026,.514],marine,true)
  f.box([0,1.138,0],[.951,.328,.623],walnut)
  for(let i=-1;i<=1;i++)gauge(f,[i*.293,1.149,.309],.123,.342+i*.831)
  const pt=(theta,rad,z)=>[Math.cos(theta)*rad,.957+Math.sin(theta)*rad,z]
  f.tube(pt(0,0,.184),pt(0,0,.679),.088,brass,14,.099,true)
  f.tube(pt(0,0,.644),pt(0,0,.697),.142,brass,14,.131,true)
  for(let i=0;i<32;i++){
    const angle=TAU*i/32
    const p=(r,z=.555)=>pt(angle,r,z)
    f.tube(p(.437),pt(angle+TAU/32,.437,.555),.042,walnut,8)
    if(i%4===0){
      f.tube(p(.047),p(.437),.032,brass,8,.025,true)
      f.tube(p(.422),p(.58),.041,walnut,8,.036,true)
      f.tube(p(.568),p(.624),.031,brass,8,.041,true)
    }
  }
  f.cable([.149,1.293,.137],[.291,.798,-.665],.18,.024,tar)
  f.tube([0,1.261,.011],[0,1.43,.011],.148,brass,12,.239,true)
  f.tube([0,1.43,.011],[0,1.578,.011],.242,rubber,12,.165,true)
}
function controls(w){
  // The front of this bank faces aft, toward the door. Coordinates on
  // the panel increase from the helmsman's left to right.
  const a=new Frame(w,[0,level,-64.244],PI)
  a.box([.134,.932,.033],[7.481,.102,1.058],walnut)
  a.box([.117,.193,.573],[7.381,.071,.074],brass)
  a.box([.133,.857,.556],[7.343,.094,.081],marine)
  for(let i=-4;i<=4;i++){
    const x=.811*i+.122
    a.box([x,.499,.545],[.778,.546,.063],marine)
    a.box([x,.673,.596],[.249,.037,.042],brass)
  }
  a.sign('horns',[2.091,.477,.597],.668,.306)
  a.sign('pilot',[.065,.481,.602],.731,.159)
  radar(a,[-1.347,.986,.006],.092,.956)
  a.box([-2.696,1.207,-.159],[1.361,.471,.468],marine)
  for(let j=0;j<4;j++)gauge(a,[-3.172+j*.317,1.247,.083],.133,1.411-j*.806)
  for(let j=0;j<7;j++){
    const q=[-3.246+.193*j,1.023,.269]
    a.tube(q,add(q,Y,.052),.048,tar,8,.049,true)
    a.tube(add(q,Y,.051),add(q,Y,.083),.034,j===1||j===5?red:cream,8,.035,true)
  }
  a.prop('vintage_spacecraft_instrument',[1.298,.987,-.107],-.029,1.463)
  a.prop('binoculars',[1.257,.987,.338],.413,1.324)
  a.prop('portable_searchlight',[3.179,.987,-.228],1.565,1.843)
  sheet(a,'press2',[2.894,.989,.196],.174,.92)
  a.tube([.62,1.966,-.591],[.62,3.248,-.591],.028,rubber,7)
  a.box([.62,2.298,-.542],[1.296,.37,.135],marine)
  a.sign('pilot',[.623,2.291,-.466],1.151,.242)
  a.box([2.107,2.237,-.536],[1.173,.523,.138],hot)
  a.sign('horns',[2.103,2.238,-.459],1.117,.478)
  for(const side of [-1,1])a.tube([2.107+.48*side,2.497,-.568],[2.107+.48*side,3.194,-.568],.023,steel,7)
  for(let x of [.74,2.971])a.tube([x,1.112,-.48],[x,1.413,-.427],.036,brass,8,.022)
  a.light([1.699,1.61,.368],[.196,.086,.027],2.957)
  a.light([-.377,1.923,.462],[.217,.325,.289],3.216)
  helm(w,[3.28,level,-66.183])
}
const hot=mat('grime',0x822f20)
function rear(w){
  const a=new Frame(w,[0,level,-73.266])
  a.box([0,.649,.043],[15.782,1.288,.088],marine)
  for(const y of [.174,1.309,2.837])a.box([0,y,.109],[15.692,.072,.091],walnut)
  chart(a,[.188,1.847,.146],3.105,2.059,'soundings')
  board(a,[-3.233,1.941,.129],0,1.924,1.287)
  a.prop('wall_clock',[2.073,2.089,.202],0,1.568)
  a.prop('life_jacket',[-5.614,.912,.284],.122,.997)
  a.prop('lifebuoy',[-4.526,1.7,.236],0,1.131)
  a.prop('utility_box_02',[3.165,1.037,.31],0,1.084)
  for(const x of [-2.045,4.318])wallLamp(a,[x,2.123,.226],[.298,.181,.084])
  a.light([.181,1.941,1.295],[.397,.332,.213],4.19)
  w.box([2.368,level+.472,-69.827],[3.584,.942,1.377],marine,true,0,5)
  w.box([2.359,level+.957,-69.827],[3.742,.12,1.447],walnut,false,0,5)
  const table=new Frame(w,[2.25,0,0])
  table.sign('soundings',[-.062,level+1.023,-69.856],1.796,1.178,.136,'paper',-PI/2)
  table.prop('binoculars',[.827,level+1.029,-69.471],.759,1.376)
  table.prop('vintage_oil_lamp',[-1.393,level+1.023,-70.223],-.217,.66)
  table.prop('vintage_spacecraft_instrument',[1.471,level+1.018,-70.117],-.14,1.081)
  mug(table,[1.499,level+1.02,-69.377])
  sheet(table,'press2',[-1.105,level+1.02,-69.48],-.336,1.38)
  lamp(table,[.668,level+2.49,-69.748],.272,.708,[.541,.318,.116])
  for(const side of [-1,1]){
    const x=side*6.971
    w.box([x,level+.483,-66.299],[1.216,.966,4.457],marine,true)
    w.box([x,level+.953,-66.296],[1.311,.087,4.621],walnut)
    w.prop('vintage_radio_transceiver',[x,level+.999,-66.436],-side*PI/2,1.083)
    w.prop('portable_searchlight',[x,level+.998,-64.723],side*1.112,1.635)
    w.prop('metal_jerrycan',[x,level,-68.984],-.14,1.371)
    w.prop('life_jacket',[side*7.594,level+.791,-70.246],-side*PI/2,1.028)
    w.tube([side*7.116,level+1.577,-67.954],[side*7.116,level+2.978,-67.954],.022,brass,7)
    w.cable([x,level+1.01,-66.558],[side*7.116,level+2.23,-67.954],.501,.019,rubber)
    w.box([side*7.963,level+2.672,-68.145],[.233,.129,9.718],walnut)
    w.prop('industrial_wall_lamp',[side*7.614,level+2.532,-69.714],-side*PI/2,1.31)
    w.light([side*5.733,level+2.389,-66.881],[.241,.268,.223],5.458)
  }
  scope(w,[-6.906,level+.997,-67.573],PI/2,.819)
  w.prop('vintage_suitcase',[5.615,level,-69.716],.579,1.206)
  w.prop('rubber_boots',[-6.598,level,-70.641],.279)
  furniture(w,'SchoolChair_01',[4.812,level,-68.456],-1.712,1.011)
  furniture(w,'sofa_03',[5.923,level,-72.576],.032,.955)
  furniture(w,'plastic_crate_01',[-4.417,level,-70.567],-.229,1.248)
  litter(w,[-3.468,level+.002,-68.045],[2.338,1.441],random(2811),9)
}
export function pilothouse(world,w){
  controls(w)
  rear(w)
  world.radar=w.at([0,level,-64.244])
  for(let j=0;j<6;j++){
    const x=-6.674+2.666*j
    w.box([x,20.759,-68.423],[.132,.137,9.572],frame)
    if(j%2===0)w.tube([x-1.11,20.534,-66.012],[x+1.11,20.534,-66.012],.043,cream,9)
  }
  w.box([0,20.239,-63.838],[15.949,.106,.116],frame)
  for(const side of [-1,1]){
    w.box([side*8.037,20.626,-71.813],[.312,.326,2.931],marine)
    w.sign('pilot',[side*8.208,20.626,-71.793],1.552,.242,side*PI/2)
    w.tube([side*7.925,19.192,-70.762],[side*7.925,19.192,-64.013],.036,brass,8)
  }
}
