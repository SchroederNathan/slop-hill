import {PI,mat,finishes,add,X,Y,Z,scale} from './build.js'
import {Frame} from './frame.js'
import {loft,turn,trim,rim} from './form.js'
import {ivory,teal,rail,busPoint} from './omnibus.js'
import {rubber,dirty} from './objects.js'

const lamp={...mat('grime',0xe1d6a5),layer:finishes.DOME}
const cup={...mat('iron',0xe3b057,.464),layer:finishes.BRASS}
const amber={...mat('grime',0xe87622,.286),layer:finishes.PULL}
const braid={...mat('grime',0xd4ae83,.164),layer:finishes.PULL}
const ring=[-.728,2.309,.412]
export const release=busPoint(ring)

function gongs(f){
  const bell=new Frame(f,[-.837,2.891,5.381],PI)
  bell.box([0,0,-.062],[.375,.351,.224],teal)
  turn(bell,[0,0,0],Z,[[.132,.023],[.152,.07],[.154,.108],[.123,.158],[.082,.192],[.043,.203],[.018,.207]],cup,22)
  bell.tube([0,0,.198],[0,0,.236],.019,rail,7,.016,true)
  bell.tube([-.158,-.098,.09],[-.056,-.191,.117],.008,rubber,6)
  bell.tube([-.156,-.102,.09],[-.181,-.077,.094],.023,rail,9,.031,true)
  const a=[-.732,2.693,5.366]
  f.tube(a,[-.732,2.73,5.301],.026,cup,8)
  f.cable([ring[0],2.691,1.625],a,.093,.009,dirty,16)
  f.cable([ring[0],2.691,-.801],[ring[0],2.691,-5.361],.089,.009,dirty,16)
  for(const z of [-.801,1.625,-5.361]){
    f.tube([ring[0],2.691,z],[ring[0],3.334,z],.014,rail,8)
    const p=[ring[0],2.691,z]
    f.tube(add(p,X,-.023),add(p,X,.026),.039,cup,12,.039,true)
    f.tube(add(p,Y,-.016),add(p,Y,.009),.025,rubber,7)
  }
  for(const s of [-1,1]){
    const path=Array.from({length:15},(_,i)=>{
      const t=i/14
      return [ring[0],2.578+.113*t*(2-t),ring[2]+s*t*1.213]
    })
    trim(f,path,.012,braid,6,false,X)
    trim(f,[[ring[0],2.581,ring[2]],[ring[0],2.477,ring[2]+s*.028],
      [ring[0],2.405,ring[2]+s*.123],[ring[0],2.351,ring[2]+s*.147],
      [ring[0],2.316,ring[2]+s*.129],[ring[0],2.309,ring[2]+s*.106]],.017,braid,6)
  }
  const p=add(ring,Z,-.137),q=add(ring,Z,.137)
  f.tube(p,q,.035,amber,14,.035,true)
  for(let i=-4;i<=4;i++)f.tube(add(ring,Z,i*.024-.004),add(ring,Z,i*.024+.004),.038,amber,12)
  f.tube(add(ring,Y,.189),add(ring,Y,.294),.027,amber,8,.031,true)
  f.signal(37,ring)
}
export function stopCord(f){
  gongs(f)
  for(const z of [-4.476,-2.272,0,2.285,4.515]){
    const b=[0,3.312,z]
    const rims=[[.353,.104],[.347,.027],[.322,0],[.293,-.009]].map(([size,h])=>
      rim(size,size*1.47,.11,4).map(([x,y])=>add(b,[x,h,-y],1)))
    loft(f,rims,[teal,rail,ivory],{closed:true})
    const globe=turn(f,b,scale(Y,-1),[[.153,0],[.146,.039],[.111,.072],[.063,.093],[.002,.099]],lamp,19)
    trim(f,globe[0],.012,rail,5,true,Y)
    f.light(add(b,Y,-.261),[.593,.33,.097],3.831,37)
  }
  f.light([0,2.829,5.189],[.223,.025,.003],1.873,37)
}

