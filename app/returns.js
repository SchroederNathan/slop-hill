import {issue} from '../world/luggage.js'

export const equipment={
  1:{title:'St. Irene   /   Ward C',question:'Which bed went still, then stirred again after 04.17?',
    use:'Mark bed',accepted:'Bed 04   /   Occupied',error:'Check where the trace starts again.'},
  14:{title:'Orpheum   /   Evacuation reel',question:'Find the moment two hands meet at the glass.',
    use:'Keep frame',accepted:'Car 01   /   West Shore',error:'Look for a hand on each side.'},
  27:{title:'West Shore  /  Claims',question:'Match the stamp, the stripes and the cut.',
    use:'Claim',accepted:'Locker 07   /   N. Vale',error:'The halves don’t match.'},
  15:{title:'Coast Exchange   /   Night shift',question:'Connect the bed, the car and the locker. In that order.',
    use:'Plug in',accepted:'A voice on the line',error:'No answer. Pull the last cord and try again.'},
  26:{title:'St. Clair   /   Final return',question:'What do you put on the record?',
    use:'Select',accepted:'Filed'},
}

export const decisions=[
  {title:'Keep the line open',record:'Nell Vale, still missing.',
    effect:'Leave the exchange listening. Ring for the one who stayed behind.'},
  {title:'Close the return',record:'N. Vale, evacuated.',
    effect:'Make the original count stand. Let the phones go quiet.'},
  {title:'Give both names',record:'Kit Vale, aboard. Nell Vale, on the platform.',
    effect:'Correct the passenger list and put your own name beside hers.'},
]

const readings=[
  'Movement stops before 04.16 and never returns.',
  'There is movement the whole time.',
  'The bed is still for half a minute. Movement resumes before 04.16.',
  'No movement at the red mark. The bed shifts just before 04.18.',
  'The bed is moving at the red mark. A few seconds later it goes still.',
  'One brief movement before 04.14. Nothing after.',
]
const colours={'#721d1e':'red','#1e4654':'blue','#275643':'green','#232123':'black'}
const marks={0:'ring',4:'four-point star',5:'five-point star',8:'eight-point star'}
const slots=['bed','car','locker']
export const packet='Bed 4     ·     Car 1     ·     Locker 7'
export const stamp='Red eight-point star, two stripes, V cut.'
export function description(s){
  const k=s.choice
  switch(s.id){
    case 1:return readings[k]
    case 14:
      if(k<7||k>15)return 'The train passes. No hands are visible.'
      if(k<12)return 'One hand, outside the train.'
      if(k===12)return 'Two hands, touching through the glass of car 1.'
      return 'One hand, inside the train.'
    case 27:{
      if(!s.still)return 'A case is coming down the track.'
      const {symbol,bands,ink,notch,locker}=issue(k)
      const cut=['V','square','round'][notch]
      const clue=colours[ink]+' '+marks[symbol]+', '+['','one stripe','two stripes','three stripes'][bands]+', '+cut+' cut.'
      return 'Locker '+locker+'. '+clue[0].toUpperCase()+clue.slice(1)
    }
    case 15:return packet
    case 26:return decisions[k].effect
  }
}

const square=n=>String(n).padStart(2,'0')
export function setting(s){
  const n=s.choice+1
  switch(s.id){
    case 1:return 'Bed   '+square(n)+'  /  06'
    case 14:return 'Frame   '+square(n)+'  /  21'
    case 27:return s.roll?'Line running':s.still?'Claim   '+square(n)+'  /  40':'Moving to   '+square(n)
    case 15:{
      const tally=s.plugs.map(v=>v||'–').join('  ')
      return s.attached===3?'Return    '+tally:'Jack '+n+'  /  '+slots[s.attached]+'   ·   '+tally
    }
    case 26:return s.latch?'Ring the bell to sign.':''
  }
}

export function guidance(s,detail,reel){
  const def=equipment[s.id]
  let status=setting(s)
  if(s.id===14&&reel!=='ready')status=reel==='retry'?'Reconnecting the projector…':'Threading the reel…'
  if(s.error)status=s.id===15&&s.attached<3?'This jack is occupied.':def.error
  if(s.accepted)status=def.accepted
  let alternate=''
  if(s.id===15)alternate='Unplug'
  if(s.id===26&&s.latch)alternate='Back'
  if(s.id===14||s.id===27)alternate=s.roll?'Pause':s.id===14?'Play':'Run'
  let use=s.roll?'Stop':def.use
  if(s.id===15&&s.attached===3)use='Unplug'
  if(s.id===26&&s.latch)use='Ring bell'
  return {use,alternate,status,caption:detail?description(s):'',title:def.title,task:def.question}
}
