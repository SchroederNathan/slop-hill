import {houses} from '../world/postal.js'
import {studio,tray,prints,picture} from '../world/exposures.js'
import {notes} from './notes.js'
export {notes}

export const receivers={0:'Last Stop Diner',2:'Gull Line tram',3:'Hesper bridge'}
export const intercepts=[0,2,3]
export const evidence=[14,27,1]
export const night=[35,...evidence,15,26]
export const endings=[46,47,48]
export const recorded={14:'Car 01',27:'Locker 07',1:'Bed 04'}
export const has=(bits,id)=>Math.floor(bits/2**id)%2===1
const total=(bits,ids)=>ids.filter(i=>has(bits,i)).length
export const heard=bits=>total(bits,intercepts)
export const collected=bits=>total(bits,evidence)
export const resolved=bits=>has(bits,26)
export const noteCount=bits=>total(bits,Object.keys(notes))
export const printCount=bits=>prints.filter(p=>has(bits,p.id)).length
export const nextPrint=bits=>!has(bits,studio)?studio:prints.find(p=>!has(bits,p.id))?.id??(has(bits,tray)?-1:tray)
export const postCount=bits=>houses.filter(h=>has(bits,h.id)).length
export const incoming=bits=>has(bits,35)&&postCount(bits)===3&&!has(bits,49)
export const nextDelivery=bits=>[31,...houses.map(h=>h.id)].find(id=>!has(bits,id))??(has(bits,49)?-1:35)
export function current(bits){
  for(const id of night)if(!has(bits,id))return id
  if(!has(bits,48))return intercepts.find(id=>!has(bits,id))??26
  if(has(bits,17)&&!has(bits,18))return 18
  if(has(bits,31)&&!has(bits,49))return nextDelivery(bits)
  return -1
}
export function available(bits,id){
  if(evidence.includes(id))return has(bits,35)
  if(id===15)return collected(bits)===3
  if(id===26)return has(bits,15)
  return true
}
export const active=(bits,selected)=>selected>=0&&!(selected===17&&has(bits,17))?selected:current(bits)
const locations={
  1:'St. Irene Clinic',4:'Hesper fog signal',14:'Orpheum projector',15:'Night exchange',17:'Window booth',
  18:'Landing Three',21:'Mercy Pier wheel',26:'St. Clair belfry',27:'West Shore luggage line',29:'Harbour tally',
  31:'Mae’s mailbag',35:'Exchange Square',37:'Route 9 bell cord',44:'Listening gallery',
  ...Object.fromEntries(houses.map(h=>[h.id,h.name])),
}
export const nameOf=id=>locations[id]||receivers[id]||notes[id]?.[1]||picture(id)?.place
export function objective(bits,id=current(bits)){
  if(id<0)return 'Walk the quay'
  if(id===35)return incoming(bits)?'Take the pilot’s call':'Answer the street phone'
  if(id===1)return has(bits,1)?'Return to Ward C':'Read the bed charts'
  if(id===14)return has(bits,14)?'Return to the Orpheum':'Find the evacuation reel'
  if(id===27)return has(bits,27)?'Return to West Shore':'Match the claim ticket'
  if(id===15)return has(bits,15)?'Return to the exchange':'Connect the switchboard'
  if(id===26)return resolved(bits)?'Amend the return':'Climb the bell tower'
  if(intercepts.includes(id))return (has(bits,id)?'Return to ':'Tune in at ')+nameOf(id)
  if(id===17)return 'Find the tin launch'
  if(id===18)return 'Send the tin launch'
  if(id===29)return has(bits,28)?'Wind the last cork':'Read the auctioneer’s note'
  return nameOf(id)
}

export function interaction(id,bits){
  if(id<0)return ''
  if(id===studio)return has(bits,studio)?'Look at Ruth’s prints':'Open the film envelope'
  if(picture(id))return has(bits,studio)?'Raise the camera':'Inspect the brass eye'
  if(id===tray)return has(bits,tray)?'Study the last print':nextPrint(bits)===tray?'Develop the last print':'Inspect the blank sheet'
  if(id===44)return has(bits,44)?'Play the restored tape':'Listen to tape 08'
  if(id===37)return 'Pull the bell cord'
  if(id===31)return has(bits,31)?'Check Mae’s round':'Take the three letters'
  if(id>=32&&id<=34)return !has(bits,31)?'Check the letter slot':has(bits,id)?'Knock again':'Post a letter'
  if(id===35)return incoming(bits)?'Answer flight 715':has(bits,35)?'Listen again':'Answer the phone'
  if(id===17)return 'Take the tin launch'
  if(id===18)return has(bits,18)?'Listen to the cabin':has(bits,17)?'Send the tin launch':'Check the messenger line'
  if(id===29)return has(bits,29)?'Check the tally':has(bits,28)?'Raise the last cork':'Check the blue float'
  if(id===26)return resolved(bits)?'Amend the return':'Take the bell rope'
  if(id===21)return 'Ride the Ferris wheel'
  if(id===4)return 'Sound the foghorn'
  if(intercepts.includes(id))return has(bits,id)?'Replay intercept':'Tune receiver'
  if(has(bits,id)&&(evidence.includes(id)||id===15))return 'Play the call again'
  if(id===1)return 'Read the bed charts'
  if(id===14)return 'Inspect the evacuation film'
  if(id===15)return 'Use the switchboard'
  if(id===27)return 'Examine the luggage'
  return 'Read '+(notes[id]?.[0]??'note')
}

// The register is also a transcript archive. A physical place may have
// several recordings, so keep the event number separate from the tape.
export const calls={35:9,1:1,14:10,27:11,15:4,0:0,2:2,3:3,18:5,
  32:6,33:7,34:8,49:15,46:12,47:13,48:14}
export const records=[35,...evidence,15,...intercepts,18,32,33,34,49,...endings]
export const titles={
  35:'Two knocks',1:'The hot brick',14:'Backwards',27:'A key in the lining',15:'Last return',
  0:'Under one entry',2:'One aboard',3:'What Edie said',18:'The handrail',
  32:'Take off the chain',33:'The ladder',34:'Return to sender',49:'The same number',
  46:'Open line',47:'Cleared',48:'Two entries',
}
export const epilogues={
  46:'At six the day operator comes in with a pot of tea. She sets down three cups. You spend the morning listening to the little sounds a house makes as it warms up.',
  47:'The girl behind the counter lets you sleep in a booth until the first bus. You ask to borrow a pencil. On the back of your ticket you try to write your name.',
  48:'A boat bumps against the sea wall. Two names, in your mother’s hand. You leave it where it is. On the walk home your watch ticks once, then again.',
}
export const archive=bits=>records.filter(id=>has(bits,id))
export function briefing(bits){
  if(!has(bits,35))return 'You are Kit Vale, back on the night desk twenty years after the flood. A street phone is ringing in Exchange Square.'
  if(!has(bits,15)){
    if(collected(bits)===3)return 'All three numbers are in the book. Take them to the switchboard at the Coast Exchange.'
    return 'Your sister Nell was counted safe. Check her bed chart, the evacuation film and her claim ticket. You can take them in any order.'
  }
  if(!resolved(bits))return heard(bits)===3?'All three intercepts recovered. Take the book to St. Clair and ring the bell.':
    'Take the book to St. Clair. Three county intercepts may change what you can put on the return.'
  if(!has(bits,48))return heard(bits)===3?'The third entry is unsealed. You can go back to the bell and change the return.':
    'The county sets still have part of that night on tape. Take all three intercepts back to the bell.'
  return 'Both names are in the book. Your shift is over. The rest of the quay is yours to walk.'
}
