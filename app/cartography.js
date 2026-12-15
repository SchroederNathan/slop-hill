// The original harbour survey, overprinted after the stranding. All plotted
// features use the same metre grid as the town. Z increases down the sheet.
import {bus,direction} from '../world/omnibus.js'
import {spot,course} from '../world/flight.js'
import {heading,shipOrigin} from '../world/channel.js'
import {boarding,gangEnd,stairX} from '../world/access.js'
import {loop,fork,mainTrail,grid} from '../world/parkland.js'
import {random} from '../world/build.js'

const ink='#344844',blue='#376268',shore='#ddcda9'
const num=v=>Number(v.toFixed(2))
export const degrees=r=>num(-180*r/Math.PI)
const area='x="-178" y="-185" width="356" height="356"'
const path=points=>'M'+points.map(p=>p.map(num).join(' ')).join('L')
function footprint([x,,z,width,,depth,yaw]){
  return `<rect x="${num(-width*.5)}" y="${num(-depth*.5)}" width="${num(width)}" height="${num(depth)}" transform="translate(${num(x)} ${num(z)}) rotate(${degrees(yaw)})"/>`
}
function compass(x,z){
  const spikes=Array.from({length:16},(_,j)=>{
    const r=j%4===0?19.8:j%2?9.5:14,w=j%2?1.32:2.34
    return `<g transform="rotate(${j*22.5})"><path d="M0 0L-${w} -3 0 -${r} ${w} -3Z" fill="#e2dabd"/><path d="M0 0V-${r}L-${w} -3Z"/></g>`
  }).reverse().join('')
  return `<g transform="translate(${x} ${z})" fill="${ink}">
    <text y="-22.7" class="coast">N</text><text y="25">S</text><text x="23" y="1.6">E</text><text x="-23" y="1.6">W</text>
    <g stroke="${ink}" fill="none" stroke-width=".36">
      <circle r="15.92"/><circle r="17.93"/><circle r="16.9" stroke-width="1.77" stroke-dasharray=".57 2.379"/>
      <circle r="12.5" stroke-width=".24"/><circle r="7.59" stroke-width=".22"/></g>
    <g stroke="${ink}" stroke-width=".27">${spikes}</g><circle r="1.58" fill="${shore}" stroke="${ink}" stroke-width=".48"/>
  </g>`
}
function contours(){
  const {x,z,width,depth,samples}=grid
  let d=''
  const line=(a,b,h,i,j)=>{
    const hits=[]
    for(let k=0;k<3;k++){
      const p=a[k],q=a[(k+1)%3],u=b[k],v=b[(k+1)%3]
      if((u<h)===(v<h))continue
      const t=(h-u)/(v-u)
      hits.push([p[0]+t*(q[0]-p[0])+i,p[1]+t*(q[1]-p[1])+j])
    }
    if(hits.length===2)d+=path(hits)
  }
  for(let j=0;j<depth;j+=2)for(let i=0;i<width;i+=2){
    const k=j*(width+1)+i,a=samples[k],b=samples[k+2],c=samples[k+2+2*(width+1)],e=samples[k+2*(width+1)]
    for(let h=1;h<=Math.max(a,b,c,e);h+=1.16){
      line([[0,0],[2,0],[2,2]],[a,b,c],h,x+i,z+j)
      line([[0,0],[0,2],[2,2]],[a,e,c],h,x+i,z+j)
    }
  }
  return d
}

function soundings(){
  const rng=random(309),hits=[]
  for(let i=0;i<68;i++){
    const x=num(rng(-162,162)),z=num(rng(-170,-86))
    if(Math.abs(z+121)<8||x>34&&z< -128&&x<94||x< -89&&z< -129||
      x>97&&z> -129||Math.abs(x+98)<8||Math.abs(x-88)<10||Math.abs(x)<8&&z> -112||
      x> -97&&x<35&&z< -126&&z> -167||x> -80&&x< -23&&z> -117&&z< -92)continue
    if(hits.some(([u,v])=>Math.hypot(u-x,v-z)<10))continue
    hits.push([x,z])
  }
  return hits.map(([x,z])=>`<text x="${x}" y="${z}">${rng(1.44,8.93).toFixed(1)}</text>`).join('')
}

export function surveySheet(world){
  const lots=world.blocks.filter(b=>(b[4]>7||b[4]>3.4&&b[3]>7.7&&b[5]>7.4&&b[1]>2)&&b[3]>6&&b[5]>4&&Math.abs(b[6]-heading)>.02&&b[2]>-70&&Math.abs(b[0])<150&&b[2]<150)
  const stacks=world.blocks.filter(([x,y,z,w,h,d])=>x< -62&&x> -150&&z< -10&&z> -75&&w*d>13&&w*d<135&&y<3&&h>1.8)
  const ground=world.blocks.filter(([x,y,z,w,h,d,a])=>h>1.06&&y-h*.5<1.12&&y+h*.5>.97&&w*d<88&&
    w*d>.94&&Math.abs(x)<153&&z<152&&z> -117&&Math.abs(a-heading)>.01)
  const track=`M-151 3.33H-7M10 3.33H151M${stairX} 7V23M-111 -21V-4M112 -21V-4`
  const plank=`M${boarding[0]} ${boarding[2]}L${gangEnd[0]} ${gangEnd[2]}`
  return `<defs>
    <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M0 20V0H20" fill="none" stroke="#3e514d" stroke-width=".34" opacity=".36"/></pattern>
    <pattern id="hatch" width="1.89" height="1.89" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="1.89" height="1.89" fill="#cabe9f"/><rect width=".64" height="1.89" fill="#3a524b" fill-opacity=".55"/></pattern>
    <linearGradient id="fold"><stop stop-color="#705230" stop-opacity=".22"/><stop offset=".082" stop-color="#b09761" stop-opacity="0"/><stop offset=".43" stop-color="white" stop-opacity=".06"/><stop offset=".492" stop-color="#624c34" stop-opacity=".18"/><stop offset=".502" stop-color="#fffde6" stop-opacity=".38"/><stop offset=".544" stop-color="#fff8e0" stop-opacity=".043"/><stop offset=".89" stop-color="#d8b96b" stop-opacity=".04"/><stop offset="1" stop-color="#533c27" stop-opacity=".15"/></linearGradient>
    <pattern id="waves" width="19" height="9" patternUnits="userSpaceOnUse"><path d="M2 1h7m5 5h3" stroke="${blue}" stroke-width=".33" opacity=".47"/></pattern>
    <pattern id="register" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="${ink}"/><rect x="5" y="5" width="5" height="5" fill="${ink}"/></pattern>
  </defs>
  <rect ${area} fill="${shore}"/>
  <path d="M-178 -185H178V-80H-178Z" fill="#94b3a9"/>
  <path d="M-178 -169Q-112 -183 -45 -171T52 -168T178 -161V-80H-178ZM-178 -108Q-81 -128 -58 -101T25 -122T178 -106V-80H-178Z" fill="#deeed9" fill-rule="evenodd" stroke="${blue}" stroke-width=".41" opacity=".32"/>
  <path d="M-178 -153C-128 -153 -96 -163 -34 -148S39 -145 94 -148Q142 -148 178 -129M-178 -95Q-146 -99 -105 -89T-14 -93T75 -101T178 -85" stroke="${blue}" stroke-width=".38" opacity=".49" fill="none" stroke-dasharray="2 1.5"/>
  <rect x="-178" y="-185" width="356" height="105" fill="url(#waves)"/>
  <g class="depths" fill="${blue}">${soundings()}</g>
  <path d="M-178 -80H-102V-125.4H-29.4V-117.6H-94V-80H-5.97V-105.66H.41V-80H84V-117.6H-5.25V-125.4H84V-147.4H67.2V-141.62H40.4V-167.02H67.2V-154.38H92V-80H99.46V-117.81H151.52V-80H178" fill="${shore}" stroke="${ink}" stroke-width=".91" stroke-linejoin="miter"/>
  <g fill="${shore}" stroke="${ink}" stroke-width=".71">
    <path d="M-102 -120H-131V-118.39H-137.3V-124.61H-135.9V-132H-154.5V-164.35H-120.4V-132H-132.6V-124.61H-131V-123H-102Z"/>
    <rect x="-150" y="-158.2" width="25.1" height="18.9" fill="url(#hatch)"/>
    <path d="M-106 -123.8V-119.2M-131 -123.8V-119.2M-104 -121.5H-130.9" stroke-width=".57" stroke-dasharray=".93 .64"/>
  </g>
  <path d="M-170 -78H170M-163 153V-80M163 153V-80" stroke="${ink}" stroke-width=".35" fill="none"/>
  <path d="M-150 -72H149M3 -77V116M29.5 -72V54M-56 84H146M-149 37H148M94 87V-75M-96 74V-6M68 -39V86M-55 3H-150M-54 4H149" stroke="#f6ebc8" opacity=".66" stroke-width="9.4" fill="none"/>
  <path d="M-157 64Q-124 69 -78 68Q-71 86 -65 107L-68 154H-157Z" fill="#9aaa82" opacity=".63"/>
  <path d="${contours()}" stroke="#566a51" stroke-width=".42" fill="none" opacity=".65"/>
  <path d="${[mainTrail,loop,fork].map(path).join('')}" fill="none" stroke="#f2dfb6" stroke-width="2.78"/>
  <rect x="-120.8" y="92" width="23.6" height="32.2" fill="url(#hatch)" stroke="${ink}" stroke-width=".61"/>
  <g transform="translate(121.53 116) rotate(11.92)" stroke="${ink}" stroke-width=".57"><rect x="-21.3" y="-21" width="42.6" height="42" fill="#acae85"/>
  <path d="M-8 -16H8V16H-8ZM-19 -19H-12V-12H-19Z" fill="url(#hatch)"/></g>
  <g stroke="${ink}" stroke-width=".5" fill="url(#hatch)">${lots.map(footprint).join('')}
    <rect x="-146" y="11.7" width="32" height="21.6"/><rect x="-54.5" y="13" width="22" height="17"/><rect x="119" y="-39" width="24" height="14"/>
    <rect x="-139.1" y="42.24" width="6.29" height="22.64"/><rect x="-127.19" y="42.24" width="6.29" height="22.64"/>
    <rect x="-143" y="-6" width="41" height="7"/><rect x="102" y="-6" width="41" height="7"/>
  </g>
  <g stroke="${ink}" stroke-width=".33" fill="#aa9d81">${stacks.map(footprint).join('')}</g>
  <path d="M-49 121.2H69" stroke="${ink}" stroke-width="9.7"/><path d="M-49 121.2H69" stroke="#f0e5c1" stroke-width="8.6"/>
  <path d="M-49 121.2H69" stroke="${ink}" stroke-width=".64" stroke-dasharray="3 2"/>
  <path d="${track}" fill="none" stroke="${ink}" stroke-width="1.63"/>
  <path d="${track}" fill="none" stroke="${ink}" stroke-linecap="butt" stroke-dasharray=".64 1.71" stroke-width="3.95"/>
  <g class="room-plan" stroke="${ink}" stroke-width=".146" fill="#566158" opacity=".83">${ground.map(footprint).join('')}</g>
  <g transform="translate(${shipOrigin[0]} ${shipOrigin[2]}) rotate(${degrees(heading)})">
    <path d="M0 0Q-10 -4 -10 -23V-77Q-10 -88 0 -88Q10 -88 10 -77V-23Q10 -4 0 0Z" fill="#bba07a" stroke="${ink}" stroke-width=".82"/>
    <rect x="-8" y="-76" width="16" height="15" fill="url(#hatch)" stroke="${ink}" stroke-width=".49"/>
    <text class="coast" fill="${ink}" transform="translate(2 -34) rotate(-90)">M.V. HESPER</text>
  </g>
  <g transform="translate(${spot[0]} ${spot[2]}) rotate(${degrees(course)})">
    <path d="M-1 4.4L0 5.35 1 4.4V1.85L7.33 1.3V-1L1 -1.38 .31 -6 3 -6.4V-7.65H-3V-6.4L-.31 -6 -1 -1.38 -9.58 -1.17V1.1L-1 1.85Z" fill="#dbb562" stroke="${ink}" stroke-width=".53"/>
  </g>
  <rect transform="translate(${bus[0]} ${bus[2]}) rotate(${degrees(direction)})" x="-1.4" y="-5.93" width="2.8" height="11.86" rx=".68" fill="#35645b" stroke="${ink}" stroke-width=".42"/>
  <path d="${plank}" stroke="#983922" stroke-width="1.88" stroke-dasharray="1.61 .62"/>
  <rect ${area} fill="url(#grid)"/>
  <g fill="${ink}" class="labels">
    <text class="port" x="-28" y="-149">MORROW QUAY</text>
    <text x="-28" y="-139.6">HARBOUR OFFICE   /   SHEET 09</text>
    <path d="M-67 -146h78" stroke="${ink}" stroke-width=".46"/>
    <text class="district" x="-55" y="-101">THE NARROWS</text>
    <text class="coast" x="-137.45" y="-168">ECHO ROCK</text>
    <text class="coast" x="12" y="-170">GLASSY POINT</text>
    <text class="coast" x="127" y="-124">MERCY PIER</text>
    <text class="coast" x="-86" y="-5">GULL LINE</text>
    <text class="coast" x="54" y="-1">GULL LINE</text>
    <text class="coast" x="-106" y="144">WINDROW PARK</text>
    <text class="coast" x="119" y="148">ST. CLAIR</text>
    <text class="coast" x="-130" y="41">WEST SHORE</text>
    <text class="coast" x="-78" y="-69">DOCKS</text>
    <text class="coast" x="136" y="-16">MILL</text>
    <text class="coast" x="61" y="86">HIGH STREET</text>
    <text class="coast" transform="translate(6 92) rotate(-90)">QUAY ST</text>
    <g class="minor">
    <text x="-16" y="-12" fill="#993a29">PLANK</text><text x="-29" y="21" fill="#993a29">STAIRS →</text>
    <text x="42" y="-24.7">CLINIC</text><text x="18" y="25.9">DINER</text>
    <text x="-39" y="43">ORPHEUM</text><text x="133" y="39">MARKET ST</text>
    <text x="-20" y="-90">LANDING 3</text><text x="4" y="139">TUNNELS</text>
    <text x="-130" y="71.7">HERRING ROW</text>
    <text x="113" y="39">AIR POST</text><text x="24" y="85">EXCHANGE SQ.</text>
    <text x="-49" y="-4">CABLE ROW</text><text x="-49" y="82">ORCHARD LN.</text>
    <text x="124" y="85">HERON ROW</text>
    </g>
    <text x="2" y="155.3">50 M</text>
    <path d="M-23 158v3h50v-3M-13 158v3M-3 158v3M7 158v3M17 158v3" fill="none" stroke="${ink}" stroke-width=".77"/>
  </g>
  <g transform="translate(-94 -151) scale(.748)">${compass(0,0)}</g>
  <rect ${area} fill="url(#fold)"/>
  <rect ${area} fill="url(#fold)" opacity=".69" transform="rotate(90 0 -7)"/>
  <rect x="-173" y="-180" width="346" height="346" fill="none" stroke="${ink}" stroke-width=".36"/>
  <rect x="-171" y="-178" width="342" height="342" fill="none" stroke="url(#register)" stroke-width="1.32"/>
  <rect x="-170" y="-177" width="340" height="340" fill="none" stroke="${ink}" stroke-width=".38"/>`
}
