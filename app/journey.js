import {Display} from './display.js'
import {Presentation} from './presentation.js'
import {showPrints,filmEvent,finalPrint} from './wexler.js'
import {Listening} from './listening.js'
import {NorthRail} from './north-rail.js'
import {Offshore} from './offshore.js'
import {opening} from './opening.js'
import {FinalReturn} from './final-return.js'
import {NightShift} from './shift.js'
import {frameEvidence} from './inspection.js'
import {atReceiver} from './receiver-view.js'
import {mistAt} from './climate.js'
import {PhotoMode} from './photo-mode.js'
import {CameraKit} from './photographs.js'
import {Optics} from './optics.js'
import {ring} from './stop.js'
import {postEvent,postReply,posting} from './airmail.js'
import {arrival} from '../world/channel.js'
import {ticks,followFloat} from './tally.js'
import {Controls} from './controls.js'
import {fieldGuide} from './field-guide.js'
import {Checkpoint,savePreferences} from './save.js'
import {Hud} from './hud.js'
import {QuayAudio} from './audio.js'
import {notes,has,intercepts,recorded,heard,current,calls,titles,endings} from './story.js'
import {logbook} from './chart.js'
import voices from '../world/voices.js'
import {Survival} from './survival.js'
import {echo,clearEchoes,seeScreen} from './echoes.js'
import {clamp,random} from '../world/build.js'

const $=s=>document.querySelector(s),all=s=>document.querySelectorAll(s)
const playing=()=>document.documentElement.dataset.mode==='play'
const step=1/60
const pi=Math.PI

export class Journey {
  constructor(sim,world,view,settings,frame){
    this.sim=sim
    this.world=world
    this.view=view
    this.settings=settings
    this.display=new Display(this)
    this.presentation=new Presentation()
    this.frame=frame
    this.audio=new QuayAudio(world)
    this.offshore=new Offshore(this.audio)
    this.save=new Checkpoint(world)
    this.hud=new Hud(world)
    this.listening=new Listening()
    this.input=new Controls(playing,(code,event)=>this.command(code,event),settings,view.mobile)
    this.optics=new Optics(this.input,view)
    this.photos=new CameraKit(this)
    this.studio=new PhotoMode(this)
    this.shift=new NightShift(this)
    this.rail=new NorthRail(this)
    this.survival=new Survival(this)
    this.coda=new FinalReturn(this)
    this.t=0
    this.accum=0
    this.lastSave=0
    this.prev=performance.now()
    this.started=this.frozen=false
    this.mode='loading'
    this.history=[]
    this.weather=random(118)
    this.storm=36.751
    this.showTitle=true
    this.bindMenus()
    this.apply()
    this.resize()
    addEventListener('resize',()=>this.resize())
    addEventListener('pagehide',()=>this.checkpoint())
  }
  checkpoint(){
    if(!this.started)return
    this.save.update(this.frame,this.hud.picked)
    this.lastSave=this.t
  }
  returnToLight(){
    this.coda.reset()
    clearEchoes(this.view)
    this.rail.finish()
    this.call=null
    this.audio.stopVoice()
    this.frame=this.save.resume(this.sim,true)
    this.input.clear()
    this.input.tune(false)
    this.listening.reset()
    this.shift.reset()
    this.receiverShot=null
    this.view.temporal.stable=0
    this.survival.reset()
    this.survival.animate(0)
    this.hud.bearing(this.t)
    this.hud.say(this.save.rest?.name??'Morrow Quay',this.t,2.8)
    this.checkpoint()
  }
  apply(){
    const s=this.settings,o=this.view.options
    if(s.weather!==o.weather){
      this.view.temporal.stable=0
      o.weather=s.weather
      this.audio.thunderAt=Infinity
      this.flash=null
      this.view.u.lightning.value=0
    }
    if(o.mist!==mistAt(s.fog))this.view.temporal.stable=0
    o.mist=mistAt(s.fog)
    $('#fog-value').textContent=s.fog?s.fog+'%':'Off'
    $('#fog').setAttribute('aria-valuetext',$('#fog-value').textContent)
    o.exposure=1.85*s.brightness/100
    o.bounce=s.gi
    o.bloom=s.bloom?.111:0
    o.water=s.reflection!=='off'
    o.rays=s.fireShadows
    o.flashes=s.flashes
    o.sway=s.sway
    this.audio.set(s.volume/100)
    for(const key in s){
      const el=$('#'+key)
      if(el.type==='checkbox')el.checked=s[key]
      else el.value=s[key]
      if(el.type==='range')el.style.setProperty('--mark',100*(s[key]-el.min)/(el.max-el.min)+'%')
    }
    this.display.sync()
    $('#mute use').setAttribute('href',s.volume?'#audio':'#silent')
    $('#mute').setAttribute('aria-label',s.volume?'Mute sound':'Unmute sound')
    this.refresh=4
  }
  resize(){
    if(this.photos.working)this.photos.abort()
    this.openField=innerHeight>innerWidth?75:this.showTitle?58:61
    this.optics.projection(this.openField)
    this.display.pace.reset()
    this.display.resize()
    if(this.studio.active)this.studio.print.update()
    this.refresh=6
  }
  bindMenus(){
    for(const el of all('[data-open]'))el.onclick=()=>this.open(el.dataset.open)
    for(const el of all('[data-resume]'))el.onclick=()=>this.resume()
    for(const el of all('[data-back]'))el.onclick=()=>this.back()
    $('#enter').onclick=()=>this.start(!this.save.pose)
    $('#new').onclick=()=>this.open('confirm')
    $('#reset').onclick=()=>this.start(true)
    $('#recover').onclick=()=>{
      this.returnToLight()
      this.resume()
    }
    $('#quit').onclick=()=>{
      this.checkpoint()
      this.audio.stopVoice()
      this.call=null
      this.started=false
      this.frame=this.sim.spawn()
      this.toTitle()
    }
    $('#mute').onclick=()=>{
      if(this.settings.volume){this.beforeMute=this.settings.volume;this.settings.volume=0}
      else this.settings.volume=this.beforeMute||70
      this.apply()
      savePreferences(this.settings)
    }
    $('#reload-textures').onclick=()=>{
      this.checkpoint()
      if(!this.save.persisted||!savePreferences(this.settings)){
        $('#texture-status').textContent='Could not save to this browser. Allow storage before reloading.'
        return
      }
      location.reload()
    }
    $('#restore-graphics').onclick=()=>{
      this.display.select(this.settings.quality)
      this.apply()
      this.display.resize()
      savePreferences(this.settings)
    }
    for(const el of all('.preferences input,.preferences select')){
      el.oninput=()=>{
        const s=this.settings
        s[el.id]=el.type==='checkbox'?el.checked:el.type==='range'?+el.value:el.value
        if(el.id==='quality')this.display.select(el.value)
        this.apply()
        if(el.id!=='textures'&&this.display.fields.includes(el.id)){
          this.display.pace.reset()
          this.display.resize()
        }
        savePreferences(s)
      }
    }
  }
  command(code,event){
    if(this.mode==='loading'||this.frozen)return
    if(!playing()){
      if(this.mode==='photo')return this.studio.key(event)
      if(event?.repeat)return
      if(this.mode==='pause-menu'&&code==='KeyX'&&this.studio.available)this.open('photo')
      if(this.mode==='album'){
        if(code==='KeyO')this.back()
        else this.photos.album.key(code)
      }
      if(code==='Enter'&&this.mode==='title'&&!document.activeElement.matches('a,button,input,select'))this.start(!this.save.pose)
      if(code==='Escape'&&this.mode!=='title'||code==='KeyM'&&this.mode==='journal')this.back()
      return
    }
    if(this.coda.active){
      if(code==='pause')this.open('pause-menu')
      if(code==='skip')this.coda.finish()
      return
    }
    if((this.survival.caught||this.input.switches.id)&&code!=='pause')return
    if(code==='leave-watch'){this.rail.finish();return}
    if(this.rail.active&&code==='compass')this.rail.finish()
    if(code==='photo'){
      if(this.studio.available)this.open('photo')
      return
    }
    if(this.photos.command(code))return
    if(code==='album'){this.open('album');return}
    if(['glasses','raise','lower','wider','closer'].includes(code)){
      if(!this.input.tuning)this.optics.command(code)
      return
    }
    if(code==='map')this.open('journal')
    if(code==='pause')this.open('pause-menu')
    if(code==='compass'){
      this.hud.bearing(this.t,13)
      this.audio.ping()
      this.audio.ping(883,.04,.154,.139)
    }
    if(code==='gi'){
      this.settings.gi=!this.settings.gi
      this.apply()
      savePreferences(this.settings)
      this.hud.say('Bounced light '+(this.settings.gi?'on':'off'),this.t,2)
    }
  }
  modeTo(mode){
    const playingNow=mode==='play',title=mode==='title'
    // Preserve an impulse if the map is opened before the next physics tick.
    if(this.mode==='play'&&this.input.buttons&8){
      this.sim.drive(0,0,0,0,8,0)
      this.frame=this.sim.frame()
    }
    if(this.mode==='album')this.photos.album.release()
    const composing=mode==='photo',keep=composing||mode==='album'&&this.studio.active
    if(this.studio.active&&!keep)this.studio.close()
    if(!playingNow&&!keep)this.photos.close()
    if(mode==='pause-menu')$('[data-open=photo]').hidden=!this.studio.available
    // A native-size gradient fading over live WebGL can occupy the browser
    // compositor for several refreshes. Use the CSS easing clock without a
    // painted layer and apply the same gradients in the final print.
    this.entryFade?.cancel()
    this.entryFade=null
    this.view.temporal.u.titleShade.value=0
    $('#shade').hidden=playingNow
    if(playingNow&&this.mode==='title'&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
      this.entryFade=new Animation(new KeyframeEffect(null,[],{duration:650,easing:'ease',fill:'both'}))
      this.entryFade.play()
    }
    this.mode=mode
    this.display.hold()
    document.documentElement.dataset.mode=mode
    $('#intro').hidden=!title
    $('#hud').hidden=!playingNow&&!composing
    $('#overlay').hidden=playingNow||title
    for(const pane of all('#overlay > section'))pane.hidden=pane.id!==mode
    if(!playingNow&&!keep&&this.input.zoom>1){
      this.optics.reset()
      this.optics.projection(this.openField)
      this.view.temporal.stable=0
      this.refresh=3
    }else if(!playingNow&&!keep)this.optics.reset()
    this.input.clear()
    document.activeElement?.blur()
    if(!playingNow){
      this.audio.pause(true)
      this.input.release()
      if(composing)this.studio.open()
      this.checkpoint()
      if(!title){$('#'+mode).scrollTop=0;$('#overlay').scrollTop=0}
    }else{
      this.audio.pause(false)
      this.input.capture()
    }
    this.accum=0
    this.presentation.reset()
    this.prev=performance.now()
  }
  toTitle(){
    this.coda.reset()
    this.history=[]
    this.showTitle=true
    clearEchoes(this.view)
    this.survival.reset()
    this.rail.finish()
    this.offshore.stop()
    this.view.passageAt=null
    this.receiverShot=null
    this.input.tune(false)
    this.listening.reset()
    this.shift.reset()
    this.view.temporal.stable=0
    $('#loading').hidden=true
    $('#title-actions').hidden=false
    $('#enter span').textContent=this.save.pose?'Continue':'Begin'
    $('#new').hidden=!this.save.pose
    this.modeTo('title')
    this.resize()
  }
  open(mode,tab){
    this.history.push(this.mode)
    if(mode==='album')this.reopen=this.photos.active
    this.modeTo(mode)
    if(mode==='album')this.photos.album.open()
    if(mode==='field-guide')fieldGuide(this.input.touch)
    if(mode==='graphics')this.display.sync()
    if(mode==='journal'){
      logbook(this.world,this.frame,this.hud.picked,this.input.touch,id=>{
        this.hud.picked=id
        this.checkpoint()
        this.hud.bearing(this.t,23)
        this.resume()
      },id=>this.read(id),tab)
      $('#log').scrollTop=0
    }
  }
  read(id){
    const track=calls[id],voice=voices[track]
    const paper=voice?[titles[id],voice.speaker,voice.captions.map(v=>v[2]).join('\n\n'),'County exchange   /   Copy '+String(track+1).padStart(2,'0')]:notes[id]
    if(!paper)return
    const [title,place,body,signature]=paper
    $('#read article').scrollTop=0
    const play=$('#replay')
    play.hidden=!voice
    $('#read').classList.toggle('transcript',!!voice)
    play.onclick=voice?()=>{
      this.resume()
      this.transmission(track,.27,false)
    }:null
    $('#read .place').textContent=place
    $('#read h2').textContent=title
    $('#read .writing').textContent=body
    $('#read .signature').textContent=signature
    showPrints(this,id)
    this.open('read')
  }
  back(){
    if(this.mode==='album'&&this.photos.album.back())return
    const reopen=this.mode==='album'&&this.reopen
    const previous=this.history.pop()
    if(!previous||previous==='play'){
      this.resume()
      if(reopen)this.photos.open()
    }
    else this.modeTo(previous)
  }
  resume(){
    this.history=[]
    this.modeTo('play')
  }
  start(fresh){
    this.coda.reset()
    this.rail.finish()
    this.offshore.stop()
    this.view.passageAt=null
    this.audio.start(this.settings.volume/100)
    this.audio.stopVoice()
    this.hud.reset()
    this.showTitle=false
    this.coverTime=null
    clearEchoes(this.view)
    this.started=true
    if(fresh)this.save.reset()
    this.frame=fresh?this.sim.spawn():this.save.resume(this.sim)
    this.survival.reset(true)
    this.survival.animate(0)
    if(!fresh&&this.world.signals.some(s=>s[0]===this.save.picked))this.hud.picked=this.save.picked
    this.view.crossingAt=has(this.frame[12],17)?this.t-arrival:null
    this.printDue=Infinity
    this.view.developAt=this.view.windAt=this.view.bellAt=this.view.returnAt=this.view.stopAt=this.view.flightAt=-Infinity
    this.view.postTimes.fill(-Infinity)
    this.view.roost.reset()
    this.receiverShot=null
    this.input.tune(false)
    this.listening.reset()
    this.shift.reset()
    this.call=null
    this.hud.begin(this.t,fresh)
    this.view.temporal.stable=0
    this.resize()
    this.checkpoint()
    if(!this.save.persisted)this.hud.say('Saving is unavailable in this browser.',this.t)
    this.resume()
  }
  transmission(id,delay=0,onSite=true){
    this.audio.stopVoice()
    this.audio.request('call'+id)
    this.call={id,at:this.t+delay,point:onSite?this.frame.slice(0,3):null}
    this.hud.helpTime=this.hud.guideTime=0
    this.hud.taskTime=this.t+5.2
  }
  event(id,was){
    const {audio,hud,t}=this
    if(id===hud.picked)hud.picked=-1
    if(id>=31&&id<=34||id>=160&&id<=162||id===49)return postEvent(this,id,was)
    if(filmEvent(this,id,was))return
    if(id===37){
      if(t-this.view.stopAt>.857){
        this.view.stopAt=t
        ring(audio)
        hud.helpTime=hud.guideTime=hud.taskTime=0
      }
      return
    }
    if(id===17){
      audio.fx('switch',.42,1.48)
      audio.ping(523.25,.036,1.13,.12)
      audio.ping(659.26,.044,1.21,.33)
      hud.picked=18
      hud.say('A tin launch   ·   Take it to Landing Three',t,4.4)
      hud.bearing(t,14)
      return
    }
    if(id===18){
      if(this.call?.id===5)return
      const replay=has(was,18)
      if(!replay){
        this.view.returnAt=t
        audio.depart()
      }
      this.transmission(5,replay?.12:1.55)
      hud.taskTime=0
      return
    }
    if(id>=128){
      const blocked=id-128
      audio.fx('switch',.511,.694)
      const [target,message]=blocked===18?[17,'There’s a little tin launch in the diner window.']:
        blocked===29?[28,'A blue float is still down. Look for a note on the auction floor.']:
        blocked===15?[current(was),'Three jacks are open. Find the bed, the car and the locker.']:
        blocked===26?[15,'The book hasn’t come up from the exchange yet.']:
        [35,'A telephone is ringing in Exchange Square.']
      hud.say(message,t,5.94)
      hud.picked=target
      hud.bearing(t,17)
      return
    }
    if(id===29){
      if(!has(was,29)){
        this.view.windAt=t
        hud.taskTime=hud.guideTime=hud.helpTime=0
        if(this.settings.sway)this.input.follow=followFloat(this.frame)
        audio.fx('creak',.57,.642)
        for(const [i,at] of ticks.entries())audio.fx('metal'+i%6,.077,1.569+.122*Math.sin(i),0,at)
        audio.fx('clang0',.173,.913,0,3.396)
        for(let j=0;j<3;j++)audio.ping(392*[1,1.499,2][j],.061,2.23,3.541+.157*j)
      }
      hud.say('Seven boats out. Seven boats home.',t,5.477)
      return
    }
    if(endings.includes(id))return this.coda.begin(id)
    if(id===68){
      this.view.roost.flee(t,'horn')
      audio.fx('signal',.866,1,.08)
      for(let i=0;i<3;i++)audio.fx('reply',.253-i*.062,.85+i*.167,[-.63,.33,.72][i],3.32+i*.456)
      return
    }
    if(id===21){
      audio.fx('switch',1.04,.58)
      audio.fx('creak',.482,.72,0,.38)
      for(let i=0;i<2;i++)audio.ping(659.26,.045,1.24,1.23+i*.327,.994)
      hud.helpTime=hud.guideTime=hud.taskTime=0
      return
    }
    if(calls[id]!=null){
      const track=calls[id]
      if(this.call?.id===track)return
      if(intercepts.includes(id))audio.ping(839,.041)
      if(id===27)audio.fx('clang0',.266,.557,0,.234)
      if(id===15){
        audio.fx('switch',.971,.657)
        for(let i=0;i<2;i++)audio.ping(412,.061,.39,.126+i*.44,.996)
      }
      if(id===35){
        audio.fx('metal2',.213,.81,-.26)
        audio.fx('switch',.72,.716,.034,.239)
      }
      this.transmission(track,id===35?.594:id===15?.894:.276)
      if(recorded[id])hud.say(recorded[id]+'   ·   Entered in the book',t,3.8)
      return
    }
    if(id===44){
      this.rail.begin()
      return
    }
    if(id===45&&!has(was,44)){
      hud.picked=44
      hud.bearing(t,21)
    }
    if(id===43&&!has(was,45)){
      hud.picked=45
      hud.bearing(t,21)
    }
    if(notes[id]){
      audio.rustle()
      this.read(id)
    }
  }
  broadcast(){
    const {audio,t,call,hud}=this
    if(!call){echo(this,null,0);hud.speech(-1,0,false);return}
    const {id,at}=call
    const elapsed=Math.max(call.previous??-Infinity,t-at)
    const s=elapsed<0?elapsed:audio.follow(call,elapsed)
    echo(this,call,s)
    call.previous=s
    hud.speech(id,s,this.settings.subtitles||call.fallback||!audio.available)
    if(s>voices[id].duration){
      audio.stopVoice()
      this.call=null
      const bits=this.frame[12]
      if(id===5)hud.say('The tin launch   /   Delivered',t,5.77)
      if(id===4)hud.say('The sector light is turning again.',t,4.8)
      if(id===9)hud.say(this.input.touch?'Check the exchange book on your map.':'M   ·   Check the exchange book',t,5.73)
      if(intercepts.includes(id))hud.say(heard(bits)===3?'All three intercepts   ·   A new entry is open at St. Clair.':
        heard(bits)+' of 3 county intercepts',t,5.28)
      postReply(hud,id,bits,t)
      if(!this.coda.active)hud.bearing(t,17)
    }
  }
  tick(dt){
    const {view,input,sim,hud,audio}=this
    this.accum+=dt
    const before=this.frame
    this.rail.input()
    // Browser timestamps can be rounded to 0.1 ms. Count a tick that
    // falls in that window and keep the signed remainder so we never
    // accumulate a time advantage or alternate zero and two steps.
    const ticks=Math.max(0,Math.floor((this.accum+.0001)/step))
    const flags=ticks?this.survival.controls(before):0
    for(let i=0;i<ticks;i++){
      if(this.coda.active)sim.drive(0,0,0,0,flags,0)
      else if(this.rail.active)this.rail.hold(sim)
      else input.drive(sim,flags)
    }
    this.accum-=ticks*step
    const f=this.frame=ticks?sim.frame():before
    this.presentation.update(before,f,ticks,Math.max(0,this.accum)/step,input,
      !this.rail.active&&!this.coda.active&&!view.atScreen&&!input.follow)
    if(this.survival.step(dt,before)){this.draw();return}
    this.listening.update(this,before)
    this.shift.update(before)
    if(f[121]!==before[121]){
      input.tune(!!f[121])
      audio.fx('switch',.626)
      if(f[121]){
        this.photos.close()
        this.optics.reset()
        this.optics.projection(this.openField)
        this.call=null
        audio.stopVoice()
      }
    }
    if(before[126]&&!f[126]){
      audio.fx('switch',.75,.883)
      hud.say('Mercy Pier',this.t,2.4)
    }
    if(f[11]!==before[11])audio.fx('switch',.746,f[11]?1:.88)
    if(f[15]!==before[15]){
      this.event(f[14],before[12])
      this.checkpoint()
    }
    if(this.t-this.lastSave>2.61)this.checkpoint()
    this.broadcast()
    if(this.coda.active)this.coda.tick()
    if(playing()&&this.t>=this.printDue)finalPrint(this)
    if(!playing())return
    if(this.t>this.storm&&view.u.rain.value>.442){
      this.flash=this.t
      this.storm+=this.weather(37,96)
      if(audio.ctx)audio.thunderAt=audio.ctx.currentTime+this.weather(1.9,5.3)
    }
    const s=this.t-(this.flash??-10)
    view.u.lightning.value=this.settings.flashes?.657*Math.exp(-s*9)+.73*Math.exp(-Math.abs(s-.24)*14):0
    this.optics.update(dt,this.openField,this.rail.active?view.camera.rotation.y:f[3],this.settings.sway)
    if(this.photos.active)this.photos.compose()
    this.draw()
    if(this.photos.active)this.photos.draw()
    this.offshore.update(view,!!f[133]||view.highWater)
    audio.update(this.coda.active?this.coda.listener:f,this.t,view.room,view.u.rain.value,!!this.call,view.u.reelAge.value,this.t-view.flightAt,
      view.heard,view.u.immersed.value?2:view.highWater?1:0)
    if(!f.panel.id&&!this.coda.active)hud.draw(f,this.t,view.camera,input.touch,this.rail.active||this.call&&calls[f[13]]===this.call.id||posting(this.call,f[13])||this.t<this.printDue&&Number.isFinite(this.printDue))
  }
  draw(){
    const {frame,t,view}=this
    const eye=this.frozen?frame:this.presentation.pose(frame)
    const c=view.camera
    c.position.fromArray(eye)
    let pitch=eye[4],yaw=eye[3],roll=0
    const fade=Math.max(frame[126]<0?1-Math.abs(1+frame[126]):0,
      !this.showTitle&&!this.frozen?this.survival.darkness:0)
    if(fade||this.lastFade){
      $('#black').style.transition='none'
      $('#black').style.opacity=String(fade)
      this.lastFade=fade
      if(fade>.84)view.temporal.stable=0
    }
    if(!this.frozen&&frame[126]){
      if(this.settings.sway)roll=.011*Math.sin(frame[127])+.003*Math.sin(t*2.2)
    }else if(!this.frozen&&this.settings.sway&&!frame[121]&&!frame[133]){
      const pace=clamp(eye[5]/4.7),stride=eye[6]*pi,side=pace*Math.sin(stride)
      const steady=1/Math.sqrt(this.input.zoom)
      const breath=Math.sin(t*1.79+eye[6]*.084)*(.0037+eye[7]*.009)*steady
      c.position.y+=Math.sin(stride*2)*.022*pace+breath-eye[8]*.113
      c.position.x+=Math.cos(yaw)*.019*side
      c.position.z-=Math.sin(yaw)*.019*side
      roll=side*.009
      pitch+=(breath*.334+pace*.0038*Math.cos(stride*2)-eye[8]*.021)*steady
    }
    if(!this.frozen&&!this.showTitle&&!frame[126]&&!frame[121]&&!frame[133]&&!this.rail.active){
      const [x,y,z]=this.survival.camera(c.position)
      pitch+=x;yaw+=y;roll+=z
    }
    c.rotation.set(pitch,yaw,roll,'YXZ')
    if(!this.frozen&&this.showTitle)opening(this)
    else if(!this.frozen&&this.coda.active)this.coda.draw()
    else if(!this.frozen&&frame.panel.id)frameEvidence(this)
    else if(!this.frozen&&view.atScreen)seeScreen(this)
    else if(!this.frozen&&this.rail.active)this.rail.draw()
    else if(!this.frozen&&!this.showTitle)atReceiver(this)
    view.render(frame,t)
    if(!this.frozen)this.listening.draw(frame,c)
  }
  update(now){
    const interval=now-this.prev
    const dt=clamp(interval/1000,0,.099)
    this.prev=now
    if(this.frozen||document.hidden)return
    if(this.mode==='photo'){this.studio.render();return}
    if(this.studio.active)return
    if(playing()){
      if(this.photos.working){this.photos.develop();return}
      if(this.entryFade){
        const progress=this.entryFade.effect.getComputedTiming().progress??0
        this.view.temporal.u.titleShade.value=1-progress
        if(progress>=1)this.entryFade=null
      }
      this.display.frame(interval)
      this.t+=dt
      this.tick(dt)
    }else if(this.mode==='title'||this.refresh>0){
      if(this.mode==='title'){
        // Leave the menu interactive at every refresh. Once the initial
        // image settles, render the idle street at most 30 times a second.
        this.t+=dt
        if(this.refresh<=0&&this.t-this.coverTime<1/30-.0005)return
      }
      this.refresh--
      this.draw()
    }
  }
}
