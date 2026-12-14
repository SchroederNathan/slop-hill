import {has,heard,notes,noteCount,receivers,current} from './story.js'
import {heading,shipOrigin} from '../world/ship.js'
import {boarding,gangEnd,stairX} from '../world/access.js'

const land='#e1d6b6',ink='#374842',blue='#306268',red='#a0412b'
const toDegrees=r=>-180*r/Math.PI
function footprint([x,,z,width,,depth,yaw]){
  return `<rect x="${-width*.5}" y="${-depth*.5}" width="${width}" height="${depth}" transform="translate(${x} ${z}) rotate(${toDegrees(yaw)})"/>`
}
function symbol([id,x,,z],bits,active){
  const done=has(bits,id)
  const k=done?blue:active?red:ink
  return `<g transform="translate(${x} ${z})">
    ${active?`<circle fill="none" stroke="${red}" stroke-width=".56" r="6.24"/>`:''}
    <circle stroke="${land}" stroke-width=".5" fill="${k}" r="4.72"/>
    ${done?`<path d="M-2.2 0l1.5 1.5L2.54-2" fill="none" stroke="${land}" stroke-width=".93"/>`:
    `<text class="mark" y="1.65" fill="${land}">${id+1}</text>`}
  </g>`
}
export function chart(world,f,tracked){
  const [x,,z,yaw]=f,bits=f[12]
  const id=tracked>=0&&!has(bits,tracked)?tracked:current(bits)
  const edges=[Math.min(-83,x-11),Math.min(-87,z-13),Math.max(83,x+11),Math.max(79,z+12)]
  const [l,t,r,b]=edges,w=r-l,h=b-t,rect=`x="${l}" y="${t}" width="${w}" height="${h}"`
  const lots=world.blocks.filter(b=>b[4]>7&&b[3]>6&&b[5]>4&&Math.abs(b[6]-heading)>.02)
  const line=`M${boarding[0]} ${boarding[2]}L${gangEnd[0]} ${gangEnd[2]}`
  return `<svg viewBox="${l} ${t} ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Morrow Quay. North is up. You are the blue arrow." text-anchor="middle">
  <defs>
    <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M0 10V0H10" fill="none" stroke="#3e514d" stroke-width=".25" opacity=".32"/></pattern>
    <pattern id="hatch" width="1.4" height="1.4" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width=".5" height="1.4" fill="#3c534a" fill-opacity=".44"/></pattern>
    <linearGradient id="paper"><stop stop-color="#bdb193"/><stop offset=".38" stop-color="${land}"/><stop offset=".494" stop-color="#d6c9a9"/><stop offset=".501" stop-color="#f1e5bd"/><stop offset=".531" stop-color="${land}"/><stop offset="1" stop-color="#cabb95"/></linearGradient>
  </defs>
  <rect ${rect} fill="url(#paper)"/>
  <path d="M${l} ${t}H${r}V-74H54V-79H32V-74H15V-78H-8V-73H-26V-80H-38V-74H${l}Z" fill="#7eaaa3" opacity=".73"/>
  <path d="M0 -74V${b}M${l} 1H${r}M${l} 37H${r}M31 -74V-22" stroke="#f4ebce" stroke-linecap="butt" stroke-width="15" opacity=".66" fill="none"/>
  <rect ${rect} fill="url(#grid)"/>
  <g stroke="${ink}" stroke-width=".4" fill="url(#hatch)">${lots.map(footprint).join('')}</g>
  <path d="M${l} 3.33H-7M10 3.33H${r}M${stairX} 4V23" fill="none" stroke="${ink}" stroke-width="1.37"/>
  <path d="M${l} 3.33H-7M10 3.33H${r}M${stairX} 7V23" fill="none" stroke="${ink}" stroke-linecap="butt" stroke-dasharray=".54 1.37" stroke-width="3.82"/>
  <g transform="translate(${shipOrigin[0]} ${shipOrigin[2]}) rotate(${toDegrees(heading)})">
    <path d="M0 0Q-10 -4 -10 -23V-77Q-10 -88 0 -88Q10 -88 10 -77V-23Q10 -4 0 0Z" fill="#bdab85" stroke="${ink}" stroke-width=".65"/>
    <rect x="-8" y="-76" width="16" height="15" fill="url(#hatch)" stroke="${ink}" stroke-width=".38"/>
    <text class="strand" fill="${ink}" transform="translate(1.4 -34) rotate(-90)">M.V. HESPER</text>
  </g>
  <path d="${line}" stroke="${red}" stroke-width="1.1" stroke-dasharray="1.1 .52"/>
  <g fill="${ink}">
    <text class="port" x="48" y="-56">MORROW QUAY</text>
    <text class="small" x="48" y="-50.6">HARBOUR OFFICE   /   SHEET 09</text>
    <path d="M25 -53.9h46" stroke="${ink}" stroke-width=".28"/>
    <text class="strand" x="-52" y="-3">GULL LINE</text>
    <text class="strand" transform="translate(4.3 50) rotate(-90)">QUAY STREET</text>
    <text class="small" x="-29" y="23.6" fill="${red}">STAIRS  →</text>
    <text class="small" x="-33" y="-8.2" fill="${red}">PLANK</text>
    <text x="38" y="-24.4">CLINIC</text>
    <text x="18.9" y="24.3">DINER</text>
    <text x="-37" y="44.4">ORPHEUM</text>
    <text x="-60" y="70">20 M</text>
    <path d="M-70 70v3h20v-3M-60 71v2" fill="none" stroke="${ink}" stroke-width=".59"/>
    <g transform="translate(-68 -53)"><text y="-12">N</text><circle r="7.58" fill="none" stroke="${ink}" stroke-width=".42"/>
      <path d="M0 -10L2.32 5 0 3 -2.32 5Z"/><path d="M0 9V2M-9 0H9" stroke="${ink}" stroke-width=".25"/></g>
  </g>
  ${world.signals.filter(s=>s[0]<3||s[0]===(id===4?4:3)).map(s=>symbol(s,bits,id===s[0])).join('')}
  <g transform="translate(${x} ${z}) rotate(${toDegrees(yaw)})">
    <circle r="5.1" fill="#16585a" opacity=".14"/>
    <path d="M0 -5.9L3.55 3.59 0 2 -3.55 3.59Z" fill="#005561" stroke="#fff4d3" stroke-width=".78"/>
  </g>
  <rect x="${l+2.46}" y="${t+2.46}" width="${w-4.92}" height="${h-4.92}" fill="none" stroke="${ink}" stroke-width=".29"/>
  </svg>`
}

export function logbook(world,frame,tracked,touch,follow,read){
  const $=q=>document.querySelector(q),bits=frame[12]
  const active=tracked>=0&&!has(bits,tracked)?tracked:current(bits)
  $('#chart').innerHTML=chart(world,frame,tracked)
  const targets=$('#targets'),papers=$('#papers')
  targets.replaceChildren()
  for(const [id,title] of receivers.entries()){
    if(id===4&&!has(bits,3))continue
    const btn=document.createElement('button')
    const done=has(bits,id),ready=id<3||heard(bits)===3
    btn.disabled=done||!ready
    btn.classList.toggle('active',id===active)
    const tag=done?'Received':!ready?'No signal':id===active?'Tracking':'Track'
    btn.innerHTML=`<span>${id+1} &nbsp; ${title}</span><b>${tag}</b>`
    btn.onclick=()=>follow(id)
    targets.append(btn)
  }
  papers.innerHTML=`<p class="fine place">Notes &nbsp; ${noteCount(bits)} / ${Object.keys(notes).length}</p>`
  for(const [id,[title]] of Object.entries(notes)){
    if(!has(bits,id))continue
    const item=document.createElement('button')
    item.textContent=title
    item.onclick=()=>read(id)
    papers.append(item)
  }
  $('#bindings').textContent=touch?'Drag to look. Push the stick all the way to run. Tap the antenna to take a bearing.':
    'WASD walk   ·   Mouse look   ·   Shift run   ·   Space jump   ·   C crouch   ·   E use   ·   F flashlight   ·   R bearing   ·   M map   ·   Esc pause'
}
