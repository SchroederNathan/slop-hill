// Sample the same terrain-aware poses used in the browser into editable
// glTF tracks. Keep the resulting masters out of the web download.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {character} from './character.mjs'
import {Clerk} from '../app/cast/clerk.js'
import {Creel} from '../app/cast/creel.js'
import {Toller} from '../app/cast/toller.js'
import {Kit} from '../app/cast/kit.js'
import {clamp} from '../app/cast/rig.js'

const actors={Clerk,Creel,Toller,Kit}
const fps=30
const scenes=[
  ['Listen',5.5,({t})=>({attention:.84,gaze:.86*Math.sin(t*1.36)})],
  ['Walk',6.,({t,name})=>({z:t*(name==='Toller'?.427:.638),attention:.681})],
  ['Reach',3.4,({t})=>({attention:1,strike:t>.436&&t<2.836?(t-.436)/2.4:0,hand:-1})],
  ['Recoil',1.95,({t})=>({hurt:t>.261&&t<1.561?(t-.261)/1.3:0,side:-1})],
  ['Recover',4.4,({t})=>({down:clamp(Math.min(t-.11,4.16-t)),lockFeet:true})],
]
const kitScenes=[
  ['Listen',5.5,({t})=>({ready:.493+.134*Math.sin(t*2.54),pitch:.084*Math.sin(.873*t)})],
  ['Run',3,({t})=>({z:t*4.8,stride:t*4.8/(.7+.074*4.8),moving:4.8})],
  ['Reach',2,({t})=>({ready:.88,strike:clamp((t-.21)/.643),hand:-1})],
  ['Brace',2.4,({t})=>({guard:clamp(Math.min((t-.28)/.36,(2.17-t)/.37)),shock:clamp((t-.81)/.712)})],
  ['Watch',3.4,({t})=>({elapsed:t,inspect:clamp(Math.min((t-.2)/.94,(3.2-t)/.7))})]
]
const names=process.argv.slice(2)
for(const name of names.length?names:Object.keys(actors)){
  const {pose}=await character(name)
  const src=readFileSync('.work/rigs/'+name+'.glb')
  const length=src.readUInt32LE(12)
  const model=JSON.parse(src.toString('utf8',20,20+length))
  assert.equal(model.skins[0].joints.length,pose.order.length)
  const buffers=[src.subarray(28+length)]
  let bytes=buffers[0].length
  function add(array,type,count,min,max){
    const data=Buffer.from(new Float32Array(array).buffer)
    const view={buffer:0,byteOffset:bytes,byteLength:data.length}
    bytes+=data.length
    buffers.push(data)
    model.bufferViews.push(view)
    model.accessors.push({bufferView:model.bufferViews.length-1,componentType:5126,count,type,min,max})
    return model.accessors.length-1
  }
  model.animations=[]
  for(const [clip,duration,scene] of name==='Kit'?kitScenes:scenes){
    const actor=new actors[name](pose.reset().fk())
    const channels=[],samplers=[]
    const frames=Math.ceil(duration*fps)+1
    const times=Array.from({length:frames},(_,i)=>i/fps)
    const input=add(times,'SCALAR',frames,[0],[(frames-1)/fps])
    const data=pose.order.map(()=>({translation:[],rotation:[]}))
    for(let i=0;i<frames*2-1;i++){
      const t=i/(2*fps)
      actor.update(1/(2*fps),{x:0,y:0,z:0,yaw:0,time:t,...scene({t,name})})
      if(i%2)continue
      for(const [index,j] of pose.order.entries()){
        const {rotation,translation}=data[index]
        const q=j.bone.quaternion.toArray()
        const o=rotation.length-4
        const flip=o>=0&&q.reduce((s,x,k)=>s+x*rotation[o+k],0)<0
        rotation.push(...q.map(v=>flip?-v:v))
        translation.push(...j.bone.position.toArray())
      }
    }
    for(const [node,paths] of data.entries()){
      assert.equal(model.nodes[node].name,pose.order[node].bone.name)
      for(const [path,values] of Object.entries(paths)){
        const rotation=path==='rotation',reference=rotation?[0,0,0,1]:model.nodes[node].translation
        if(values.every((x,i)=>Math.abs(x-reference[i%reference.length])<1.e-6))continue
        assert(values.every(Number.isFinite))
        assert.equal(values.length,frames*reference.length)
        const output=add(values,rotation?'VEC4':'VEC3',frames)
        channels.push({sampler:samplers.length,target:{node,path}})
        samplers.push({input,output,interpolation:'LINEAR'})
      }
    }
    model.animations.push({name:clip,channels,samplers})
  }
  model.buffers[0].byteLength=bytes
  const text=Buffer.from(JSON.stringify(model)),pad=(-text.length)&3
  const result=Buffer.alloc(28+text.length+pad+bytes,32)
  result.write('glTF')
  result.writeUInt32LE(2,4)
  result.writeUInt32LE(result.length,8)
  result.writeUInt32LE(text.length+pad,12)
  result.write('JSON',16)
  text.copy(result,20)
  result.writeUInt32LE(bytes,20+text.length+pad)
  result.write('BIN\0',24+text.length+pad)
  Buffer.concat(buffers).copy(result,28+text.length+pad)
  const dest='.work/rigs/'+name+'-motion.glb'
  writeFileSync(dest,result)
  console.log(dest,model.animations.map(x=>x.name+' '+x.channels.length),result.length)
}
