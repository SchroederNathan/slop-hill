import {M,mat,X,Y,Z,PI,TAU,tar,steel,add,scale,rot,plus,mix,sub,len,random} from './build.js'
import {Frame} from './frame.js'
import {frame,dark,rubber,red,letter} from './objects.js'
import {lens} from './receivers.js'
import {fabric} from './cloth.js'

const green=mat('plate',0x315a57,1.49)
const salt=mat('grime',0xc1c9bc,1.493)
const faded=mat('grime',0xc08839,.89)
const rope=mat('bark',0xeece97,.318)
const rust=mat('iron',0x8b4024,1.098)
const oiled=mat('grime',0x535951,.861)
const orange=mat('grime',0xc84722,.989)
const gold=mat('iron',0xc49256,.782)
const d=11.04,b=12.62,top=17.6905
export function mooring(w,p,yaw=0,s=1){
  const a=new Frame(w,p,yaw)
  a.box([0,.072,0],[1.289*s,.144,.456*s],green,true)
  for(const x of [-.354,.354]){
    const point=y=>[x*s,y*s,0]
    a.tube(point(.106),point(.631),.157*s,tar,12,.145*s,true)
    a.tube(point(.586),point(.689),.223*s,tar,12,.217*s,true)
    for(let i=0;i<4;i++){
      const q=[s*(x*1.56),.094,s*(i%2?-.161:.161)]
      q[0]-=Math.floor(i/2)*x*.812*s
      a.tube(q,add(q,Y,.079),.028*s,steel,6,.031*s,true)
    }
  }
}
export function coil(f,p,yaw=0,s=1,count=5){
  f.detail(27,()=>{
    const a=new Frame(f,p,yaw)
    let prev
    for(let j=0;j<=count*20;j++){
      const theta=j/20*TAU
      const radius=s*(.242+j*.002191)
      const q=[1.092*radius*Math.cos(theta),s*(.037+.008*Math.sin(2.62*theta)),radius*Math.sin(theta)]
      if(prev)a.tube(prev,q,.026*s,rope,5)
      prev=q
    }
    for(let j=1;j<=13;j++){
      const q=[s*(.41+.82*j/13),.033*s,s*(.106*Math.sin(j/4)+.019*j)]
      a.tube(prev,q,.028*s,rope,6)
      prev=q
    }
  })
}
export function reel(w,p,yaw,s=1,full=true){
  const f=new Frame(w,p,yaw)
  const pt=x=>[x*s,.773*s,0]
  f.box([0,.121*s,0],[2.006*s,.242*s,1.208*s],green,true)
  f.obstacle(pt(0),[1.798*s,1.217*s,1.046*s],steel)
  f.tube(pt(-1.064),pt(1.05),.207*s,steel,15,.202*s,true)
  for(const x of [-1,1]){
    f.box([x*.86*s,.471*s,0],[.146*s,.702*s,.631*s],rust)
    f.tube(pt(.717*x),pt(.647*x),.598*s,green,16,.611*s,true)
    f.tube(pt(.789*x),pt(.729*x),.366*s,red,12,.396*s,true)
    f.tube(pt(1.059*x),pt(.971*x),.25*s,tar,12,.268*s,true)
    f.tube(pt(1.101*x),pt(1.017*x),.1*s,steel,9,.118*s,true)
  }
  if(full){
    f.tube(pt(-.653),pt(.654),.469*s,rope,20,.466*s,true)
    f.detail(40,()=>{
      for(let i=0;i<17;i++){
        const x=i*.076-.64
        f.tube(pt(x),pt(x+.055),.485*s,rope,18)
      }
    })
  }
  for(let j=0;j<8;j++){
    const theta=j*PI/4
    for(const x of [-.774,.774]){
      const a=add(pt(x),[0,Math.cos(theta),Math.sin(theta)],s*.49)
      f.tube(a,add(a,X,-Math.sign(x)*.071*s),.034*s,steel,6,.04*s,true)
    }
  }
}
function vent(w,p,s=1,yaw=0){
  const f=new Frame(w,p,yaw)
  const y=1.466*s
  f.tube([0,0,0],[0,y,0],.263*s,salt,14,.236*s,true)
  f.tube([0,.036,0],[0,.195,0],.336*s,tar,11,.318*s,true)
  for(let j=0;j<5;j++){
    const arc=i=>[0,y+Math.sin(i*PI/10)*s*.341,(1-Math.cos(i*PI/10))*s*.341]
    f.tube(arc(j),arc(j+1),(.238+j*.015)*s,salt,14,(.257+j*.015)*s)
  }
  f.tube([0,y+.344*s,.287*s],[0,y+.344*s,.571*s],.296*s,salt,14,.406*s)
  f.tube([0,y+.344*s,.493*s],[0,y+.344*s,.599*s],.389*s,rust,14,.436*s,true)
  f.tube([0,y+.344*s,.599*s],[0,y+.344*s,.607*s],.374*s,dark,14,.377*s,true)
  f.obstacle([0,y*.571,0],[.533*s,y*1.14,.53*s],steel)
}
function hatch(w,p,width,length,yaw=0){
  const f=new Frame(w,p,yaw)
  f.box([0,.089,0],[width,.178,length],green,true,0,4)
  f.box([0,.201,0],[width+.051,.058,length+.036],frame)
  for(let j=0;j<6;j++){
    const x=width*(.41-.164*j)
    f.box([x,.231,0],[.038,.046,length*.917],steel)
  }
  for(const side of [-1,1])for(let j=0;j<3;j++){
    const q=[width*.504*side,.141,(j-1)*length*.377]
    f.tube(q,add(q,X,side*.077),.052,gold,6,.051,true)
    f.box(add(q,Y,.072),[.107,.131,.063],tar)
  }
}
export function handrail(w,p,q,h=1.104,m=salt,solid=true){
  const amount=Math.ceil(len(sub(q,p))/1.622)
  const toY=(v,k)=>add(v,Y,h*k)
  for(const k of [.419,.726,1])w.tube(toY(p,k),toY(q,k),k===1?.041:.022,m,6)
  for(let i=0;i<=amount;i++){
    const a=mix(p,q,i/amount)
    w.tube(a,toY(a,1.01),.039,m,7)
    w.tube(a,toY(a,.108),.059,steel,6)
  }
  const v=sub(q,p)
  if(solid)w.obstacle(toY(mix(p,q,.5),.506),[.073,h*1.031,len(v)],steel,Math.atan2(v[0],v[2]))
}
function foredeck(w){
  const box=new Frame(w,[1.092,b,-15.885],PI)
  box.box([0,.419,0],[1.725,.839,.864],green,true,0,6)
  box.box([0,.883,0],[1.847,.096,.943],M.boards,true,0,5)
  box.box([0,.24,.434],[1.652,.067,.071],tar)
  box.box([0,.704,.437],[1.688,.056,.096],steel)
  box.sign('soundings',[-.161,.935,-.014],1.134,.754,.074,'paper',-PI/2)
  box.prop('binoculars',[-.654,.942,-.069],.564,1.436)
  letter(box,10,[.391,.939,.079],-.147)
  box.prop('vintage_oil_lamp',[.704,.941,-.261],.991,.646)
  box.light([.668,1.274,-.157],[.042,.017,.004],1.891)
  for(const side of [-1,1]){
    reel(w,[side*2.281,b,-10.84],0,.893)
    reel(w,[side*4.948,b,-18.629],side*-.348,1.03,side===-1)
    hatch(w,[side*3.771,b,-21.235],2.362,1.528)
    vent(w,[side*6.714,b,-20.829],1.076,side*-.446)
    w.tube([side*2.254,b+.837,-10.724],[side*1.567,b+.06,-6.623],.058,rope,8)
    w.tube([side*1.557,b+.056,-6.642],[side*2.013,b+.468,-4.584],.058,rope,8)
    w.tube([side*2.013,b+.468,-4.584],[side*2.809,b+.751,-4.637],.264,tar,10,.319,true)
    w.tube([side*.848,b,-13.214],[side*.848,b+.693,-13.214],.278,oil,10,.213,true)
    w.beam([side*.848,b+.663,-13.223],[0,b+1.916,-12.01],.133,.115,steel)
    coil(w,[side*5.175,b,-13.688],.073*side,1.021)
    w.prop('lifebuoy',[side*5.328,13.141,-8.672],-side*1.13,1.1)
    w.prop('metal_jerrycan',[side*2.738,11.044,-23.998],.472,.96)
    w.box([1.556*side,11.938,-23.25],[.187,1.168,.164],steel)
    w.box([1.552*side,12.516,-23.268],[.241,.216,.261],lens())
  }
  w.box([0,b+.176,-12.234],[1.376,.352,1.288],green)
  w.tube([0,b+.351,-12],[0,b+.533,-12],.641,steel,15,.567,true)
  for(let j=0;j<27;j++){
    const y=b+.878+j*.346
    for(const x of [-.221,.221])w.tube([x,y,-11.62],[x,y+.374,-11.62],.023,tar,6)
    w.tube([-.214,y,-11.604],[.214,y,-11.604],.028,salt,6)
  }
}
const oil=mat('plate',0x263233,.838)
function afterdeck(w){
  for(const side of [-1,1]){
    const x=side*9.86
    handrail(w,[x,top,-77.258],[x,top,-60.745])
    handrail(w,[side*7.539,top,-60.735],[x,top,-60.735])
    for(const z of [-62.06,-68.513,-75.792]){
      w.prop('lifebuoy',[side*9.717,top+.343,z],-side*PI/2,1.014)
      w.prop('industrial_wall_lamp',[side*8.229,19.791,z< -73?-72.64:z],side*PI/2,1.237)
    }
    w.cable([side*9.902,top+1.058,-68.913],[side*9.95,top+1.161,-75.415],.24,.023,rope)
    w.cable([side*9.923,top+1.044,-68.913],[side*8.896,21.249,-68.019],.22,.037,tar)
    for(let i=0;i<9;i++){
      const z=-65.139-i*.662
      w.box([x*.937,top+.008,z],[.084,.016,.377],faded)
    }
    w.prop('life_jacket',[side*8.259,18.532,-69.7],side*PI/2,.927)
    vent(w,[side*6.381,d,-80.669],1.394,.59*side)
    reel(w,[side*4.492,d,-84.621],0,1.139)
    coil(w,[side*3.469,d,-82.727],.79,1.143)
    mooring(w,[side*4.153,d,-86.907])
    if(side===1)for(let i=0;i<8;i++){
      const h=d+1.+i*1.387
      w.tube([-.81,h,-81],[-.81,h+.128,-81],2.773-.056*i,tar,24,2.781-.056*i)
    }
    w.box([side*5.151,14.387,-61.153],[.151,6.348,.223],steel)
    w.prop('industrial_wall_lamp',[side*4.491,15.753,-61.071],0,1.374)
  }
  w.obstacle([-.81,17.121,-81],[4.278,12.221,4.417],red)
  handrail(w,[-9.87,top,-77.259],[9.87,top,-77.259])
  handrail(w,[-5.714,d,-87.947],[5.714,d,-87.947])
  w.box([0,18.714,-77.189],[3.044,.858,.071],green)
  w.sign('outer',[0,18.714,-77.149],2.92,.741)
  for(let j=0;j<28;j++){
    const y=d+1.349+.404*j
    w.tube([-1.167,y,-78.184],[-.447,y,-78.184],.028,steel,6)
  }
  for(const x of [-1.172,-.448])w.tube([x,d+.324,-78.184],[x,d+12.679,-78.184],.042,steel,6)
  w.sign('ship',[-1.057,18.742,-73.594],6.328,.947,PI,'paint')
  hatch(w,[3.216,d,-79.123],1.765,1.652)
}
export function gear(w){
  foredeck(w)
  afterdeck(w)
  for(const side of [-1,1]){
    const s=side*8.486
    for(const z of [-35.485,-43.314]){
      mooring(w,[s,d,z],PI/2,1.07)
      coil(w,[s,d,z+1.036],PI/2,1.161)
    }
    w.prop('lifebuoy',[side*9.819,d+.466,-38.93],-side*PI/2,1.271)
    w.box([side*7.972,d+.008,-39.227],[.133,.015,14.688],faded)
    w.box([side*5.19,d+.007,-38.096],[.146,.014,18.311],faded)
    for(let i=0;i<23;i++)w.box([side*4.897,d+.007,-29.481-i*.785],[.544,.014,.145],faded,false,side*.824)
    for(const z of [-49.671,-56.849]){
      vent(w,[side*8.796,d,z],1.258,side*-.493)
      for(let i=0;i<4;i++){
        const u=s+.448*side
        w.tube([u,d+.17+i*.173,z-2.824],[u,d+.17+i*.173,z+2.813],.062,steel,8)
      }
    }
    w.prop('utility_box_02',[side*4.763,d+.842,-60.373],0,1.35)
    w.prop('metal_jerrycan',[side*4.421,d,-59.271],.322,.939)
    w.prop('rusted_wheel_rim_01',[side*3.934,d,-59.421],1.907,1.17)
    w.box([side*5.208,13.661,-47.792],[.131,5.242,.124],salt,true)
    w.box([side*5.213,15.481,-47.779],[1.127,.774,.121],green)
    w.sign('whitearrow',[side*5.214,15.477,-47.701],.771,.37,0,'sign',0,PI/2)
    w.sign('shipway',[side*6.507,11.064,-45.921],2.067,.574,0,'sign',-PI/2)
    for(const y of [12.665,15.829])w.tube([side*8.903,y,-76.76],[side*8.903,y,-61.194],.067,tar)
    for(let j=0;j<8;j++){
      const p=[side*1.227,d+.041,-51.533-j*.833]
      w.box(p,[.993,.064,.588],blackPlate)
    }
    const x=side*3.114
    w.tube([x,d,-52.289],[x,15.418,-52.289],.496,salt,14,.377,true)
    w.tube([x,15.356,-52.291],[x,15.531,-52.289],.451,red,14,.463,true)
    w.obstacle([x,13.272,-52.288],[.797,4.456,.819],steel)
    w.beam([x,d,-54.576],[x,14.349,-52.286],.224,.298,steel,X)
    w.cable([x,15.537,-52.288],[side*5.211,16.28,-47.783],.822,.026,rubber)
  }
  handrail(w,[-9.825,11.04,-23.584],[-9.936,11.04,-24.753])
  handrail(w,[-10.062,11.04,-27.38],[-10.066,11.04,-31.03])
  hatch(w,[0,d,-47.832],3.061,3.952)
  w.box([0,16.283,-61.277],[5.362,.956,.386],green)
  w.sign('shipway',[0,16.296,-61.067],4.246,.835)
  w.prop('industrial_storage_cart',[2.897,d,-55.938],-.139,1.263)
  w.obstacle([2.897,d+.706,-55.938],[1.93,1.399,1.257],steel,-.139)
  w.prop('portable_generator',[-3.219,d,-56.211],-.54,1.288)
  if(!w.baking)fabric(w,[1.776,12.881,-56.426],[3.746,12.896,-56.747],
      [1.673,12.168,-55.257],[4.129,11.572,-55.528],0xad6f37,.197,.054,5)
}
const blackPlate=mat('plate',0x323833,.623)
