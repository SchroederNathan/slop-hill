import {gallery} from './north-bank.js'
import {prints} from './exposures.js'
import {busPoint,platform} from './omnibus.js'
import {caller} from './exchange.js'
import {airPoint,floor} from './flight.js'
import {houses,stepsTo} from './postal.js'

// Standing positions in front of each interaction. Their marker can be
// behind a counter, in a piece of machinery or above the walking surface.
export const approach={
  ...gallery,
  ...Object.fromEntries(prints.map(p=>[p.id,p.here])),
  0:[14.86,.152,15.897],
  1:[33.571,.152,-11.64],
  2:[-32.182,7.787,3.366],
  3:[-36.885,17.691,-47.832],
  4:[-38.529,17.69,-46.53],
  5:[13.12,.152,23.66],
  6:[-3.984,0,23.91],
  7:[35.88,.152,-11.922],
  8:[-18.65,.152,35.764],
  9:[-29.846,.152,50.971],
  10:[-6.606,12.62,-9.613],
  11:[17.223,.152,-21.554],
  12:[37.365,.152,14.658],
  13:[-35.096,3.662,24.974],
  14:[-33.659,.152,53.324],
  15:[17.233,.152,-19.721],
  17:[13.83,.152,23.638],
  18:[-3.685,.058,-96.391],
  19:[55.909,24.656,-150.09],
  20:[-129.34,7.617,-2.628],
  21:[127.639,.537,-98.084],
  22:[122.91,3.229,-32.835],
  23:[-112.877,4.276,99.907],
  24:[121.063,.196,101.489],
  25:[-118.253,4.278,15.364],
  27:[-125.923,0,30.427],
  28:[-133.316,.117,46.048],
  29:[-127.127,.117,63.177],
  26:[110.705,30.781,101.232],
  30:airPoint([.226,floor,1.137]),
  35:caller,
  38:[22.804,.152,95.774],
  42:[24,.152,105.431],
  37:busPoint([.011,platform,-.597]),
  36:busPoint([.061,platform,4.141]),
  31:airPoint([.118,floor,-.392]),
  ...Object.fromEntries(houses.map(h=>[h.id,stepsTo(h)])),
}
