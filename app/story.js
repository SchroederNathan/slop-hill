import {stairX,trackHeight,boarding,gangEnd} from '../world/access.js'
import {shipOrigin,heading} from '../world/ship.js'
import {rot,plus} from '../world/build.js'

export const receivers=['Last Stop Diner','St. Irene Clinic','Gull Line tram','Hesper bridge','Fog signal']
export const notes={
  24:['One boat each','St. Clair','Write their name on the inside, where the rain can’t get at it. Fold along the dotted line.\n\nWhen you hear they’re safe, take their boat down to the water. There were four hundred here yesterday morning. Look at all the room we’ve made.','Faye'],
  5:['The last order','Last Stop Diner','One grilled cheese, cut in triangles. Cup of coffee. Two slices of pie.\n\nThe little boy left his tin boat in the booth by the window. His mum says they’re only going out as far as the breakwater. Keep it safe until they get back.','June'],
  6:['Watch change','Quay Street','If the fire is still burning, you’re early.\n\nThere’s a voice on the old set in the diner. The clinic gets another piece of it and the tram operator says he hears a third. Nobody can make out the pilot channel.\n\nI’m going to check the water.','Eli'],
  7:['Night rounds','St. Irene Clinic','We counted nineteen dry beds on the roof. Brought the last blankets up in the elevator before the mains went.\n\nIf anyone comes over from the wall, don’t ask how long they’ve been out there. Just give them something warm.','Dr. Vale'],
  8:['Prescription ledger','Quay Pharmacy','Stopped taking money on the fourth morning. People bring eggs now, or matches, or news of a street we haven’t seen in years.\n\nToday someone brought a postcard of this shop, taken from the deck of a ship.','M.'],
  9:['Box office','The Orpheum','Sunday matinee cancelled. Anyone who bought a ticket can use the balcony until the tide turns.\n\nThe seats down front have been underwater so long that tiny silver fish live in the cup holders.','House manager'],
  10:['The new chart','Hesper forecastle','The buoy we left to port last night is sitting in the branches of an elm tree. It’s still ringing.\n\nI have spent thirty years making charts of this harbour and now the only one worth a damn is a street map.','First mate'],
  11:['Ears to the sea','Coast Radio','The masts carry voices farther in the cold. I’ve left a listening set on each side of the line. If you get a carrier, turn the dial slowly and wait for the two tones to agree.\n\nThe brass switch on the Hesper still has a charge.','Len'],
  12:['A loaf for the road','Cortland Bread','Take what you need. I’ve got one last batch going on the roof, in a stove made from the sign out front.\n\nIf you’re headed west, would you leave a loaf at the tram? The operator hasn’t been home all week.','Jo'],
  23:['A garden for Sunday','Winter Garden','We called her Sunday because that was the only day my mother had off. The two of us would stand under the great ribs and count the glass panes in the roof.\n\nToday I brought the seed up from the mill. We have enough to plant both aisles. It rains in here now.','Amos'],
  22:['The first green','North Grain','Bin Four has sprouted. I saw it when I went up to free the gate. A thousand little blades, all bending toward the same crack of light.\n\nPacked the good seed into flour sacks. Took it over to Windrow Park. Look for the glass roof.','Amos'],
  20:['Change here','West Yard station','I had three hundred one-way tickets in the drawer. The morning the trains stopped I punched a hole in each one.\n\nThere are that many people up here, and every single one of them is waiting to go home.','Marta, station clerk'],
  19:['One light in four','Glassy Point','My father could tell which ship was coming by the way the gulls lifted off the wall. The Hesper always made them rise in a little wave, from west to east.\n\nI still see them do it some mornings, even with her sitting halfway up Quay Street.','Agnes, keeper'],
  13:['Gull Iron Works','West yard','The wind has been lifting the rail right off the ties. We bolted down a gangway from the westbound line to the Hesper this morning.\n\nThe old hull sings like a tuning fork when someone walks across.','Nico'],
}
export const has=(bits,id)=>!!(bits&(1<<id))
export const heard=bits=>+has(bits,0)+has(bits,1)+has(bits,2)
export const rescued=bits=>has(bits,4)
export const noteCount=bits=>Object.keys(notes).filter(k=>has(bits,k)).length
export const objective=bits=>rescued(bits)?'Explore Morrow Quay':has(bits,3)?'Sound the foghorn twice':heard(bits)===3?'Reach the bridge of the Hesper':'Trace the distress call'
export const current=bits=>[0,1,2,3,4].find(id=>!has(bits,id))??-1
export function interaction(id,bits){
  if(id<0)return ''
  if(id===26)return 'Ring the parish bell'
  if(id===21)return 'Ride the Ferris wheel'
  if(id===14)return has(bits,14)?'Stop the film':'Start the projector'
  if(id===15)return has(bits,15)?'Shut down the beacon':'Start the beacon'
  if(id>4)return 'Read '+(notes[id]?.[0]??'note')
  if(id===4)return !has(bits,3)?'Check the fog signal':has(bits,16)&&!has(bits,4)?'Sound the second blast':'Sound the foghorn'
  if(id===3&&heard(bits)<3)return 'Check pilot channel'
  return has(bits,id)?'Replay transmission':'Tune receiver'
}
const deck=(x,y,z)=>plus(shipOrigin,rot([x,y,z],heading))
const guide={
  0:[[10.49,.15,15.89,'Diner entrance']],
  1:[[18.78,0,-1.81,'Under the rail line'],[33.63,0,-7.739,'Clinic entrance']],
  2:[[stairX,0,24.31,'Gull Line stairs'],[stairX,trackHeight,4.11,'Westbound track'],[-30.92,trackHeight,3.384,'Gull Line tram']],
  3:[[stairX,0,24.31,'Gull Line stairs'],[stairX,trackHeight,4.11,'Westbound track'],
      [...boarding,'Boarding plank'],[...gangEnd,'Main deck'],[...deck(-6.5,11.04,-46.76),'Bridge stairs'],
      [...deck(-6.5,17.69,-62.09),'Bridge deck'],[...deck(-8.888,17.69,-71.914),'Pilot house']],
}
// The bearing leads to a real entrance and changes floor at a stair landing.
// Nothing teleports the player or requires taking the suggested route.
export function destination(f,signals,selected=-1){
  const progress=f[12]
  const id=selected>=0&&!has(progress,selected)?selected:current(progress)
  if(id<0)return null
  const end=signals.find(s=>s[0]===id)
  if(!end)return null
  const [x,,z]=f,y=f[16]
  const dist=(p)=>Math.hypot(p[0]-x,p[2]-z)
  let at=null
  if(id===0&&x<10.091&&Math.hypot(x-10.49,z-15.89)>3.46)at=guide[0][0]
  if(id===1){
    if(z>7.82&&x<12.719)at=guide[1][0]
    else if(z> -7&&dist(guide[1][1])>3.91)at=guide[1][1]
  }
  if(id===2||id===3){
    const route=guide[id]
    if(y<7.154){
      if(Math.abs(x-stairX)<2.1&&z>6&&z<24.5)at=route[1]
      else at=route[0]
    }else if(id===2){
      if(x> -30.7)at=route[2]
    }else if(y<10.832){
      at=z<1.32&&x< -18.42?route[3]:route[2]
    }else if(y<17.36)at=y<11.44?route[4]:route[5]
    else if(dist(route[6])>2.41&&z> -46.31)at=route[6]
  }
  const [px,py,pz,title]=at||[end[1],end[2],end[3],receivers[id]]
  const a=Math.atan2(-(px-x),-(pz-z))-f[3]
  return {id,title,point:[px,py,pz],distance:Math.hypot(px-x,py-f[1],pz-z),
    angle:Math.atan2(Math.sin(a),Math.cos(a))}
}
