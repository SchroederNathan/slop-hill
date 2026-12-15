// The three middle bays at Wexler's have a single open shop floor. A
// dogleg at the back kept stray light from reaching the developing trays.
import {M,mat,glass,PI,X,steel,random,finishes} from './build.js'
import {Frame} from './frame.js'
import {laboratory,supplies} from './darkroom.js'
import {showroom,windowStock} from './cameras.js'
import {cream,red,chart,wallLamp,lamp,furniture,mug,litter,letter} from './objects.js'
import {brass} from './postal.js'
import {fabric} from './cloth.js'
import {studio,tray,latent} from './exposures.js'

const oak=mat('wood',0x995e38,1.24),dark=mat('boards',0x764935,1.316)
const teal=mat('grime',0x37615e,1.419),soot=mat('pitch',0x2a2d2b,1.11)
const plaster=mat('stucco',0xb2a391,2.36),wash=mat('paint',0x7e8676,2.19)
const burgundy=mat('grime',0x742622,.728)
const floor=.152,half=5.6343
const sides=[-1,1]
const divide=-7.626
const trunk=['proofbow','proofsteeple','proofgulls','proofplane']

// Leave the two flanking tenements intact. The ceiling, rear wall and
// original pier widths meet the brickwork on the other three façades.
export function photographicRooms(world,f,width,depth,m){
  const wing=width*.5-half
  for(const s of sides)f.box([s*(half+wing*.5),2.195,0],[wing,4.39,depth],m,true)
  const shop=new Frame(f,[0,0,depth*.5])
  shop.box([0,2.195,-depth+.226],[2*half,4.39,.452],m,true)
  world.rooms.push({name:'studio',p:f.at([0,2.217,0]),yaw:f.yaw,half:[half,2.247,depth*.5]})
  shop.box([0,floor*.5,-3.819],[2*half,floor,7.638],M.wood,true,0,7)
  shop.box([0,floor*.5,-11.509],[2*half,floor,7.742],M.cobbles,true,0,6)
  shop.rect([-half,4.318,-depth],X.map(a=>a*2*half),[0,0,depth],plaster,4)
  for(const s of sides){
    const side=new Frame(shop,[s*half,0,-7.51],-s*PI*.5)
    side.box([0,1.987,.034],[14.946,4.74,.069],s<0?plaster:wash,false,0,5)
    side.box([0,.626,.091],[14.917,1.057,.06],dark,false,0,4)
    for(const h of [.264,1.07,1.182,4.106])side.box([0,h,.136],[14.96,.079,.105],oak)
    for(let i=-9;i<=9;i++)side.box([i*.764,.683,.147],[.079,.813,.059],oak)
  }
  shop.box([0,2.234,-14.895],[11.093,4.28,.143],wash,false,0,5)
  for(const z of [-1.642,-5.871,-9.425,-12.944]){
    shop.box([0,4.199,z],[11.131,.295,.228],dark)
    shop.box([0,4.018,z],[11.13,.071,.274],oak)
    for(const s of sides)shop.beam([s*5.437,3.519,z],[s*4.831,4.117,z],.163,.187,dark)
  }
  for(const [x,width] of [[-1.764,7.746],[4.93,1.426]]){
    shop.box([x,2.186,divide],[width,4.372,.193],wash,true,0,6)
    shop.box([x,.751,divide+.103],[width,1.501,.07],dark)
    for(const y of [.259,1.426,1.539,3.946])shop.box([x,y,divide+.157],[width,.092,.118],oak)
  }
  shop.box([3.161,3.573,divide],[2.108,1.669,.193],wash,true,0,5)
  shop.box([3.17,2.706,divide],[2.303,.157,.327],teal)
  for(const x of [2.099,4.198])shop.box([x,1.43,divide],[.157,2.866,.327],teal)
  chart(shop,[3.161,3.184,divide+.132],1.854,.577,'darkroom')
  // The gap in the blackout blind opens toward the left.
  shop.box([3.13,2.174,-9.674],[4.975,4.348,.168],soot,true,0,4)
  if(!world.baking)shop.detail(38,()=>{
    fabric(shop,[.683,3.878,-9.551],[5.452,3.878,-9.551],[.809,.282,-9.312],[5.509,.196,-9.421],0x59191a,.092,.083,14)
  })
  shop.box([3.044,.164,-8.569],[2.837,.019,1.789],burgundy)
  shop.light([3.318,2.422,-8.035],[.39,.042,.013],2.712)
  shop.box([3.136,2.637,-7.835],[.964,.076,.125],red)
  frontRoom(shop)
  backRoom(shop)
}

function entrance(f,pane){
  f.box([0,3.894,-.032],[11.301,.956,.331],teal,true)
  f.box([0,3.358,.004],[11.28,.129,.412],oak)
  f.box([0,3.281,.226],[11.277,.041,.08],brass)
  f.box([0,.079,.06],[2.155,.164,.432],M.stone,true)
  f.box([0,3.012,-.041],[2.231,.601,.144],teal)
  f.sign('wexler',[0,3.003,.036],1.916,.512)
  f.box([0,.174,-.579],[1.852,.027,1.123],burgundy)
  for(const s of sides){
    f.box([s*1.058,1.811,-.017],[.141,3.564,.429],teal,true)
    f.box([s*1.043,1.473,.198],[.112,2.576,.042],dark)
    f.box([s*1.068,1.472,.229],[.031,2.597,.028],brass)
    for(const y of [.241,2.524])f.box([s*1.047,y,.243],[.187,.156,.046],brass)
    f.box([s*.483,2.71,.021],[.873,.042,.216],oak)
    const x=s*3.336
    f.box([x,.475,.012],[4.427,.954,.348],teal,true)
    f.box([x,.918,.195],[4.48,.124,.21],dark)
    f.box([x,.993,.218],[4.51,.045,.233],brass)
    f.box([x,.854,-.601],[4.279,.143,1.082],oak,true)
    f.obstacle([x,2.089,.03],[4.419,2.277,.149],teal)
    for(let i=-1;i<=1;i++){
      const a=x+1.428*i
      f.box([a,.561,.193],[1.207,.448,.094],dark)
      f.box([a,.561,.244],[1.118,.363,.039],teal)
      f.box([a,2.879,.078],[1.478,.083,.162],oak)
      f.box([a+.709,2.183,.073],[.073,2.42,.148],teal)
      f.box([a+.713,2.099,.149],[.034,2.211,.032],brass)
      f.rect([a-.685,1.012,.072],[1.368,0,0],[0,1.824,0],pane)
      f.rect([a-.685,2.893,.078],[1.367,0,0],[0,.417,0],pane)
    }
    for(const k of sides)f.box([x+2.175*k,2.148,-.014],[.129,2.418,.313],teal)
    const c=new Frame(f,[x-s*1.19,1.737,-.273],s*.163)
    chart(c,[0,0,0],.846,1.079,s>0?'hour':'lenses')
    c.sign(s>0?'lenses':'hour',[0,0,-.036],.853,1.091,PI,'paper')
    for(const k of sides)c.tube([k*.334,.521,0],[k*.334,1.638,0],.006,brass,6)
    f.box([x+s*.388,1.093,-.632],[1.365,.341,.704],dark)
    chart(f,[x+s*.399,1.596,-.868],.82,.637,s>0?trunk[0]:trunk[3],-s*.094)
  }
  // The door has been pinned open against the left-hand display.
  const door=new Frame(f,[-.984,0,-.075],1.693)
  for(const x of [.042,1.607])door.box([x,1.394,0],[.103,2.44,.077],oak)
  for(const y of [.263,1.086,2.568])door.box([.827,y,0],[1.661,.136,.077],dark)
  door.box([.806,.669,0],[1.563,.799,.055],teal)
  door.rect([.074,1.113,0],[1.548,0,0],[0,1.411,0],pane)
  door.box([1.495,1.123,.085],[.137,.412,.047],brass)
  door.tube([1.474,1.23,.128],[1.474,.997,.13],.024,brass,10,.024,true)
  door.obstacle([.822,1.241,.0],[1.648,2.497,.084],dark)
  wallLamp(f,[1.183,2.349,.234],[.348,.204,.096])
}
export function displayWindows(f,lookout){
  entrance(f,{...glass,lookout})
  f.detail(26,()=>windowStock(f))
}

function frontRoom(f){
  // Sliding glass display, sunken plinth and a varnished counter edge.
  const counter=new Frame(f,[-.541,floor,-4.773])
  const span=4.588
  counter.box([0,.123,0],[span-.184,.244,.658],soot)
  counter.box([0,.288,0],[span,.181,.798],oak)
  counter.box([0,.597,-.359],[span,.654,.086],dark)
  counter.box([0,.923,0],[span+.101,.092,.887],oak,false,0,9)
  counter.obstacle([0,.471,0],[span,.955,.861],dark)
  for(const y of [.357,.887,.951])counter.box([0,y,.411],[span+.022,.032,.037],brass)
  for(let i=-2;i<=2;i++){
    const x=i*1.133
    counter.box([x,.63,0],[.057,.549,.788],oak)
    counter.box([x,.645,.386],[.069,.556,.053],dark)
    if(i<2)counter.rect([x,.343,.383],[1.112,0,0],[0,.564,0],{...glass,layer:finishes.DISPLAY})
  }
  showroom(f,counter)
  counter.prop('CashRegister_01',[-1.568,.973,-.048],PI-.036,1.071)
  counter.prop('vintage_oil_lamp',[1.714,.971,-.126],.136,.74)
  letter(counter,studio,[1.207,.972,.107],-.113,'glassine')
  mug(counter,[.729,.97,-.133],cream)
  lamp(f,[.622,2.431,-4.617],.301,1.872,[1.087,.634,.327])
  lamp(f,[-2.177,2.843,-3.926],.287,1.477,[.581,.418,.216])
  chart(f,[-.431,2.674,-7.404],3.067,.831,'wexler')
  wallLamp(f,[1.566,2.336,-7.406],[.396,.205,.127])
  furniture(f,'drawer_cabinet',[-4.673,floor,-7.102],.022)
  furniture(f,'SchoolChair_01',[-.21,floor,-6.601],.226,1.095)
  furniture(f,'painted_wooden_bench',[4.838,floor,-3.191],-PI*.5,1.316)
  f.prop('vintage_suitcase',[4.746,floor,-1.901],-.183,1.112)
  for(const s of sides)for(let i=0;i<3;i++){
    const z=-2.191-i*1.712
    chart(f,[s*5.463,2.187,z],1.162,.864,trunk[(i+(s>0?1:3))%4],-s*PI*.5)
  }
  wallLamp(new Frame(f,[5.483,0,-5.413],-PI*.5),[0,3.11,.089],[.362,.245,.142])
  litter(f,[1.453,.156,-2.835],[1.488,1.12],random(78219),19)
  litter(f,[-3.168,.155,-5.581],[1.217,1.18],random(2147),11)
}
function backRoom(f){
  // Wet bench along the rear wall. Leave the centre clear to see the last sheet.
  const bench=new Frame(f,[-.637,floor,-14.291])
  bench.box([0,.431,.074],[7.934,.862,.965],teal,true,0,5)
  bench.box([0,.924,.091],[8.015,.126,1.081],dark,false,0,8)
  bench.box([0,1.02,-.409],[7.937,.143,.078],oak)
  bench.box([0,.942,.642],[8.064,.059,.054],steel)
  for(let k=-4;k<=4;k++){
    const x=k*.866
    bench.box([x,.439,.566],[.81,.726,.057],dark)
    bench.box([x,.43,.599],[.692,.615,.049],teal)
    bench.box([x,.67,.651],[.196,.038,.069],brass)
  }
  laboratory(f,bench)
  bench.signal(tray,[.109,1.039,.206],latent+2**studio)
  f.prop('wall_clock',[1.703,2.57,-14.802],0,1.703)
  const shelf=new Frame(f,[4.989,floor,-11.327],-PI/2)
  supplies(shelf)
  furniture(shelf,'steel_frame_shelves_01',[0,0,0],.021,1.142)
  furniture(shelf,'painted_wooden_cabinet_02',[1.366,0,-.057],0)
  furniture(f,'industrial_storage_cart',[-3.926,floor,-9.016],.129)
  furniture(f,'wooden_crate_02',[-4.882,floor,-10.531],1.821)
  f.prop('cardboard_box_01',[-4.873,.669,-10.763],.591,1.201)
  f.prop('rubber_boots',[3.522,floor,-10.541],-.84,1.29)
  f.prop('industrial_wall_lamp',[-4.353,2.641,-7.834],PI,.942)
  litter(f,[-.48,floor+.005,-12.016],[2.384,1.034],random(4776),14)
  f.light([-.451,2.047,-13.624],[1.427,.095,.034],5.721)
  f.light([-3.706,2.527,-9.581],[.429,.041,.013],5.446)
  f.light([3.668,2.246,-11.068],[.433,.053,.021],4.756)
}
