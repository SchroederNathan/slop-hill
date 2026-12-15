import {busPoint,platform,frontExit,rearExit} from '../world/omnibus.js'
import {houses,postPoint,stepsTo} from '../world/postal.js'
import {shorePoint,mezz} from '../world/depot.js'
import {airPoint,floor,door as ramp} from '../world/flight.js'
import {atCorner,landing,towerAt} from '../world/peal.js'
import {parishPoint} from '../world/parish.js'
import {mainTrail,loop,fork,groundPoint} from '../world/parkland.js'
import {pierPoint} from '../world/midway.js'
import {stationY,landingX,terminalX,stepsFoot} from '../world/viaduct.js'
import {tread,count,isle,turn} from '../world/point.js'
import {start} from '../app/simulation.js'
import {shipOrigin,heading} from '../world/ship.js'
import {plus,rot} from '../world/build.js'
import {stairX,trackHeight,boarding,gangEnd} from '../world/access.js'

const deck=(x,z,y=11.04)=>plus(shipOrigin,rot([x,y,z],heading))
const via=[stairX,trackHeight,4.57]
const track=[boarding[0],trackHeight,3.61]
const bridge=[
  deck(-6.517,-28),deck(-6.517,-46.81),deck(-6.517,-54.48,14.5455),
  deck(-6.517,-62.11,17.6905),deck(-8.878,-62.137,17.6905),deck(-8.872,-72.115,17.6905),
  deck(-6.91,-72.115,17.6905),deck(0,-70,17.6905),deck(0,-66,17.6905)
]
const door=[10.463,.15,15.897]
const egress=[7.75,0,9.782]
const clinic=[33.568,0,-7.89]
const signalman=[-32.182,7.787,3.366]
const mainRoute=[start.slice(0,3),[.086,0,21.38],[3.38,0,16.296],door,[14.86,.152,15.897],0,
  door,egress,[7.82,0,-.74],[34.275,0,-.8],[34.38,0,-6.3],clinic,[33.571,.152,-11.64],1,clinic,
  [34.38,0,-6.35],[34.29,0,-.79],[7.82,0,-.74],egress,[4.819,0,15.841],[.524,0,16.358],
  [-.28,0,27.116],[-6.86,0,28.65],[-9.8,.15,24.026],[stairX,0,24.63],via,track,signalman,2,track,boarding,gangEnd,
  ...bridge,3,deck(-2.097,-66,17.69),4]
const spiral=Array.from({length:Math.ceil((count+turn-14)/3)},(_,i)=>tread(i*3))
const stairs=[[88,.13,-150.565],[76,.13,-150.565],[65.7,isle[1],-150.565],[58.47,isle[1],-150.469]]
const stationPath=s=>[[landingX(s),0,stepsFoot-2.033],[landingX(s),stationY,-2.667],
  [terminalX(s)+9.53*s,stationY,-2.628]]
const highPath=[[-117.85,0,-22.449],[-117.85,2.58,-32],[-89.1,2.58,-32],[-89.1,5.16,-42.644],
  [-89.1,5.16,-57.13],[-89.1,2.58,-71.337],[-89.1,0,-79.274]]
const overpass=[[-53.741,0,121.104],[-49.15,.091,121.078],[-20.398,6.569,121.042],[35.12,6.569,121.009],
  [38.575,6.45,121.008],[69.542,0,121.09],[78.591,0,121.145]]
const climb=[[0,0,-6.918],[0,.178,-2.657],...Array.from({length:15},(_,i)=>atCorner(i)),[2.641,landing,.161],[1.889,landing,-.389]]
  .map(p=>parishPoint(plus(towerAt,p)))
const gallery=[[0,0,15.642],[0,0,8.918],[-13.69,0,8.81],[-13.704,0,7.684],[-13.716,mezz,-2.314],
  [-13.688,mezz,-8.36],[7.136,mezz,-8.374],[10.512,mezz,-8.357],[11.747,mezz,-7.136]].map(shorePoint)
const boardingFlight=[[-5.846,0,ramp],[-4.623,0,ramp],[-.538,floor,ramp],[.052,floor,ramp],[.027,floor,1.101]].map(airPoint)
const throughBus=[[2.613,0,frontExit],[1.922,0,frontExit],[.094,platform,frontExit],
  [.036,platform,3.037],[0,platform,-.365],[.044,platform,rearExit],[2.628,0,rearExit]].map(busPoint)
export const routes={
  busCall:[throughBus.at(-1),throughBus.at(-2),busPoint([.011,platform,-.597]),37],
  busPaper:[...throughBus.slice(0,3),busPoint([.061,platform,4.141]),36],
  boardingBus:throughBus,
  leavingBus:throughBus.slice().reverse(),
  airmail:[...boardingFlight,30,airPoint([.118,floor,-.392]),31],
  ...Object.fromEntries(houses.map(h=>['home'+h.id,[postPoint(h,0,5.239),postPoint(h,0,3.636),stepsTo(h),postPoint(h,0,4.416)]])),
  disembark:boardingFlight.slice().reverse(),
  herring:[[-130,0,36.189],[-130,0,42.283],[-130,0,46.049],[-133.316,.117,46.048],28],
  market:[[-130,0,66.414],[-130,0,57.294],[-130,0,42.213],[-130,0,37.359]],
  conveyor:[...[[0,0,15.6],[0,0,8.738],[4.077,0,7.927]].map(shorePoint),27],
  lostProperty:[...gallery,25],
  leftLuggage:[...gallery].reverse(),
  coldStore:[[22,0,1.884],[15,0,1.801],[0,0,1.793],[0,0,11.212],[0,0,13.901]].map(shorePoint),
  chimes:[...climb,26],
  bellReturn:[...climb].reverse(),
  overpass,
  churchyard:[[-24.216,0,1.346],[-17.856,.136,1.348],[-15.723,.136,1.441],[-11.78,.136,1.381],
    [-11.384,.136,6.177],[-11.573,.136,16.783],[-10.547,.136,19.411],[-.139,.136,19.372],[-.074,0,23.377]].map(parishPoint),
  bellGate:[[-15.53,0,-26.343],[-15.53,.162,-19.262],[-15.52,.178,-15.531]].map(parishPoint),
  boats:[parishPoint([0,0,-24.276]),...[[0,.196,-16.417],[0,.196,-14.429],[-3.453,.196,-14.112]].map(parishPoint),24],
  parish:[[0,0,-24.273],[0,.193,-16.688],[0,.196,-13.768],[0,.196,-2.684],[0,.196,8.616]].map(parishPoint),
  tunnel:[[-.094,0,89.637],[-.209,0,115.694],[-.572,0,127.136],[-3.126,0,131.417],[-3.282,0,134.992],[-3.982,0,140.882],
    [-4.014,.089,144.473],[-3.892,.089,149.212],[-3.784,.089,153.447]],
  highStreet:overpass.slice().reverse(),
  midway:[[135.403,0,-73.95],[135.13,.139,-84.195],[134.48,.139,-94.442],pierPoint([0,0,9.074]),pierPoint([0,.398,2.941]),21],
  boardwalk:[[135.403,0,-73.95],[135.13,.139,-84.195],[124.779,.139,-82.8],[120.716,.139,-85.866],[116.027,.139,-86.478],[114.615,.139,-87.044],[112.465,.139,-90.428],
    [106.729,.139,-98.739],[106.72,.139,-113.673],[126.498,.139,-113.397]],
  elevator:[[128.803,0,-16.071],[128.803,0,-22.827],[128.803,3.229,-32.824],[125.254,3.229,-32.81],[122.91,3.229,-32.835],22],
  flourLane:[[134.438,0,-14.569],[134.394,0,-40.487],[135.151,0,-44.713],[135.18,0,-71.639],[135.18,0,-80.979]],
  greenway:mainTrail.map(groundPoint),
  sunday:[...mainTrail.map(groundPoint),[-109,4.276,100.151],[-109,4.276,123.125],...fork.map(groundPoint)],
  garden:[[-109,4.276,96.315],[-109,4.276,99.938],[-112.877,4.276,99.907],23],
  loop:[...loop].map(groundPoint),
  descent:fork.map(groundPoint),
  containers:highPath,
  wharfToStation:highPath.slice().reverse(),
  westYard:[...stationPath(-1),20,[-129.42,trackHeight,4.378],[-43.573,trackHeight,5.811],[-29.722,trackHeight,5.82],signalman,2],
  eastYard:[...stationPath(1),[131.01,trackHeight,4.442],[16.7,trackHeight,4.303]],
  keeper:[[88,0,-73.381],...stairs,...spiral,19],
  descend:[...spiral.slice().reverse(),...stairs.slice().reverse()],
  rescue:mainRoute,
  worksPassage:[[-40.733,0,11.709],[-40.826,0,17.859],[-44.286,0,19.308],[-46.587,0,22.516],[-46.571,0,30.134]],
  ironworks:[[-40.633,0,11.686],[-40.731,0,15.427],[-36.618,0,15.032],[-34.466,0,15.154],
    [-34.434,3.662,23.289],[-35.096,3.662,24.974],13],
  ferry:[[-2.8,0,-74.263],[-2.704,.055,-84.842],[-3.148,.057,-104.581]],
  seawall:[[88,0,-72.609],[88,.13,-121.5],[.121,.177,-121.5]],
  breakwater:[[-98,0,-74.389],[-98,.131,-121.5],[-34,.177,-121.5]],
  bakery:[[38.13,0,9.067],[38.048,.152,13.488],[37.365,.152,14.658],12],
  radio:[[10.89,0,-20.461],[14.912,.152,-20.549],[17.223,.152,-21.554],11,[17.233,.152,-19.721],15],
  cinema:[[-32.47,0,45.18],[-32.36,.152,49.425],[-29.846,.152,50.971],9,
    [-31.588,.152,53.324],[-33.659,.152,53.324],14,[-33.74,.152,54.286],
    [-35.04,.152,54.276],[-35.69,.364,53.364],[-38.21,.662,53.375],[-46,.152,53.299]],
  stairs:[[stairX,.03,24.63],via],
  ramp:[track,boarding,gangEnd,deck(-6.517,-26)],
  bow:[deck(0,-26.82),deck(0,-17.24,12.62),10],
  pilothouse:bridge,
  return:[bridge.at(-1),...bridge.slice(0,-1).reverse(),gangEnd,boarding,track,via,[stairX,0,24.512]],
  street:[start.slice(0,3),[-6.86,0,28.65],[-9.8,.15,24.026],[stairX,0,24.63],via,track,boarding,gangEnd,...bridge],
}
