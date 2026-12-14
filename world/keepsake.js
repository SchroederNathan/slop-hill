// The wind-up steamer from June's order slip. Dimensions are in metres,
// including the folded tin seam, stack collars and three-loop brass key.
import {District,TAU,mat,steel,tar,add,X,Y,finishes} from './build.js'
import {Frame} from './frame.js'
import {rubber} from './objects.js'

export const hook=[-5.08,2.331,-96.24]
export const eyelet=[.951,3.351,-4.65]
export const drop=.877
const tin=(c,m=finishes.TIN)=>({...mat('grime',c,.216),layer:m})
const brass=tin(0xf6be5c,finishes.BRASS),red=tin(0xe33721)
const blue=tin(0x157a94),navy=tin(0x0c363d)
const white=tin(0xffecba),black=tin(0x202523)
const spruce=mat('boards',0xb18a5c,.413),cord=mat('bark',0xe3bc87,.212)
const wheel=mat('plate',0x517574,.297)
const iron=mat('iron',0x92765b,.83)

export function steamer(){
  const w=new District()
  const n=24
  const deck=(s,j,y,t)=>{
    const u=j/n
    const shape=(1-(2*u-1)**12)**.5*(.993-.843*u**5.2)
    return [s*.0727*shape*t,y+.016*u**6,(u-.5)*.43*(.77+.23*t)]
  }
  for(const s of [-1,1]){
    for(let j=0;j<n;j++){
      const bands=[[.004,.457],[.012,.731,red],[.031,.892,red],[.038,.921,white],
        [.066,.995,blue],[.073,1,white],[.078,.948,brass],[.078,0,white]]
      for(let k=1;k<bands.length;k++){
        const [v,t]=bands[k-1],[y,u,m]=bands[k]
        w.face(deck(s,j,v,t),deck(s,j+1,v,t),deck(s,j+1,y,u),deck(s,j,y,u),m)
      }
      if(j%2&&j<n-4){
        const [x,y,z]=deck(s,j,.053,.976)
        w.tube([x-.003*s,y,z],[x+.001*s,y,z],.0071,white,10,.006,true)
        w.tube([x+.001*s,y,z],[x+.0018*s,y,z],.0049,navy,10,.0046,true)
      }
    }
  }
  w.box([0,.004,0],[.045,.008,.243],navy)
  w.box([0,.097,-.013],[.092,.038,.244],white)
  w.box([0,.117,-.013],[.103,.005,.25],blue)
  for(const s of [-1,1]){
    for(let j=0;j<9;j++){
      w.box([s*.046,.098,-.115+j*.026],[.0024,.018,.016],navy)
    }
    w.tube([s*.037,.082,-.154],[s*.037,.108,-.154],.004,red,7,.005,true)
  }
  for(const z of [-.056,.01]){
    w.tube([0,.118,z],[0,.132,z-.002],.023,brass,16,.019,true)
    w.tube([0,.13,z-.002],[0,.195,z-.015],.018,red,16,.018,true)
    w.tube([0,.168,z-.01],[0,.175,z-.011],.0187,white,16)
    w.tube([0,.193,z-.014],[0,.206,z-.017],.0198,black,16,.02,true)
    w.tube([0,.194,z-.014],[0,.203,z-.016],.0202,brass,16)
  }
  w.box([0,.14,.076],[.077,.043,.053],white)
  for(const s of [-1,0,1])w.box([s*.022,.143,.103],[.015,.022,.0021],navy)
  for(const s of [-1,1])w.box([s*.0385,.143,.078],[.001,.022,.027],navy)
  w.box([0,.164,.076],[.084,.006,.063],red)
  w.tube([0,.089,.166],[0,.214,.145],.0032,brass,8,.0024,true)
  w.face([0,.213,.146],[0,.186,.151],[-.013,.195,.105],null,red)
  w.tube([0,.073,-.137],[0,.148,-.137],.0047,brass,10,.004,true)
  for(const s of [-1,0,1]){
    const c=[s*.014,s?.15:.165,-.137]
    for(let j=0;j<12;j++){
      const p=i=>[c[0]+.012*Math.cos(i*TAU/12),c[1]+.011*Math.sin(i*TAU/12),c[2]]
      w.tube(p(j),p(j+1),.00247,brass,6)
    }
  }
  return w.finish()
}

// One bracket on the quay and another bolted to the rail on the stern.
// The messenger travels between these points and follows the vessel's roll.
export function davit(){
  const w=new District()
  w.tube([0,-2.548,.568],[0,.077,.568],.067,wheel,14,.064,true)
  w.tube([0,-.034,-.22],[0,-.034,.618],.052,iron,12,.052,true)
  w.beam([0,-.696,.568],[0,-.045,.127],.046,.061,wheel,X)
  for(let j=0;j<3;j++){
    const y=-1.833+.626*j
    w.tube([0,y,.568],[0,y+.124,.568],.087,iron,12,.077,true)
    w.box([-.348,y+.06,.568],[.687,.08,.093],wheel)
  }
  for(let x of [-.057,.057]){
    w.tube([x-.012,0,0],[x+.012,0,0],.115,wheel,16,.109,true)
    w.tube([x-.018,0,0],[x+.018,0,0],.041,brass,12,.037,true)
  }
  w.tube([-.045,0,0],[.045,0,0],.088,iron,16)
  w.tube([0,-1.338,.568],[0,-1.098,.568],.112,tar,18)
  for(let j=0;j<15;j++)w.tube([0,-1.337+j*.015,.568],[0,-1.322+j*.015,.568],.117,cord,14,.12)
  w.box([-.04,-1.724,.569],[.308,.233,.176],wheel)
  w.tube([-.04,-1.724,.569],[.196,-1.724,.569],.076,iron,14,.064,true)
  w.beam([.186,-1.724,.569],[.186,-1.56,.661],.047,.026,brass)
  w.tube([.178,-1.56,.661],[.354,-1.56,.661],.026,rubber,9,.034,true)
  return w.finish()
}
export function hanger(w){
  w.tube([.953,1.66,-4.65],eyelet,.026,steel,8,.031)
  w.tube([.957,2.96,-4.65],[1.096,2.827,-3.988],.025,steel)
  w.tube([.903,3.351,-4.65],[.996,3.351,-4.65],.077,wheel,14,.071,true)
  w.tube([.941,3.351,-4.65],[.965,3.351,-4.65],.083,brass,14)
}
export function basket(){
  const w=new District(),a=new Frame(w,[0,-drop,0])
  for(let i=-2;i<=2;i++)a.box([i*.066,-.01,0],[.063,.02,.54],spruce)
  for(let s of [-1,1]){
    a.box([s*.165,.016,0],[.019,.081,.558],spruce)
    a.box([0,.016,s*.27],[.311,.081,.019],spruce)
    a.box([0,-.029,s*.198],[.346,.021,.033],wheel)
    for(let t of [-1,1]){
      const p=[s*.156,.014,t*.208]
      a.tube(p,[0,.782,0],.0062,cord)
      a.tube([s*.151,-.016,t*.205],add(p,Y,.061),.012,brass,8,.01,true)
      a.box([s*.172,.017,t*.206],[.014,.09,.022],wheel)
    }
  }
  w.tube([-.022,0,0],[.022,0,0],.042,brass,12,.042,true)
  w.tube([0,-.022,0],[0,-.113,0],.012,iron,6)
  w.tube([0,-.103,0],[0,-.142,0],.021,cord,8)
  return w.finish()
}
export function sling(){
  const w=new District()
  w.tube([0,-.508,0],[0,.508,0],.0091,cord,7)
  return w.finish()
}

