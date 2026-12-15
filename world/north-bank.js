import {plus,rot} from './build.js'

export const echoOrigin=[-137.45,2.59,-148.2]
export const history=43,reelDeck=44,logbook=45
export const exhibits={
  [history]:{origin:[-3.157,0,3.214],yaw:.312,book:[.908,.929,.257]},
  [reelDeck]:{origin:[3.2,0,-11.373],yaw:0,book:[0,1.171,.183]},
  [logbook]:{origin:[8.371,0,-3.391],yaw:-.551,book:[-.389,.914,.231]},
}
export const atExhibit=(id,p)=>plus(plus(echoOrigin,exhibits[id].origin),rot(p,exhibits[id].yaw))
export const gallery=Object.fromEntries([history,reelDeck,logbook].map(id=>[id,atExhibit(id,[exhibits[id].book[0],0,1.361])]))
