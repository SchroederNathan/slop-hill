import assert from 'node:assert/strict'
import {character} from './character.mjs'
import {Clerk} from '../app/cast/clerk.js'
import {Creel} from '../app/cast/creel.js'

import {Toller} from '../app/cast/toller.js'
const actors={Clerk,Creel,Toller}
for(const [name,Type] of Object.entries(actors)){
  const {pose}=await character(name)
  let contacts=0,miss=0,where=0,bad=0,slide=0
  const sample=(x,y,z)=>Math.sin(.856*x+.72*z)*.154+.072*Math.cos(x*1.21)
  for(const scale of [.943,1.071])for(const hz of [30,60,110]){
    const actor=new Type(pose,scale)
    let x=0,z=0,yaw=.523,state,old=new Map()
    for(let i=0;i<hz*32;i++){
      const t=i/hz
      const speed=t>6&&t<10||t>21&&t<25?0:.68+.217*Math.cos(1.713*t)
      if(!speed)yaw+=2.32*Math.sin(.719*t)/hz
      else yaw+=.894*Math.sin(.741*t)/hz
      x+=Math.sin(yaw)*speed/hz
      z+=Math.cos(yaw)*speed/hz
      const strike=t>22.4&&t<24.4?(t-22.4)/2:0
      state={x,y:sample(x,0,z),z,yaw,time:t,seed:.53,attention:t>14?.9:.2,
        gaze:.421*Math.cos(1.32*t),strike,hurt:t>16&&t<17?t-16:0,side:-1}
      actor.update(1/hz,state,sample)
      const g=actor.stance
      for(const f of g.feet){
        if(!f.planted){old.delete(f);continue}
        contacts++
        const a=pose.at(f.end)
        const d=a.distanceTo(f.goal)
        const last=old.get(f)
        if(last)slide=Math.max(slide,last.distanceTo(f.here))
        old.set(f,f.here.clone())
        if(d>.0001){
          if(process.env.PROBE&&bad<3)console.log('low',f.end,i,g.sink,g.height-g.origin.y,g.constraint,
            pose.at(f.upper).distanceTo(f.goal),pose.bones[f.lower].length+pose.bones[f.end].length,
            pose.at(f.upper).toArray(),f.goal.toArray())
          bad++
        }
        if(d>miss){miss=d;where=[i,t,f.end,scale]}
      }
    }
  }
  console.log({name,contacts,miss,bad,slide,where})
  if(!process.env.PROBE)assert(slide<.00001&&miss<.003)
}
