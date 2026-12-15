import {indoor} from './showcases.js'
import {surveyMarks} from './marks.js'
import {depot,centre} from './depot.js'
import {airframe} from './flight.js'
import {wings} from './spar.js'
import {cockpit} from './cockpit.js'
import {mailPost} from './shed.js'
import {exchange} from './exchange.js'
import {locker} from './postal.js'
import {stoops} from './stoops.js'
import {luggage} from './luggage.js'
import {sorting} from './sorting.js'
import {market} from './market.js'
import {parish} from './parish.js'
import {closing} from './portals.js'
import {highPass} from './highpass.js'
import {winterGarden} from './winter.js'
import {woodland} from './wood.js'
import {grainMill} from './grain.js'
import {pier} from './pier.js'
import {yard} from './yard.js'
import {gantries} from './gantry.js'
import {viaduct} from './viaduct.js'
import {avenues} from './avenues.js'
import {bluff} from './bluff.js'
import {glassyPoint} from './point.js'
import {echoRock} from './echo.js'
import {crossing} from './suspension.js'
import {wharf} from './wharf.js'
import {bakery} from './bakery.js'
import {station} from './station.js'
import {cinema} from './cinema.js'
import {lettering,wayfinding} from './lettering.js'
import {camp} from './camp.js'
import {damage} from './damage.js'
import {pharmacy} from './pharmacy.js'
import {clinic} from './clinic.js'
import {diner} from './diner.js'
import {receivers} from './receivers.js'
import {access} from './access.js'
import {stopCord} from './stop.js'
import {passengers} from './passengers.js'
import {omnibus} from './omnibus.js'
import {drifts} from './drifts.js'
import {gutters} from './gutters.js'
import {traffic} from './traffic.js'
import {wrecks} from './motor.js'
import {beacons} from './beacons.js'
import {reclaim} from './reclamation.js'
import {District} from './build.js'
import {vessel} from './ship.js'
import {terrain,streets} from './streets.js'
import {railway} from './rail.js'

export function build(bake=false){
  const w=new District(bake)
  for(const [x,y,z,r] of indoor)w.lookout([x,y,z],r)
  terrain(w)
  bluff(w)
  woodland(w)
  winterGarden(w)
  wharf(w)
  crossing(w)
  echoRock(w)
  pier(w)
  gantries(w)
  yard(w)
  grainMill(w)
  glassyPoint(w)
  vessel(w)
  railway(w)
  viaduct(w)
  access(w)
  const lots=streets(w)
  avenues(w)
  highPass(w)
  closing(w)
  parish(w)
  depot(w)
  luggage(w,centre)
  sorting(w)
  market(w)
  const aircraft=airframe(w)
  wings(aircraft)
  cockpit(aircraft)
  locker(aircraft)
  mailPost(w)
  stoops(w)
  exchange(w)
  receivers(w,lots)
  diner(lots.diner)
  clinic(lots.hospital)
  pharmacy(w,lots.pharmacy)
  cinema(w,lots.cinema)
  station(w,lots.radio)
  bakery(lots.bakery)
  reclaim(w,lots)
  wayfinding(w,lots)
  beacons(w)
  wrecks(w)
  traffic(w)
  const coach=omnibus(w)
  passengers(coach)
  stopCord(coach)
  damage(w)
  camp(w)
  gutters(w)
  drifts(w)
  surveyMarks(w)
  lettering(w)
  return w.finish()
}
