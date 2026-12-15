import {M,mat,add,plus,scale,mix,PI,TAU,X,Y,Z,steel,tar,District} from './build.js'
import {Frame} from './frame.js'
import {lens} from './receivers.js'
import {frame,cream,red,green,rubber,dark} from './objects.js'

const hull=mat('grime',0x1a5358,1.38), copper=mat('iron',0xac7549,.714)
const ochre=mat('grime',0xc38732),strake=mat('grime',0xdc4925)
const glazing={...mat('grime',0x262927),layer:48}
const oiled=mat('wood',0x765032,1.732)

// Local waterline is y=0. The sheer rises near the stem and the lower
// stations pull in to a narrow keel. +Z is the bow.
function plank(s,u){
  const shape=(.829+.184*Math.sin(2.755*u+.097))*(1-Math.pow(u,5.9))
  const deck=1.055+.247*(1-u)**4+.639*u**5
  return (r,y)=>[s*r*1.87*shape,deck-y,-5.6+11.27*u-.249*y*(u**3)]
}
function sides(w){
  for(const s of [-1,1]){
    let old=plank(s,0)
    for(let i=1;i<=23;i++){
      const p=plank(s,i/23)
      const line=[[1,0,cream],[1,.104,hull],[.994,.248,strake],[.974,.437,hull],[.904,1.037,hull],[.631,1.475,red],[0,2.733,red]]
      for(let j=1;j<line.length;j++){
        const [l,y]=line[j-1],[r,h,m]=line[j]
        w.face(old(l,y),p(l,y),p(r,h),old(r,h),m)
      }
      w.face(old(1,0),p(1,0),p(0,0),old(0,0),M.wood)
      w.beam(old(1,.027),p(1,.027),.162,.092,rubber,Y)
      for(const [level,d,colour] of [[.737,.034,cream],[.335,.021,steel]]){
        const q=level*.961
        w.tube(old(.963,-q),p(.963,-q),d,colour,6)
      }
      if(i%2===1)w.tube(p(.963,0),p(.963,-.739),.034,frame,6)
      old=p
    }
  }
  w.box([0,.559,-5.577],[3.144,1.459,.108],hull)
  w.box([0,1.268,-5.637],[3.191,.15,.147],oiled)
  for(const y of [1.639,2.018])w.tube([-1.536,y,-5.586],[1.536,y,-5.586],.028,cream,7)
  for(let i=-1;i<=1;i++)w.tube([1.536*i,1.307,-5.586],[1.536*i,2.019,-5.586],.033,frame,7)
  w.beam([0,-.391,5.197],[0,1.819,5.628],.155,.167,rubber,X)
}

function windows(w,p,yaw,count,span,dy){
  const f=new Frame(w,p,yaw)
  const unit=span/count
  f.box([0,0,0],[span,dy+.126,.106],cream)
  for(let j=0;j<count;j++){
    const x=(j+.5-count*.5)*unit
    f.box([x,0,.059],[unit-.058,dy,.037],hull)
    f.box([x,0,.081],[unit-.129,dy-.092,.024],glazing)
    f.box([x,-dy*.505,.061],[unit-.033,.045,.132],oiled)
    f.box([x+.06,dy*.353,.094],[(unit-.133)*.76,.028,.012],cream)
  }
}
function cabin(w){
  w.box([0,1.693,-.046],[2.763,1.239,6.257],cream)
  w.box([0,1.423,-.066],[2.812,.116,6.319],hull)
  w.box([0,2.378,-.967],[2.667,1.278,5.021],hull)
  w.box([0,2.349,2.297],[2.825,.158,1.616],oiled)
  w.box([0,3.063,-.966],[2.983,.177,5.417],cream)
  w.box([0,3.169,-.966],[2.937,.066,5.399],red)
  w.box([0,2.951,.387],[2.662,.986,2.298],cream)
  w.box([0,3.538,.392],[2.971,.233,2.788],oiled)
  w.box([0,3.693,.392],[3.02,.077,2.837],cream)
  windows(w,[0,2.943,1.581],0,3,2.701,.925)
  windows(w,[0,2.433,-3.533],PI,4,2.62,.851)
  for(const s of [-1,1]){
    const angle=s*PI/2
    windows(w,[1.346*s,2.954,.39],angle,3,2.397,.947)
    windows(w,[1.351*s,2.457,-2.073],angle,4,2.656,.778)
    w.box([1.384*s,1.96,-.282],[.048,.095,5.637],oiled)
    for(let i=0;i<3;i++){
      const z=1.067+i*.676
      w.tube([1.368*s,1.672,z],[1.423*s,1.672,z],.17,copper,12,.167,true)
      w.tube([1.424*s,1.672,z],[1.437*s,1.672,z],.131,glazing,12,.131,true)
    }
    w.tube([1.08*s,3.683,1.337],[1.08*s,3.865,1.337],.124,s<0?red:green,9,.115,true)
    for(const z of [-2.738,-.38,1.405]){
      const p=plank(s,(z+5.6)/11.27)
      const [x,y,t]=p(1,0)
      w.cable([x,y+.67,t],[x+s*.161,y-.154,t],.035,.017,cream,8)
      w.tube([x+s*.146,y-.016,t],[x+s*.146,y-.595,t],.126,ochre,8,.116,true)
    }
    // Life ring lashed to each side of the cabin.
    for(let j=0;j<24;j++){
      const pt=i=>[s*1.557,2.243+.358*Math.sin(i*TAU/24),-2.49+.358*Math.cos(i*TAU/24)]
      w.tube(pt(j),pt(j+1),.092,j%6<2?cream:strake,7)
    }
    w.tube([s*1.116,1.101,-5.123],[s*1.116,3.072,-3.762],.048,frame)
    w.box([s*.959,1.389,-4.698],[.638,.487,1.269],oiled)
    w.box([s*.959,1.648,-4.698],[.69,.068,1.273],cream)
  }
  w.tube([0,3.14,-2.443],[0,4.377,-2.714],.371,hull,16,.317,true)
  w.tube([0,4.027,-2.625],[0,4.202,-2.671],.347,cream,16)
  w.tube([0,4.273,-2.692],[0,4.433,-2.736],.363,dark,16,.406,true)
  w.tube([0,3.674,.749],[0,5.883,.614],.089,cream,10,.047,true)
  w.tube([0,5.856,.617],[0,6.024,.607],.092,lens(),8,.06,true)
  w.box([0,5.179,.651],[2.001,.087,.105],oiled)
  for(const s of [-1,1]){
    w.cable([s*.966,5.179,.651],[s*1.184,3.266,-3.084],.152,.012,tar)
    w.cable([0,5.816,.613],[s*.784,3.659,1.523],.08,.014,steel)
    w.tube([s*.546,3.864,1.741],[s*.546,3.864,1.918],.162,tar,12,.173,true)
    w.tube([s*.546,3.864,1.918],[s*.546,3.864,1.934],.136,lens(),12,.132,true)
  }
  w.tube([0,1.319,4.891],[0,2.586,4.891],.048,steel,8)
  w.cable([0,5.78,.623],[0,2.564,4.891],.069,.014,tar)
  w.tube([0,1.279,-5.484],[0,4.214,-6.131],.04,steel,7)
  w.face([0,4.201,-6.128],[0,3.618,-5.992],[.171,3.476,-6.992],[.138,4.031,-7.119],strake)
}

// The empty launch beyond the wall returns when the tin replica is taken.
export function launch(){
  const w=new District()
  sides(w)
  cabin(w)
  return w.finish()
}
