import {studio,tray,prints,picture,proof} from '../world/exposures.js'
import {houses} from '../world/postal.js'
import {has,heard,postCount,printCount,notes,noteCount,active,nameOf,night,available,intercepts,incoming,archive,titles,briefing,recorded} from './story.js'
import {surveySheet,degrees} from './cartography.js'
import {feet,Pilot,length} from './pilot.js'
import {approach} from '../world/bearings.js'
import {clamp} from '../world/build.js'

const $=s=>document.querySelector(s)
const red='#9e351d',ink='#354c47',paper='#efe3bc',blue='#1d6568'
const size=356
const sheets=new WeakMap()
const stops=[studio,21,43,19,23,30,36,37,25,28,29,20,22,13,12,8,6,24,10,4,17,18]
const landmark={43:'Echo Rock survey',25:'Lost property office',14:'Orpheum cinema',15:'Coast Exchange',19:'Glassy Point light',23:'Winter Garden',24:'St. Clair chapel',30:'Air Post seaplane',36:'Route 9 bus'}
function mark([id,x,,z],bits){
  const done=has(bits,id)
  const target=night.indexOf(id)
  const fill=done?blue:target>=0?red:ink
  const icon=picture(id)||id===studio||id===tray?`<circle r="6.1" fill="${done?blue:red}" stroke="${paper}" stroke-width=".83"/>
      <circle r="3.22" stroke="${paper}" stroke-width="1.1" fill="none"/>
      <circle r=".92" fill="${paper}"/>`:id>=31&&id<=34?`<rect x="-6" y="-4.2" width="12" height="8.4" rx=".77" fill="${done?blue:red}" stroke="${paper}" stroke-width=".82"/>
      <path d="M-5 -3L0 .65 5 -3" fill="none" stroke="${paper}" stroke-width=".97"/>`:target>=0||intercepts.includes(id)?`<circle r="6.7" stroke="${paper}" stroke-width=".86" fill="${fill}"/>
      ${done?`<path d="M-2.73 0l1.98 2.1L3.2-2.56" stroke="${paper}" stroke-width="1.52" fill="none"/>`:
        `<text y="3.05" class="number" fill="${paper}">${target>=0?target+1:'~'}</text>`}`:
    `<path d="M0 -4.35L4.35 0 0 4.35 -4.35 0Z" fill="${fill}" stroke="${paper}" stroke-width=".81"/>
      <circle r="1.37" fill="${paper}"/>`
  return `<g transform="translate(${x} ${z})" data-place="${id}">
    <title>${nameOf(id)}</title><g class="marker"><circle class="halo" r="8.33" fill="transparent" stroke="${red}" stroke-width="1"/>
    ${icon}<circle r="8.27" fill="transparent"/></g>
  </g>`
}
function markup(world,frame,focus){
  const [x,,z,yaw]=frame,bits=frame[12]
  if(!sheets.has(world))sheets.set(world,surveySheet(world))
  function visible([id]){
    if(id===focus||intercepts.includes(id))return true
    // The last two survey plates sit beside other points of interest.
    // Whichever pin is selected takes priority in the unfolded chart.
    const eyes=has(bits,studio)
    const photoPin=(plate,other)=>eyes&&(focus===plate||!has(bits,plate)&&focus!==other)
    if(id===19&&photoPin(41,19)||id===35&&photoPin(39,35))return false
    if(id===41)return photoPin(41,19)
    if(id===39)return photoPin(39,35)
    if(picture(id))return eyes
    if(id===tray)return focus===tray||has(bits,studio)&&printCount(bits)===3
    if(id===17)return !has(bits,17)
    // The two spots in the aircraft are less than a marker width apart.
    const bag=(has(bits,30)&&!has(bits,31))||focus===31
    if(id===30||id===31)return bag?id===31:id===30
    if(id>=32&&id<=34)return has(bits,31)
    if(night.includes(id))return true
    if(id===44)return focus===44||has(bits,45)||has(bits,44)
    if(id===45)return focus===45||has(bits,43)&&!has(bits,45)
    return stops.includes(id)
  }
  return `<svg id="sheet" tabindex="-1" viewBox="-178 -185 356 356" role="img" aria-label="Nautical chart of Morrow Quay. North is up. The blue arrow marks your position." text-anchor="middle">
    ${sheets.get(world)}
    <g fill="none" stroke-linejoin="round" stroke-linecap="round">
      <path id="plotted" stroke="#fff4cf" stroke-width="4.5" vector-effect="non-scaling-stroke"/>
      <path class="trail" stroke="${red}" stroke-width="2.46" stroke-dasharray="5 4" vector-effect="non-scaling-stroke"/>
    </g>
    <g id="stops">${world.signals.filter(visible).sort((a,b)=>(a[0]===focus)-(b[0]===focus)||night.includes(a[0])-night.includes(b[0])||b[0]-a[0]).map(a=>mark(a,bits)).join('')}</g>
    <g id="arrival" pointer-events="none"><g class="marker">
      <circle stroke="${paper}" stroke-width="2.16" r="9.08" fill="none"/>
      <circle stroke="${red}" stroke-width="1.32" r="9.08" fill="none"/>
    </g></g>
    <g transform="translate(${x} ${z}) rotate(${degrees(yaw)})" pointer-events="none"><g class="marker">
      <circle r="8.9" fill="#065467" opacity=".15"/>
      <path d="M0 -8.75L5.53 5.11 0 2.86 -5.53 5.11Z" fill="#005565" stroke="#fff7da" stroke-width="1.22"/>
    </g></g>
  </svg>`
}

// Pointer locations go through the SVG transform, including the slight
// rotation of the paper. Zoom about the fingers or the cursor, in metres.
function controls(sheet,frame,select){
  const centre=[0,-7]
  let zoom=1
  const fingers=new Map()
  let gesture=null
  const local=(x,y)=>new DOMPoint(x,y).matrixTransform(sheet.getScreenCTM().inverse())
  function redraw(){
    const half=size*.5/zoom,m=size*.5-half
    centre[0]=clamp(centre[0],-m,m)
    centre[1]=clamp(centre[1],-m-7,m-7)
    sheet.setAttribute('viewBox',`${centre[0]-half} ${centre[1]-half} ${2*half} ${2*half}`)
    sheet.style.setProperty('--scale',Math.min(1.52,Math.max(1,660/sheet.clientWidth))/zoom**.78)
    sheet.classList.toggle('detail',zoom>1.62)
    $('#zoomout').disabled=zoom<=1
    $('#zoomin').disabled=zoom>=8
  }
  const pinned=(level,a,b)=>{
    zoom=clamp(level,1,8)
    redraw()
    const q=local(...b)
    centre[0]+=a.x-q.x
    centre[1]+=a.y-q.y
    redraw()
  }
  function focus(x,z,k){
    zoom=clamp(k,1,8)
    centre[0]=x
    centre[1]=z
    redraw()
  }
  function begin(){
    const [a,b]=fingers.values()
    if(!a){gesture=null;return}
    const x=b?(a.x+b.x)/2:a.x,y=b?(a.y+b.y)/2:a.y
    gesture={anchor:local(x,y),x,y,id:a.id,drag:!!b||gesture?.drag,
      span:b?Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)):0,zoom}
  }
  sheet.onpointerdown=e=>{
    if(e.button!==0)return
    sheet.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY,id:e.target.closest('[data-place]')?.dataset.place})
    begin()
  }
  sheet.onpointermove=e=>{
    const finger=fingers.get(e.pointerId)
    if(!finger)return
    finger.x=e.clientX
    finger.y=e.clientY
    const [a,b]=fingers.values()
    if(!b&&Math.hypot(a.x-gesture.x,a.y-gesture.y)<4&&!gesture.drag)return
    gesture.drag=true
    if(b){
      const ratio=Math.hypot(a.x-b.x,a.y-b.y)/gesture.span
      pinned(gesture.zoom*ratio,gesture.anchor,[(a.x+b.x)*.5,(a.y+b.y)*.5])
    }else pinned(zoom,gesture.anchor,[a.x,a.y])
  }
  sheet.onpointerup=sheet.onpointercancel=sheet.onlostpointercapture=e=>{
    if(!fingers.delete(e.pointerId))return
    if(e.type==='pointerup'&&!gesture.drag&&gesture.id!=null)select(+gesture.id)
    begin()
  }
  sheet.onwheel=e=>{
    e.preventDefault()
    const amount=Math.exp(-clamp(e.deltaY*(e.deltaMode?25:1),-140,140)*.00361)
    pinned(zoom*amount,local(e.clientX,e.clientY),[e.clientX,e.clientY])
  }
  sheet.ondblclick=e=>{
    if(e.target.closest('[data-place]'))return
    const p=local(e.clientX,e.clientY)
    focus(p.x,p.y,zoom>5?1:zoom*2)
  }
  $('#zoomin').onclick=()=>focus(...centre,zoom*1.66)
  $('#zoomout').onclick=()=>focus(...centre,zoom/1.66)
  $('#locate').onclick=()=>focus(frame[0],frame[2],Math.max(zoom,3.6))
  $('#atlas').onclick=()=>focus(0,-7,1)
  $('#journal').onkeydown=e=>{
    if(e.metaKey||e.ctrlKey||e.altKey)return
    const n=32/zoom
    switch(e.key){
      case '+':case '=':$('#zoomin').click();break
      case '-':$('#zoomout').click();break
      case '0':$('#atlas').click();break
      case 'Home':$('#locate').click();break
      case 'ArrowLeft':centre[0]-=n;break
      case 'ArrowRight':centre[0]+=n;break
      case 'ArrowUp':centre[1]-=n;break
      case 'ArrowDown':centre[1]+=n;break
      default:return
    }
    e.preventDefault()
    redraw()
  }
  redraw()
  // Keep the route visible if a destination is chosen in the index with
  // the chart zoomed in on a different part of town.
  return p=>{
    const half=size*.45/zoom
    if(Math.abs(p[0]-centre[0])>half||Math.abs(p[2]-centre[1])>half)focus(0,-7,1)
  }
}

export function logbook(world,frame,tracked,touch,follow,read,tab){
  const bits=frame[12],pilot=new Pilot(world),here=feet(frame)
  const focus=active(bits,tracked)
  const chart=$('#chart')
  chart.innerHTML=markup(world,frame,focus)
  const sheet=$('#sheet')
  const targets=$('#targets'),places=$('#places'),papers=$('#papers')
  const plotted=$('#plotted'),line=$('.trail'),end=$('#arrival'),choose=$('#choose')
  const buttons=new Map(),courses=new Map()
  let selected=focus
  const ready=id=>available(bits,id)
  function plot(id){
    selected=id
    if(id<0){
      plotted.removeAttribute('d')
      line.removeAttribute('d')
      end.style.display='none'
      choose.disabled=true
      choose.querySelector('span').textContent='Select a place on the chart'
      choose.querySelector('b').textContent=''
    }else{
      const route=courses.get(id)||pilot.course(here,id)
      courses.set(id,route)
      const d='M'+route.map(([x,,z])=>x.toFixed(2)+' '+z.toFixed(2)).join('L')
      plotted.setAttribute('d',d)
      line.setAttribute('d',d)
      const [,x,,z]=world.signals.find(s=>s[0]===id)
      end.setAttribute('transform',`translate(${x} ${z})`)
      end.style.display=''
      choose.querySelector('span').textContent=(landmark[id]||nameOf(id))+'  ·  '+Math.ceil(length(route))+' m'
      choose.querySelector('b').textContent=!ready(id)?'Locked':id===focus?'Resume →':'Track →'
      choose.disabled=!ready(id)
    }
    for(const [k,items] of buttons)for(const button of items)button.classList.toggle('active',k===id)
    for(const m of sheet.querySelectorAll('[data-place]'))m.classList.toggle('chosen',+m.dataset.place===id)
  }
  const reveal=controls(sheet,frame,plot)
  choose.onclick=()=>follow(selected)
  const row=(list,id,title,tag,open=false)=>{
    const btn=document.createElement('button')
    btn.type='button'
    btn.disabled=!ready(id)
    if(open&&titles[id])btn.dataset.record=id
    else btn.dataset.goal=id
    btn.innerHTML=`<span>${title}</span><b>${tag}</b>`
    btn.onpointerenter=e=>{if(e.pointerType==='mouse'&&!open)plot(id)}
    btn.onfocus=()=>{if(!open){plot(id);reveal(approach[id])}}
    btn.onclick=()=>open?read(id):follow(id)
    if(!open){
      if(!buttons.has(id))buttons.set(id,[])
      buttons.get(id).push(btn)
    }
    list.append(btn)
  }
  targets.replaceChildren()
  function section(text){
    const heading=document.createElement('div')
    heading.className='fine division'
    heading.textContent=text
    targets.append(heading)
  }
  const notice=document.createElement('p')
  notice.className='briefing'
  notice.textContent=briefing(bits)
  targets.append(notice)
  for(const [i,id] of night.entries()){
    const done=has(bits,id)
    const state=done?recorded[id]||['Answered','','','','Linked','Amend'][i]:
      !ready(id)?'Locked':focus===id?'Tracking':'Track'
    row(targets,id,`${i+1} &nbsp; ${landmark[id]||nameOf(id)}`,state)
  }
  section(`County intercepts    /    ${heard(bits)} of 3`)
  for(const id of intercepts)row(targets,id,nameOf(id),has(bits,id)?'Heard':focus===id?'Tracking':'Track')
  const log=archive(bits)
  if(log.length){
    section('Recordings')
    for(const id of log)row(targets,id,titles[id],'Read  /  Play',true)
  }

  places.replaceChildren()
  for(const id of stops){
    if(id===17&&has(bits,17))continue
    row(places,id,landmark[id]||nameOf(id),focus===id?'Tracking':has(bits,id)?'Return':'Track')
    if(id===43&&(has(bits,id)||has(bits,44)||has(bits,45))){
      const next=has(bits,45)||has(bits,44)?44:45
      row(places,next,nameOf(next),focus===next?'Tracking':has(bits,next)?'Replay':'Track')
    }
  }
  const post=$('#post')
  $('#post-tab').hidden=!(has(bits,30)||has(bits,31)||focus===31)
  post.replaceChildren()
  if(!has(bits,31))row(post,31,nameOf(31),focus===31?'Tracking':'Track')
  else{
    for(const {id,name} of houses){
      row(post,id,name,has(bits,id)?'Delivered':focus===id?'Tracking':'Track')
    }
    if(postCount(bits)===3)row(post,35,'Exchange Square',has(bits,49)?'Answered':focus===35?'Tracking':'Track')
  }
  const negatives=$('#negatives')
  const filmed=has(bits,studio)
  $('#film-tab').hidden=!filmed
  negatives.replaceChildren()
  if(filmed){
    for(const p of prints){
      row(negatives,p.id,p.place,has(bits,p.id)?'Exposed':focus===p.id?'Tracking':p.power+'×')
      const image=new Image()
      image.src=proof(p.id)
      image.alt=p.title
      negatives.lastElementChild.prepend(image)
    }
    if(printCount(bits)===3)row(negatives,tray,'Wexler darkroom',has(bits,tray)?'Return':focus===tray?'Tracking':'Develop')
    row(negatives,studio,'Ruth’s envelope','Read',true)
    if(has(bits,tray))row(negatives,tray,notes[tray][0],'Read',true)
  }
  papers.replaceChildren()
  for(const [id,[title,place]] of Object.entries(notes)){
    const found=has(bits,id)
    row(papers,+id,found?title:place,found?'Read':'Find',found)
  }
  $('#notes-tab').textContent=`Notes ${noteCount(bits)}/${Object.keys(notes).length}`
  const tabs=$('#sections').querySelectorAll('button')
  const index=key=>{
    for(const btn of tabs){
      const visible=key===btn.dataset.tab
      btn.setAttribute('aria-pressed',visible)
      $('#'+btn.dataset.tab).hidden=!visible
    }
  }
  for(const b of tabs)b.onclick=()=>index(b.dataset.tab)
  const category=focus===35&&incoming(bits)?'post':focus<0||night.includes(focus)||intercepts.includes(focus)?'targets':
    filmed&&(picture(focus)||focus===tray)?'negatives':focus>=31&&focus<=34?'post':
    stops.includes(focus)||focus===44||focus===45?'places':'papers'
  index(tab??category)
  plot(focus)
  $('#bindings').textContent=touch?'Drag to pan. Pinch to zoom. Tap a point to plot a route. Use the antenna while walking to check your bearing.':
    'Drag or use arrows to pan  ·  Scroll or +/− to zoom  ·  Home to find yourself  ·  R for a bearing  ·  M to close'
  sheet.focus({preventScroll:true})
}
