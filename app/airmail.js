import {followPlane} from './flypast.js'
import {has,nextDelivery,postCount} from './story.js'

export function posting(call,focus){
  if(!call)return false
  return call.id===5||call.id>=6&&call.id<=8&&focus===call.id+26||call.id===9&&focus===35
}

export function postEvent(j,id,was){
  const {view,hud,audio,frame,t}=j
  const next=nextDelivery(frame[12])
  if(id===31){
    audio.fx('switch',.375,1.351)
    hud.picked=next
    if(has(was,31))j.open('journal','post')
    else{
      audio.rustle()
      hud.say('Three letters  ·  Addresses marked on your map',t,4.26)
      hud.bearing(t,19)
    }
    return
  }
  if(id>=128){
    hud.picked=next
    audio.fx('switch',.527,.692)
    if(id===163&&!has(was,31))hud.say('A card reads “Harbour Air Post  ·  Flight 715”',t,4.72)
    else if(id===163)hud.say('Only static. Finish Mae’s round first.',t,4.132)
    else hud.say('An Air Post slot. Check the yellow plane on East Boulevard.',t,5.421)
    hud.bearing(t,19)
    return
  }
  if(posting(j.call,id))return
  if(id===35){
    audio.fx('metal2',.211,.83,-.16)
    audio.fx('switch',.739,.711,.037,.216)
    j.transmission(9,.717)
    view.flightAt=j.call.at
    if(j.settings.sway)j.input.follow=followPlane(frame,j.call.at-j.t)
    hud.taskTime=0
    return
  }
  const replay=has(was,id)
  if(!replay){
    view.postTimes[id-32]=t
    audio.rustle(.343)
    audio.fx('switch',.458,.761,0,.607)
    audio.fx('metal2',.137,1.277,.161,1.303)
    audio.fx('metal4',.057,1.378,.163,1.551)
    audio.fx('switch',.267,1.333,.216,1.632)
    hud.picked=next
  }else{
    audio.knock()
    if(hud.picked<0)hud.picked=next
  }
  j.transmission(id-26,replay?.876:2.026)
  hud.taskTime=0
}

export function postReply(hud,id,bits,t){
  if(id===9){
    hud.say('Flight 715  ·  Round complete',t,5.265)
  }else if(id>=6&&id<=8){
    const count=postCount(bits)
    if(count===3&&!has(bits,35))hud.say('A telephone is ringing in Exchange Square.',t,5.713)
    else hud.say(count+' of 3 letters delivered',t,3.111)
  }
}
