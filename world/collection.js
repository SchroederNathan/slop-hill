// The measuring bench, listening log and cartons of recordings were left
// behind on the last supply crossing. All dimensions are local to the shed.
import {exhibits,history,logbook} from './north-bank.js'
import {Frame} from './frame.js'
import {Y,X,Z,add,PI,M,mat,steel,tar,random,finishes} from './build.js'
import {furniture,chart,board,green,letter,mug,red,dark,cream,label,litter,sheet,lamp} from './objects.js'
import {brass} from './postal.js'
import {lens} from './receivers.js'
import {turn} from './form.js'
import {coil,reel} from './seamanship.js'
import {drape,bed,turf} from './reclamation.js'

const sides=[-1,1]
const copper=mat('rust',0x835737,.42)
const ply=mat('wood',0x805a3f,1.644)
const enamel={...mat('iron',0x244b49,.418),layer:finishes.TIN}
const pale={...mat('grime',0xbabab3,.324),layer:finishes.NICKEL}
const yellow=mat('grime',0xd69c3f,.786)
const flex=mat('grime',0x322e29,.289)

export function worktop(f,w,h,d,colour=green){
  const x=w/2-.134,z=d/2-.117
  f.obstacle([0,h*.5,0],[w,h,d],M.wood)
  f.box([0,h-.056,0],[w,.112,d],ply,false,0,5)
  f.box([0,h-.128,0],[w-.073,.042,d-.048],colour)
  for(const s of sides){
    for(const u of sides){
      const p=x*s
      f.box([p,(h-.147)/2,z*u],[.097,h-.147,.118],colour)
      f.box([p,.056,z*u],[.146,.111,.149],tar)
      f.box([p,h-.225,z*u],[.126,.159,.142],steel)
    }
    f.box([x*s,.289,0],[.074,.113,2*z],colour)
    f.box([0,h-.209,z*s],[2*x,.127,.067],colour)
    f.box([0,h-.046,s*(d*.5+.002)],[w,.066,.011],M.wood)
  }
  f.box([0,.334,-z],[x*2,.116,.062],colour)
  f.detail(17,()=>{
    for(let s of sides)for(let i=0;i<=8;i++){
      const p=[w*(i/8-.5)*.963,h-.047,s*(d*.5+.007)]
      f.tube(p,add(p,Z,.005*s),.01,steel,7,.008,true)
    }
  })
}

function study(hall){
  const {origin,yaw,book}=exhibits[history],f=new Frame(hall,origin,yaw)
  worktop(f,3.06,.929,1.046,enamel)
  for(const s of sides){
    const x=s*1.216
    f.box([x,1.487,-.362],[.078,1.28,.098],tar)
    f.box([x,.96,-.36],[.175,.062,.134],brass)
    f.box([x,2.118,-.207],[.079,.089,.468],enamel)
  }
  f.box([0,2.109,-.051],[2.682,.108,.213],enamel)
  f.box([0,2.057,-.028],[2.567,.037,.118],lens())
  f.light([-.148,1.943,-.002],[.188,.163,.112],3.569)
  f.box([0,1.536,-.326],[2.844,1.033,.091],ply)
  f.box([0,1.548,-.266],[2.794,.954,.069],green)
  chart(f,[-.367,1.541,-.209],1.569,.854,'echoWhale')
  for(let j=0;j<4;j++){
    f.sign('echoForm'+j,[.656+.361*(j%2),1.741-.386*Math.floor(j/2),-.217+j*.002],
      .267,.364,0,'paper',0,[.082,-.033,-.112,.009][j])
  }
  f.sign('echoGate',[0,1.556,-.377],2.331,.549,PI)
  f.box([-.575,.957,.109],[1.214,.056,.592],tar)
  f.box([-.578,.99,.109],[1.181,.019,.556],ply)
  f.prop('bronze_whale_statue',[-.569,.999,.092],1.49,.489)
  f.prop('carved_wooden_plate',[.296,.931,.255],.40,.912)
  f.prop('food_apple_01',[.347,.956,.251],.211,.866)
  letter(f,history,book,-.139,'echoForm0')
  f.prop('metal_trash_can',[-1.952,.01,.092],.418,.873)
  f.prop('cardboard_box_01',[.193,0,.018],1.48,1.227)
  f.prop('cardboard_box_01',[.289,.415,.057],1.741,.962)
  const g=random(287)
  litter(f,[-.737,.009,.83],[1.362,.489],g,6)
  for(let i=0;i<2;i++)sheet(f,'press'+i,[-1.239,.932+.004*i,.279],g(-.719,-.307),.781)
}

// Waterproof transducers on long soundings cables. Store the ceramic
// capsules in ventilated copper cages above the yellow flotation collars.
function hydrophone(f,p,s){
  const a=new Frame(f,p)
  const sleeve=[[.081,.001],[.091,.021],[.091,.033],[.067,.041],[.059,.182],
    [.078,.227],[.084,.276],[.079,.323],[.047,.357],[.042,.531],[.027,.566],[.017,.577]]
  turn(a,[0,0,0],Y,sleeve.map(([r,h])=>[r*s,h*s]),(i,j)=>j<3?enamel:j<4?dark:j<8?yellow:brass,16)
  a.detail(25,()=>{
    for(let j=0;j<12;j++){
      const rad=j*PI/6
      const root=[.073*s*Math.cos(rad),.039*s,.073*s*Math.sin(rad)]
      a.tube(root,add(root,Y,.15*s),.004*s,copper,5)
    }
    for(let i=0;i<7;i++){
      const p=[0,(.371+.021*i)*s,0]
      a.tube(p,add(p,Y,.012*s),.047*s,flex,12)
    }
    for(let j=0;j<3;j++){
      const p=[0,(.068+j*.041)*s,0]
      a.tube(p,add(p,Y,.004*s),.077*s,copper,12)
    }
  })
  a.cable([0,.574*s,0],[-.212*s,.058*s,-.03*s],-.139*s,.008*s,flex,12)
}
function log(hall){
  const {origin,yaw,book}=exhibits[logbook],f=new Frame(hall,origin,yaw)
  worktop(f,4.973,.914,1.218)
  const g=random(21982)
  for(let i=0;i<4;i++)hydrophone(f,[1.239+i*.276,.915,-.286],g(.591,1.062))
  f.prop('vintage_spacecraft_instrument',[-1.209,.917,-.177],.136,1.609)
  f.prop('binoculars',[-1.251,.914,.254],1.18,1.083)
  f.prop('metal_toolbox',[-1.995,.914,-.237],.081,1.513)
  f.sign('echoTape',[-.246,.918,-.26],.689,.296,.139,'paper',-PI/2)
  letter(f,logbook,book,.057,'echoForm3')
  f.prop('vintage_radio_transceiver',[.534,.92,-.175],-.184,1.134)
  f.cable([.572,1.112,-.343],[1.621,.946,-.502],.086,.009,flex)
  f.tube([.452,1.327,-.292],[.372,1.931,-.558],.006,pale)
  f.tube([.371,1.929,-.557],[.311,2.415,-.797],.003,steel)
  mug(f,[.092,.914,.303])
  for(let j=0;j<8;j++)sheet(f,'echoForm'+(j%4),[.741+.039*j,.916+.003*j,.337],g(-.14,.4),.991)
  coil(f,[1.838,.908,.206],2.938,.613)
  f.prop('SchoolChair_01',[1.572,.005,1.024],2.498,1.017)
  f.obstacle([1.572,.426,1.024],[.52,.913,.602],M.wood,2.498)
  f.prop('folding_wooden_stool',[-1.67,0,.681],.263,1.037)
  f.prop('rubber_boots',[-1.351,.008,.339],-.411,1.127)
  f.prop('vintage_suitcase',[.47,.01,-.161],.112,1.136)
  f.prop('hand_truck',[2.851,.01,-.393],-.837)
  f.prop('cardboard_box_01',[2.711,.09,.062],-.474,1.13)
  lamp(f,[-.287,2.471,.103],.273,2.813,[.318,.226,.113])
  lamp(f,[1.594,2.518,.112],.243,2.784,null)
  f.beam([-2.618,5.285,.087],[2.566,5.285,.087],.06,.071,steel,Z)
  for(const s of sides)f.tube([s*1.893,5.284,.087],[s*1.893,7.513,.083],.011,tar)
  litter(f,[.572,.004,-1.112],[2.79,.893],g,12)
}


// Ring binders, overflowing catalogues and individual quarter-inch reels.
// Farther out retain the shelf carcass and the blocks of dark oxide cases.
function archives(hall){
  const f=new Frame(hall,[-11.651,0,-2.911],PI*.5)
  const g=random(167)
  const tints=[cream,label,red,dark,green,dark,cream,yellow,steel]
  for(let i=0;i<3;i++){
    const x=(i-1)*1.618
    f.obstacle([x,1.212,0],[1.628,2.418,.56],M.wood)
    f.box([x,1.204,-.21],[1.586,2.409,.063],ply,false,0,4)
    for(const s of sides)f.box([x+.779*s,1.209,.008],[.071,2.42,.54],ply)
    for(let j=0;j<=6;j++){
      const y=j*.386+.061
      f.box([x,y,0],[1.509,.044,.55],M.wood)
      f.box([x,y,.273],[1.561,.041,.039],green)
      if(j===6||j===4&&i===2)continue
      for(let k=0;k<5;k++){
        if(g()<.196)continue
        const px=x-.587+k*.285
        const h=g(.192,.31)
        const t=tints[Math.floor(g(0,tints.length))]
        if(h<.229){
          for(let s=0;s<4;s++){
            f.box([px+g(-.024,.035),y+.049+s*.055,.074],[.248,.053,.291],s%2?t:cream,false,g(-.044,.061))
          }
          continue
        }
        const qty=Math.floor(g(3,7))
        const step=.259/qty
        for(let s=0;s<qty;s++){
          const a=px+step*(s-qty*.5+.5)
          const b=g(.331,.369)
          f.box([a,y+.022+h*.5,.057],[step-.003,h,b],s!==1?t:dark)
          f.detail(16,()=>{
            const z=.059+b*.5
            f.box([a,y+h*.68,z],[step*.74,.059,.005],s===1||t===dark?cream:tar)
            f.box([a,y+.047,z],[step*.84,.011,.005],(k+s)%3?red:steel)
          })
        }
      }
    }
    for(let j=0;j<2;j++)f.prop('cardboard_box_01',[x+j*.611-.311,2.404,.041],1.49+g(-.076,.165),g(.89,1.11))
  }
  for(let i=0;i<3;i++)furniture(f,'drawer_cabinet',[2.993+i*1.162,.006,.052],.023)
  f.prop('wall_clock',[3.671,3.382,-.352],0,2.037)
  f.prop('life_jacket',[5.092,2.106,-.214],.181,1.12)
  lamp(f,[-.286,2.882,1.263],.243,2.359,[.209,.145,.061])
  f.box([0,5.238,1.262],[4.561,.05,.059],tar)
  for(const side of sides)f.tube([1.92*side,5.238,1.261],[1.92*side,7.146,1.261],.008,flex,5)
  furniture(f,'industrial_storage_cart',[-.902,.009,2.418],-.236,.971)
  f.prop('cardboard_box_01',[-.946,.274,2.529],-.341,1.361)
  f.prop('metal_tool_chest',[-1.443,.236,2.346],1.272,.828)
  f.prop('ladder_sectioned_01',[2.164,.011,.81],.118,1.236,0,-.153)
  furniture(f,'metal_tool_chest',[4.732,.01,.796],-.021,1.143)
  litter(f,[1.187,0,2.665],[1.274,1.852],g,17)
}

function rest(f){
  // Split seating on the dry side. The former central slipway leads to
  // the controls, without a single collision volume over either rail.
  for(let i=0;i<3;i++){
    const x=-6.66+2.841*i
    furniture(f,'painted_wooden_bench',[x,.001,-5.406],i===0?.331:.015,1.528)
    furniture(f,'painted_wooden_bench',[x,.001,-7.87],i===0?.316:-.047,1.549)
    if(i<2)f.prop('cardboard_box_01',[x+1.144,.018,-7.728],.651,.921)
  }
  f.prop('vintage_suitcase',[-.309,.007,-5.343],.138)
  f.prop('folding_wooden_stool',[-5.337,.011,-5.437],.44)
  f.prop('rubber_boots',[-3.041,.004,-4.592],.32,1.041)
  f.prop('can_rusted',[-3.411,.004,-4.442],.32,1.141)
  const floor=random(875)
  for(let i=0;i<12;i++){
    const x=floor(-8.385,.681),z=floor(-6.142,-2.654)
    f.prop(i%3===1?'dry_branches_medium_01':'bark_debris_01',[x,.013,z],floor(0,PI),floor(.842,1.738))
  }
  board(f,[8.361,2.221,-9.399],0,2.753,1.842)
  reel(f,[10.491,.01,-8.323],.174,1.11)
  coil(f,[10.289,0,-6.705],.767,1.177)
  f.prop('lifebuoy',[6.557,1.821,-9.411],0,1.077)
  f.prop('painted_wooden_cabinet_02',[-10.82,.004,-8.878],.163,1.113)
  f.obstacle([-10.82,1.393,-8.836],[1.041,2.839,.818],M.wood,.163)
  furniture(f,'steel_frame_shelves_01',[-9.583,0,-8.883],.056,1.14)
  f.prop('cardboard_box_01',[-9.568,.082,-8.889],1.446,1.202)
  f.prop('metal_jerrycan',[-9.827,.666,-8.862],.422)
  f.prop('metal_jerrycan',[-9.354,.664,-8.828],.336,.878)
  furniture(f,'painted_wooden_bench',[11.637,.016,1.969],-PI*.5,1.497)
  f.prop('vintage_oil_lamp',[11.708,.013,3.331],.145,.91)
}

function windward(f){
  const g=random(419)
  const off=new Frame(f,[-8.708,0,6.884],2.856)
  furniture(off,'wooden_crate_02',[.117,.014,.056],1.528,1.814)
  furniture(off,'barrel_03',[1.724,.017,-.382],.48)
  off.prop('plastic_crate_01',[-.446,.852,.088],-.278,1.25)
  off.prop('can_rusted',[.361,.842,.217],-.311)
  off.prop('vintage_oil_lamp',[.624,.844,-.165],-.21,.686)
  coil(off,[-.673,.009,1.191],1.401,1.161)
  for(let i=0;i<12;i++){
    const x=g(-11.631,-6.243)
    const p=[x,.016,g(1.219,6.23)]
    f.plant(i%2?'grass_bermuda_01':'fern_02',p,g(1.138,1.681),g(-PI,PI))
  }
  for(let i=0;i<3;i++){
    const p=[g(-11.638,-9.2),.013,g(4.62,7.218)]
    bed(f,p,[1.329,1.886],random(i*127+915),1.26)
  }
  const q=random(532)
  for(const [x,z] of [[-8.952,-1.422],[-10.916,-.932],[-7.716,-2.772],[-10.858,-6.944],
    [-1.694,7.888],[10.468,6.309],[8.131,5.713],[9.851,3.271],[-3.352,-8.321],[-5.758,-9.29],[8.394,-12.519]]){
    turf(f,[x,.001,z],1.222,24,q,true)
    f.plant('fern_02',[x,.012,z],q(.792,1.247),q(0,PI))
  }
  furniture(f,'utility_box_02',[11.662,.01,6.781],-PI/2,1.126)
  f.prop('power_box_01',[11.819,1.967,6.479],-PI/2,1.217)
  for(let i=0;i<3;i++){
    const z=6.293+.112*i
    f.tube([11.998,.51,z],[11.998,3.656,z],.027,steel,7)
    f.cable([11.999,3.624,z],[7.936,4.157,8.486],.908+i*.139,.016,flex)
  }
  furniture(f,'metal_office_desk',[8.334,0,7.661],PI-.029)
  f.prop('boombox',[8.184,.791,7.926],PI-.36,.863)
  f.prop('portable_searchlight',[7.543,.792,7.538],PI-.241)
  f.prop('SchoolChair_01',[8.824,.003,6.614],.671)
  f.prop('SchoolChair_01',[7.489,.011,6.296],.308,1,-PI/2)
  // Entries on either side of the span still carry the old lifting chains.
  for(const x of [.459,5.999]){
    f.tube([x,.014,8.289],[x,4.612,8.289],.071,steel,9)
    f.cable([x,4.363,8.29],[x+.173,1.178,8.343],.743,.024,tar)
    f.tube([x,1.317,8.309],[x,1.541,8.309],.099,green,9)
  }
  f.cable([-.811,4.614,8.433],[-7.271,3.797,8.397],1.233,.016,tar)
  const leaves=random(379)
  drape(f,[-8.993,6.427,3.994],.11,3.886,5.166,leaves)
  drape(f,[8.646,7.104,4.196],.201,3.249,3.824,leaves)
  drape(f,[-11.987,4.326,5.492],PI/2,2.803,3.01,leaves)
}

export function collection(f){
  study(f)
  log(f)
  archives(f)
  rest(f)
  windward(f)
}
