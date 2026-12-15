import {PI,TAU,Y,Z,add,mat,steel,tar} from './build.js'
import {Frame} from './frame.js'
import {brass} from './postal.js'
import {lens} from './receivers.js'
import {prints,studio} from './exposures.js'
import {dark} from './objects.js'

const enamel=mat('plate',0x394748,.831)
function studs(a,axis,p){
  a.tube(p,add(p,axis,.007),.014,brass,8,.013,true)
}
function ground(w,site){
  const [x,,z]=site.here
  const yaw=Math.atan2(x-site.mark[0],z-site.mark[2])
  const f=new Frame(w,site.mark,yaw)
  f.tube([0,-.044,0],[0,-.011,0],.338,steel,36,.339,true)
  f.tube([0,-.012,0],[0,-.003,0],.316,brass,42,.31,true)
  f.tube([0,-.004,0],[0,0,0],.263,enamel,42,.261,true)
  f.sign('eye0',[0,.003,0],.407,.228,0,'sign',-PI/2)
  f.detail(17,()=>{
    for(let j=0;j<12;j++){
      const a=TAU*j/12
      studs(f,Y,[.286*Math.cos(a),-.003,.286*Math.sin(a)])
    }
    for(const z of [-.194,.194]){
      f.box([0,.006,z],[.096,.013,.042],brass)
      f.box([0,.014,z],[.081,.004,.033],lens())
    }
    for(const s of [-1,1])for(const j of [-1,1]){
      f.beam([.44*s,-.032,.447*j],[.273*s,-.032,.273*j],.014,.048,brass,Y)
    }
  })
}
function plate(w,site,i){
  const a=new Frame(w,site.mark,i===1?PI:PI+.267)
  for(const s of [-1,1]){
    a.box([s*.174,.108,-.052],[.04,.321,.08],tar)
    a.box([s*.174,.082,-.079],[.073,.087,.128],brass)
  }
  a.box([0,0,-.033],[.531,.324,.056],dark)
  a.box([0,0,-.009],[.517,.307,.021],brass)
  a.sign('eye'+i,[0,0,.003],.448,.251)
  a.detail(27,()=>{
    for(const s of [-1,1]){
      for(const h of [-.124,.124])studs(a,Z,[s*.239,h,.003])
      a.box([s*.232,0,.002],[.017,.096,.017],lens())
    }
  })
}
export function surveyMarks(w){
  w.tripods=prints
  for(const [i,p] of prints.entries()){
    if(i===0)ground(w,p)
    else plate(w,p,i)
    w.signal(p.id,p.mark,2**studio)
  }
}
