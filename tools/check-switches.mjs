import assert from 'node:assert/strict'
import {Switches} from '../app/switches.js'
import {act} from '../app/encounters.js'

const input=new Switches(),clock=[]
const flags=act.quiet|act.severe|act.shelter
const sim={
  drive(x,y,yaw,tilt,key,dial){
    assert.equal(Math.abs(x)+Math.abs(y)+Math.abs(yaw)+Math.abs(tilt),0)
    assert((key&flags)===flags)
    clock.push([key&~flags,dial])
  },
}
function press(code){
  input.key({code,target:{},preventDefault(){}})
  input.up({code})
}
function ticks(n){
  clock.length=0
  for(let i=0;i<n;i++)input.drive(sim,flags)
  return clock.filter(([code,dial])=>code||dial)
}
for(const id of [1,14,15,26,27]){
  input.id=id
  press('KeyA')
  press('KeyD')
  press('KeyE')
  press('KeyR')
  assert.deepEqual(ticks(120),[[0,-1],[0,1],[4,0],[65536,0]])
  input.press(-1)
  const held=ticks(151)
  assert(held.length>4&&held.length<=24)
  assert(held.every(([code,dial])=>code===0&&dial===-1))
  input.release()
  assert.deepEqual(ticks(55),[])
  input.press(1)
  press('KeyE')
  press('Escape')
  assert.deepEqual(ticks(120),[[32,0]])
  for(let i=0;i<41;i++)input.turn({timeStamp:24*i,deltaY:i<32?4:-7})
  assert.deepEqual(ticks(120),[[0,1],[0,1],[0,1],[0,1],[0,-1]])
  input.clear()
}
console.log('Five mechanisms passed buffered press, release, held step, wheel and cancel.')
