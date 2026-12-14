import {M,mat,add,sub,rot,scale,Y,X,Z,PI,TAU,steel,tar,random} from './build.js'
import {Frame} from './frame.js'
import {shipOrigin,heading} from './channel.js'
import {trackHeight} from './access.js'

const wire=mat('rust',0x2a2a29,.536)
const gauge=mat('grime',0xb78d45,.36)
const grey=mat('plate',0x7b8685)
const pale=mat('grime',0xd4d2af)
export const lens=(id=7)=>({...M.grime,layer:54+id})
export const band=[876,942,1028,1064]

// A closed brass cover and the first length of lead remain visible from the
// other side of each receiver. The station lamp is wired to game progress.
function set(f,id,y=0){
  f.prop('vintage_radio_transceiver',[0,y,0],0,1.23)
  f.signal(id,[0,y+.292,.239],id===3?7:0,band[id])
  f.box([.453,y+.248,-.033],[.16,.494,.313],grey)
  f.box([.453,y+.419,.139],[.171,.096,.052],wire)
  f.box([.453,y+.419,.172],[.117,.051,.028],lens(id))
  f.tube([.453,y+.438,-.033],[.445,y+1.03,.034],.021,steel,8,.011)
  f.tube([.445,y+1.03,.034],[.406,y+1.602,.124],.009,gauge,6,.005)
  f.cable([.433,y+.233,.068],[.11,y+.129,.084],.301,.013,wire)
  f.cable([0,y+.16,-.204],[-.716,y+.164,-.029],.174,.012,wire)
  f.wirelight([.08,y+.638,.349],id)
  // Short run of handwritten paper on the desk.
  f.sign('note'+(id%4),[-.615,y+.008,.15],.236,.327,0,'paper',-PI/2,.22)
  if(id!==0){
    f.box([.453,y+.229,.135],[.218,.107,.022],gauge)
    f.sign('tune'+id,[.453,y+.229,.151],.211,.096,0,'paper',0,.056)
  }
}
export function desk(f,p,yaw=0){
  f.prop('metal_office_desk',p,yaw,1)
  f.obstacle(add(p,Y,.388),[1.894,.783,.882],M.plate,yaw)
}
export function radio(f,base,yaw,id){
  set(new Frame(f,base,yaw),id)
}
function railcar(w){
  // Last remaining vestibule of a derailed commuter car, open at the end.
  const t=new Frame(w,[-31.897,trackHeight+.194,3.366],PI/2-.057)
  const roof=mat('plate',0x828681,2.4)
  const flank=mat('grime',0x2e7972,1.5)
  const seat=mat('grime',0x744532,1.3)
  t.box([0,-.009,-4.247],[2.788,.196,8.512],M.wood,true,0,5)
  t.box([0,2.716,-4.244],[2.823,.151,8.491],roof,true)
  t.box([0,2.861,-4.244],[2.547,.14,8.432],roof)
  t.box([0,2.963,-4.244],[2.059,.137,8.387],roof)
  t.box([0,1.374,-8.452],[2.831,2.672,.143],M.paint,true,0,3)
  for(let side of [-1,1]){
    const x=1.338*side
    t.box([x,.657,-4.256],[.129,1.26,8.481],flank,true,0,4)
    t.box([x,2.461,-4.256],[.129,.427,8.481],pale)
    t.box([x+side*.049,1.143,-4.258],[.108,.144,8.497],pale)
    for(let i=0;i<8;i++){
      const z=-.064-i*1.1895
      t.box([x,1.792,z],[.115,1.342,.131],roof)
      if(i<7&&i%3)t.box([x,2.231,z-.572],[.081,.041,1.132],M.rust)
      if(i<4){
        t.box([x*.75,.496,z-3.641],[.623,.177,1.18],seat,true)
        t.box([x*.924,.802,z-3.642],[.122,.832,1.135],seat)
      }
    }
    for(let z of [-.3,-3.19,-6.74])t.tube([x*.59,.07,z],[x*.59,2.628,z],.032,gauge)
    t.tube([x*.579,2.283,-.14],[x*.579,2.283,-8.24],.033,gauge)
    t.box([x*.81,1.347,0],[.517,2.602,.144],flank,true)
    t.tube([x*.664,.381,.129],[x*.664,2.133,.129],.031,gauge)
  }
  t.box([0,2.511,-.011],[2.633,.45,.14],grey,true)
  t.sign('elevated',[0,2.507,.083],2.581,.41)
  t.sign('triage',[-1.091,1.523,.09],.432,.278,0,'paper',0,.073)
  t.sign('evac',[.78,1.566,-8.371],.897,.415)
  t.box([0,-.097,.228],[1.788,.115,.466],M.plate,true)
  t.box([0,-.164,.557],[1.787,.107,.243],steel,true)
  desk(t,[0,.089,-2.319])
  radio(t,[0,.877,-2.301],0,2)
  t.prop('vintage_suitcase',[-.947,.624,-4.142],1.403,1.176)
  t.prop('cardboard_box_01',[-.36,.09,-5.982],.58,1.38)
  t.prop('power_box_01',[.997,.608,-7.581],.152,1.076)
  t.box([0,2.53,-2.401],[1.165,.197,.488],wire)
  t.box([0,2.416,-2.401],[1.066,.051,.387],lens())
  t.light([0,2.254,-2.41],[.294,.176,.06],4.49)
  w.rooms.push({name:'trolley',p:t.at([0,1.37,-4.219]),yaw:t.yaw,half:[1.42,1.51,4.316]})
}
function pilot(world){
  const w=new Frame(world,shipOrigin,heading)
  radio(w,[0,18.645,-64.221],PI,3)
  // A pull on the line beside the console sounds the ship's fog signal.
  const q=new Frame(w,[-2.097,18.654,-64.331],PI)
  q.box([0,.102,0],[.536,.198,.39],wire)
  q.box([0,.198,0],[.488,.026,.343],gauge)
  q.tube([0,.19,0],[0,.478,-.045],.076,M.rust,11,.068,true)
  q.tube([0,.436,-.046],[0,.594,.173],.041,{...pale,layer:68},12,.029,true)
  q.tube([-.18,.581,.157],[.18,.581,.157],.058,{...mat('grime',0xe15426),layer:68},12,.058,true)
  q.box([.193,.212,.091],[.073,.028,.057],lens(4))
  q.signal(4,[0,.447,.144],15)
  q.wirelight([0,.627,.135],4)
  w.light([-.163,20.18,-65.62],[.173,.216,.18],5.43)
  world.rooms.push({name:'bridge',p:w.at([0,19.315,-68.587]),yaw:w.yaw,half:[8.036,1.734,4.97]})
}
export function receivers(w,lots){
  for(const name of ['diner','pharmacy','radio','bakery','foundry','cinema','hospital']){
    const {w:f,door,depth,width}=lots[name]
    const h=name==='foundry'?4.92:2.23
    w.rooms.push({name,p:f.at([0,h,-depth*.5]),yaw:f.yaw,half:[width?width*.5:-door/.412,h+.03,depth*.5]})
  }
  const {diner,hospital}=lots
  const d=diner.w
  d.box([-2.52,.653,-4.665],[8.74,1.004,.94],mat('tile',0xb97a53,1.2),true,0,5)
  d.box([-2.52,1.18,-4.665],[8.924,.104,1.128],mat('grime',0xd2beaa),true)
  radio(d,[diner.door,1.233,-4.661],0,0)
  const h=hospital.w
  desk(h,[hospital.door,.153,-4.416])
  radio(h,[hospital.door,.942,-4.352],0,1)
  railcar(w)
  pilot(w)
}
