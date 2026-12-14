import {M,mat,PI,TAU,X,Y,Z,add,mix,rot,random,tar,steel} from './build.js'
import {Frame} from './frame.js'
import {fabric} from './cloth.js'
import {letter,mug,furniture,sheet,green,dark,red,cream} from './objects.js'
import {turf,bed} from './reclamation.js'
import {lens} from './receivers.js'

const twine=mat('boards',0xe5ca93,.347)
const oak=mat('boards',0xbb9b7c,.814)
function pole(w,p){
  const [x,h,z]=p
  const foot=[x,0,z]
  w.tube(foot,add(p,Y,.22),.055,oak,8,.036,true)
  w.obstacle([x,h*.5,z],[.104,h,.111],oak)
  for(let i=-1;i<=2;i++)w.tube(add(p,Y,i*.027),add(p,Y,i*.027+.026),.064,twine,8)
}
function lampString(w,a,b,count){
  let prev=a
  for(let i=1;i<=count;i++){
    const f=i/count,p=add(mix(a,b,f),Y,-Math.sin(PI*f)*.368)
    w.tube(prev,p,.009,tar,5)
    w.tube(p,add(p,Y,-.091),.021,dark,6)
    w.tube(add(p,Y,-.084),add(p,Y,-.152),.024,i%3===1?cream:lens(),8,.045,true)
    w.tube(add(p,Y,-.152),add(p,Y,-.183),.045,i%3===1?cream:lens(),8,.022,true)
    prev=p
  }
}

function shelter(w){
  const a=[-7.295,1.81,20.659],b=[-7.296,1.97,25.813]
  const c=[-4.93,2.813,20.193],d=[-4.848,2.661,26.121]
  for(const p of [a,b,c,d])pole(w,p)
  const colour=0x488b92
  fabric(w,a,b,c,d,colour,.22,.039,6)
  fabric(w,a,b,[-7.316,.158,20.647],[-7.294,.143,25.847],0x68817b,.123,.082)
  w.obstacle([-7.26,.916,23.153],[.094,1.699,5.161],green)
  for(const [p,q] of [[a,c],[b,d]])w.cable(p,q,.089,.017,twine)
  lampString(w,add(c,Y,-.092),add(d,Y,-.11),12)
  w.light([-5.596,1.942,24.136],[.481,.232,.098],4.445)
  w.light([-5.156,2.285,21.25],[.286,.173,.073],3.916)
  w.cable(c,[-5.092,.04,19.149],.075,.014,twine)
  w.cable(d,[-5.6,.15,27.649],.069,.015,twine)
  for(const z of [25.422,21.153])w.tube([-7.11,.022,z],[-5.968,1.351,z],.022,tar)
  w.prop('life_jacket',[-7.001,.738,21.237],1.326,.853,-.07,-.04)
  furniture(w,'painted_wooden_bench',[-6.352,.022,23.634],PI*.5,1.29)
  furniture(w,'wooden_crate_02',[-6.603,0,25.126],.18,1.02)
  w.prop('vintage_suitcase',[-6.531,.47,25.139],1.457,.91)
  w.prop('rubber_boots',[-6.291,.007,22.509],1.249,1.1)
  w.prop('vintage_oil_lamp',[-5.976,.002,25.483],-1.17,.723)
  w.prop('can_rusted',[-6.033,.029,24.464],.099,1.21)
  w.prop('metal_jerrycan',[-6.559,.016,21.458],.9725,1.157)
  furniture(w,'portable_generator',[-5.417,0,20.781],2.28,.914)
  w.cable([-5.286,.366,20.678],[-4.93,2.738,20.19],.312,.016,tar)
  w.sign('lost',[-4.786,1.582,26.185],.343,.469,.751,'paper',0,-.082)
}

function table(w){
  const f=new Frame(w,[-2.703,0,24.139],1.078)
  furniture(f,'wooden_crate_02',[0,0,0],PI*.5,1.162)
  const y=.548
  for(let i=0;i<3;i++)f.box([0,y,.19*i-.19],[1.454,.042,.187],i===1?M.boards:oak)
  letter(f,6,[-.148,y+.021,.014],-.13)
  f.tube([-.57,.051,-.196],[-.57,1.312,-.196],.023,steel,6)
  f.tube([-.57,1.312,-.196],[-.296,1.414,-.026],.019,tar,6)
  f.tube([-.296,1.415,-.026],[-.296,1.295,-.026],.036,green,10,.099)
  f.tube([-.296,1.292,-.026],[-.296,1.312,-.026],.09,lens(),9,.077,true)
  f.light([-.292,1.207,-.013],[.117,.087,.044],1.982)
  mug(f,[.155,.571,.074],cream)
  f.prop('can_rusted',[.241,.569,-.098],1.144,1.245)
  f.prop('can_rusted',[.415,.569,-.127],.71,1.091)
  f.prop('portable_searchlight',[-.527,.568,-.061],-.883,.889)
  f.prop('plastic_crate_01',[.846,0,-.088],.48,1.35)
  f.prop('metal_jerrycan',[.768,0,.098],2.307,.96)
  sheet(f,'press1',[-.819,.005,.16],1.26,1.387)
}
export function camp(w){
  shelter(w)
  table(w)
  furniture(w,'covered_car',[-5.713,0,17.846],-.197,1.028)
  furniture(w,'wooden_crate_02',[-4.543,0,19.538],-.24,1.155)
  w.prop('cardboard_box_01',[-4.585,.52,19.613],1.172,1.3)
  w.prop('life_jacket',[-5.49,.217,18.646],1.155,.841)
  w.prop('trashbag',[-3.992,0,19.714],.315,.927)
  w.prop('trashbag',[-4.374,0,20.37],2.714,1.135)
  w.prop('SchoolChair_01',[-4.321,0,21.597],.474,.948)
  w.prop('can_rusted',[-4.517,.005,22.717],-.037,1.497)
  w.prop('metal_tool_chest',[-4.67,.014,25.272],.563,.778)
  w.prop('metal_jerrycan',[-4.04,.007,25.161],.35,.868)
  const r=random(222)
  for(let i=0;i<27;i++){
    const p=[r(-5.517,-4.974),r(.021,.189),r(21.66,22.467)]
    const q=add(p,rot(X,r(-.326,.591)),r(.238,.78))
    w.tube(p,q,r(.017,.067),M.bark,7,.035,true)
  }
  for(let i=0;i<8;i++){
    const p=[r(-3.81,-3.103),.014,r(25.018,26.323)]
    w.prop('can_rusted',p,r(-1.337,1.42),r(.593,.928))
  }
  for(const [x,z] of [[-6.22,19.574],[-6.91,25.916],[-4.61,25.913],[-2.527,22.404]]){
    turf(w,[x,.016,z],.531,12,r)
  }
}
