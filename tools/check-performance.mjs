// Validate actual skinned vertices and the location of the contact frame.
import assert from 'node:assert/strict'
import {character} from './character.mjs'
import {V} from '../app/cast/rig.js'
import {Clerk} from '../app/cast/clerk.js'

import {Creel} from '../app/cast/creel.js'

import {Toller} from '../app/cast/toller.js'
const actors={Clerk,Creel,Toller}
const [name='Clerk']=process.argv.slice(2)
const {mesh,pose,lods,gltf}=await character(name)
const actor=new actors[name](pose)
const probe=process.env.PROBE
const mark=V(),lowest=new Map(),speeds=new Map()
let contactError=0,footMiss
let reach=0,impact=0,foot=0,motion=0,ago,move,below=0,minima
for(const hand of [-1,1]){
  let previous=new Map()
  for(let i=0;i<=720;i++){
    const t=i/60,down=Math.max(0,Math.min(1,t-8,11.7-t))
    const strike=t>3&&t<=5?(t-3)/2:0
    const data={x:0,y:0,z:.682*Math.min(t,3),yaw:0,attention:Math.min(1,t/2),
      pitch:0,time:t,hand,strike,hurt:t>6&&t<7?t-6:0,side:hand,down,lockFeet:down>0}
    actor.update(1/60,data)
    gltf.scene.updateMatrixWorld(true)
    for(const j of pose.order){
      const p=j.at
      assert(Number.isFinite(p.x+p.y+p.z))
      const delta=p.distanceTo(j.bone.getWorldPosition(mark))
      assert(delta<.000001,j.bone.name)
      if(previous.has(j)){
        const d=previous.get(j).distanceTo(p)
        const label=data.hurt?'stagger':strike?'strike':down?'fall':'walk'
        if((speeds.get(label)?.d||0)<d)speeds.set(label,{d,i,bone:j.bone.name})
        if(d>motion){motion=d;move=[hand,i,j.bone.name,p.toArray().map(x=>x.toFixed(2))]}
      }
      previous.set(j,p.clone())
    }
    if(actor.stance.landed>=0)foot++
    for(const f of actor.stance.feet)if(f.planted&&!down){
      const e=pose.at(f.end).distanceTo(f.goal)
      if(e>contactError){contactError=e;footMiss=[i,f.end]}
    }
    if(strike>.001){
      const tip=actor.points[hand>0?0:1]
      if(tip.z>reach){reach=tip.z;ago=[i,strike,tip.toArray()]}
      if(Math.abs(strike-.617)<.003){
        impact+=tip.z
        if(probe)console.log('contact',hand,i,tip.toArray())
      }
    }
    if((i%8===0||i===560)&&hand===1||i===255){
      mesh.geometry=lods[i===560||i===255?0:2].geometry
      const attrs=mesh.geometry.attributes
      for(let k=0;k<attrs.position.count;k++){
        const p=mesh.getVertexPosition(k,mark)
        const id=mesh.skeleton.bones[attrs.skinIndex.getX(k)].name
        if(p.y<(lowest.get(id)?.y||-.004))lowest.set(id,{y:p.y,i})
        if(p.y<below){
          below=p.y
          minima=[i,mesh.skeleton.bones[attrs.skinIndex.getX(k)].name,p.toArray()]
        }
      }
    }
  }
}
console.log({name,reach,impact:impact/2,ago,foot,contactError,footMiss,motion,move,below,minima})
if(probe)console.log(lowest,speeds)
if(!probe){
  assert(motion<.18)
  assert(below>-.025)
  assert(foot>5&&contactError<.001)
  assert(impact>2.63)
}
