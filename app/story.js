import {houses} from '../world/postal.js'
import {studio,tray,prints,picture} from '../world/exposures.js'

export const receivers=['Last Stop Diner','St. Irene Clinic','Gull Line tram','Hesper bridge','Fog signal']
export const notes={
  43:['The white comma','Echo Rock','For eleven years I knew her by the white comma on the underside of her tail. Then she went two seasons without a sighting. Last winter the children asked if the bones above their heads were hers.\n\nAt five thirty this morning I heard the five notes again. Come round to my bench on the right. I ran out of paper halfway through the trace.','C. Rowe, field observer'],
  45:['North Bank, April 6','Survey bench','The storm put a knot in tape 08. I managed to lift out the calls, one at a time. Play them back in order on the three keys in the listening gallery. You can follow the lamps if the speaker gives out.\n\nSomeone is answering her. A small voice, less than a second behind.','C. Rowe  /  05.47'],
  [studio]:['The fourth frame','Wexler Photo','Three pictures came up on a roll I never put through the camera. I know where I stood. I bolted a brass eye to each spot myself.\n\nStand by the eye and match the print. Wait for the water to rise before you press the shutter.\n\nBring all three back here. I left a sheet in the first tray.','Ruth Wexler'],
  [tray]:['The other shore','Wexler darkroom','At St. Clair we fold a little boat for every person we hear is safe. We put a light in it and send it out past the reef.\n\nThese are coming in.\n\nI took the print home and laid it beside the last birthday card my father sent me. Look how he makes the W.','Ruth'],
  36:['Request stop','Route 9','We took the signs down so nobody would wait on a street corner for a bus that wasn’t coming.\n\nI came back with a boat this morning. I went down the whole route ringing the bell, stopping at every pole. Even the one by the cemetery.\n\nFound a fellow up there in his best black suit. Said he knew I’d be along.','Lenora Bell, driver 964'],
  30:['Flight 715','East Boulevard','Three houses left on my round. I could see all three from the air this morning. Their roofs, anyway.\n\nThe mail is dry. I put the last three letters in the little red bag by the hatch. If the water goes down enough to see the numbers on the doors, will you finish my round?','Mae Dobson, Harbour Air Post'],
  28:['Seven boats','Herring Row','One cork for every boat we sent north of the reef. When a boat makes it home, wind its cork up to the top rail. Everyone on the hill can see them from the kitchen window.\n\nSix up so far. The little one with the blue band is Anthea’s.','Sol, night auctioneer'],
  25:['Lost property','West Shore','We ran out of room at the station, so I borrowed the line at the cold store. Every bag off the last train is hanging up in here.\n\nA man came in today with a brass key on a string. We put the power on and round they went, one by one, until he saw the little yellow ribbon his wife had tied to the handle.','Marta'],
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
export const has=(bits,id)=>Math.floor(bits/2**id)%2===1
export const printCount=bits=>prints.filter(p=>has(bits,p.id)).length
export const nextPrint=bits=>!has(bits,studio)?studio:prints.find(p=>!has(bits,p.id))?.id??(has(bits,tray)?-1:tray)
export const heard=bits=>+has(bits,0)+has(bits,1)+has(bits,2)
export const rescued=bits=>has(bits,4)
export const noteCount=bits=>Object.keys(notes).filter(k=>has(bits,k)).length
export const objective=bits=>rescued(bits)?has(bits,18)?'Explore Morrow Quay':has(bits,17)?'Return the boat to Ben':'Find Ben’s tin boat':has(bits,3)?'Sound the foghorn twice':heard(bits)===3?'Reach the bridge of the Hesper':'Trace the distress call'
export const postCount=bits=>houses.filter(h=>has(bits,h.id)).length
export const nextDelivery=bits=>[31,...houses.map(h=>h.id),35].find(id=>!has(bits,id))??-1
export const current=bits=>[0,1,2,3,4,17,18].find(id=>!has(bits,id))??(has(bits,30)||has(bits,31)?nextDelivery(bits):-1)
export function interaction(id,bits){
  if(id<0)return ''
  if(id===studio)return has(bits,studio)?'Look at Ruth’s prints':'Open the film envelope'
  if(picture(id))return has(bits,studio)?'Raise the camera':'Inspect the brass eye'
  if(id===tray)return has(bits,tray)?'Study the last print':nextPrint(bits)===tray?'Develop the last print':'Inspect the blank sheet'
  if(id===44)return has(bits,44)?'Play the restored tape':'Listen to tape 08'
  if(id===37)return 'Pull the bell cord'
  if(id===31)return has(bits,31)?'Check Mae’s round':'Take the three letters'
  if(id>=32&&id<=34)return !has(bits,31)?'Check the letter slot':has(bits,id)?'Knock again':'Post a letter'
  if(id===35)return has(bits,35)?'Listen again':postCount(bits)===3?'Answer the phone':'Check the telephone'
  if(id===17)return 'Take Ben’s tin boat'
  if(id===18)return has(bits,18)?'Listen to Anthea':has(bits,17)?'Send the boat to Ben':'Check the messenger line'
  if(id===27)return has(bits,27)?'Stop the luggage line':'Start the luggage line'
  if(id===29)return has(bits,29)?'Check the tally':rescued(bits)?'Raise Anthea’s float':'Check Anthea’s float'
  if(id===26)return 'Ring the parish bell'
  if(id===21)return 'Ride the Ferris wheel'
  if(id===14)return has(bits,14)?'Stop the film':'Start the projector'
  if(id===15)return has(bits,15)?'Shut down the beacon':'Start the beacon'
  if(id>4)return 'Read '+(notes[id]?.[0]??'note')
  if(id===4)return !has(bits,3)?'Check the fog signal':has(bits,16)&&!has(bits,4)?'Sound the second blast':'Sound the foghorn'
  if(id===3&&heard(bits)<3)return 'Check pilot channel'
  return has(bits,id)?'Replay transmission':'Tune receiver'
}

const sights={44:'Listening gallery',37:'Route 9 bell cord',31:'Mae’s mailbag',35:'Exchange Square',...Object.fromEntries(houses.map(h=>[h.id,h.name])),
  14:'Orpheum projector',15:'Glassy Point beacon',17:'Window booth',18:'Landing 3',21:'Mercy Pier wheel',26:'St. Clair belfry',27:'Luggage line',29:'Harbour tally'}
export const nameOf=id=>receivers[id]||sights[id]||notes[id]?.[1]||picture(id)?.place
export const active=(bits,selected)=>selected>=0?selected:current(bits)
