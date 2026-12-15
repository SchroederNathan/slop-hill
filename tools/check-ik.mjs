import assert from 'node:assert/strict'
import {character} from './character.mjs'
import {V,rot,clamp,sides,Spring} from '../app/cast/rig.js'

const {pose,gltf}=await character('Clerk')
let error=0,angular=0,frame=0,length=0,tests=0
for(const [side,s] of sides)for(const names of [['Hip','Knee','Ankle'],['Shoulder','Elbow','Wrist']]){
  const [a,b,c]=names.map(k=>k+s)
  const l=pose.bones[b].length,r=pose.bones[c].length
  for(let i=1;i<3201;i++){
    pose.reset()
    const t=i*1.371
    pose.rotate('Hips',Math.sin(t),Math.sin(t*.36),Math.cos(.48*t))
    pose.offset('Hips',.13*side*Math.cos(t),.471*Math.sin(2*t),-.07)
    pose.rotate('Belly',.04,Math.sin(t*.104),0)
    pose.rotate('Chest',-.13,.27*Math.sin(1.3*t),.023)
    pose.fk()
    const root=pose.at(a).clone(),d=V(Math.sin(73*t),Math.cos(t*.912),Math.cos(3.17*t)).normalize()
    const goal=root.clone().addScaledVector(d,1.28*(.50+.5*Math.cos(t*.731)))
    const face=rot(.37,1.6*Math.sin(t*.778),-.91)
    const ideal=root.clone().addScaledVector(d,clamp(root.distanceTo(goal),Math.abs(l-r)+.00001,l+r-.00001))
    pose.solve(a,b,c,goal,i%13?V(.11,0,1):d,face,1,.67*Math.cos(4*t))
    const fc=pose.at(c)
    error=Math.max(error,fc.distanceTo(ideal))
    angular=Math.max(angular,pose.bones[c].world.angleTo(face))
    length=Math.max(length,Math.abs(pose.at(b).distanceTo(root)-l),Math.abs(fc.distanceTo(pose.at(b))-r))
    if(i%8===1){
      gltf.scene.updateMatrixWorld(true)
      frame=Math.max(frame,fc.distanceTo(pose.bones[c].bone.getWorldPosition(V())))
    }
    tests++
  }
}
console.log({tests,error,angular,frame,length})
assert(error<.000001&&length<1e-8&&angular<.00001&&frame<.000001)
for(const hz of [15,30,60,120]){
  const s=new Spring()
  for(let i=0;i<hz;i++)s.drive(1,19,1/hz,.53)
  assert(Math.abs(s.x-1)<.001)
}
