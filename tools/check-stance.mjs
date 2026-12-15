import assert from 'node:assert/strict'
import {V,Y} from '../app/cast/rig.js'
import {Stance,boots} from '../app/cast/stance.js'
import {character} from './character.mjs'

const {pose}=await character('Clerk')
const ramp=(x,y,z)=>Math.sin(x*1.364)*.075+Math.sin(z*1.18)*.121
const step=(x,y,z)=>Math.min(1.296,Math.max(0,Math.floor(z/.356)*.162))
const flat=()=>0
for(const [hz,terrain,speed] of [[60,flat,.623],[60,flat,.92],[30,ramp,.71],[120,step,.62],[60,step,.93]]){
  const gait=new Stance(boots())
  const history=new Map()
  const dt=1/hz
  let x=0,z=0,turn=0,foot=0,patches=0,travel=0,snap=0,lock=0,settle=0,maxDy=0,hip=0
  const delta=V()
  for(let i=0;i<28*hz;i++){
    const t=i/hz
    const moving=t<12||t>=15&&t<22||t>24
    if(t>7&&t<9||t>12.65&&t<14.3||t>18&&t<19)turn+=1.073*dt
    if(moving){
      z+=Math.cos(turn)*dt*speed
      x+=Math.sin(turn)*dt*speed
    }
    const state={x,y:terrain(x,0,z),z,yaw:turn}
    gait.advanceFeet(dt,state,terrain)
    pose.reset()
    pose.offset('Hips',.049*gait.lean,-.101+.035*gait.load,.025)
    pose.rotate('Hips',-.029,.136*gait.swing,-.074*gait.lean)
    pose.fk()
    gait.solve(pose,'Hips')
    pose.fk()
    const at=pose.at('Hips').y+state.y
    if(i)maxDy=Math.max(maxDy,Math.abs(at-hip))
    hip=at
    settle=Math.max(settle,gait.sink)
    if(gait.landed!==-1)foot++
    for(const f of gait.feet){
      const pos=pose.at(f.end)
      snap=Math.max(snap,pos.distanceTo(f.goal))
      const ground=delta.set(0,-f.y,0).applyQuaternion(f.orient).add(pos).applyAxisAngle(Y,turn).add(gait.origin)
      const last=history.get(f)
      if(f.planted&&last?.planted){
        patches++
        lock=Math.max(lock,last.p.distanceTo(ground))
      }
      if(last)travel=Math.max(travel,last.p.distanceTo(ground))
      history.set(f,{p:ground.clone(),planted:f.planted})
    }
  }
  console.log({hz,terrain:terrain.name,speed,foot,patches,snap,lock,travel,settle,maxDy})
  assert(foot>31&&foot<104&&patches>hz*20)
  assert(lock<.0001&&snap<.0001&&travel<.36&&maxDy<.04)
}
