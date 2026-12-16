import * as T from 'three'
import {releaseArray} from './geometry.js'

// Three culls and sorts against the object's own sphere. Select its
// subrange just before drawing, after the camera has chosen a detail level.
function selectRange(renderer,scene,camera,geometry){
  const {offset,start,count}=this.district
  geometry.setDrawRange(offset+start,count)
}

export function districtRange(mesh,start,count){
  const range=mesh.district
  if(!range)return mesh.geometry.setDrawRange(start,count)
  range.start=start
  range.count=count===Infinity?range.length:count
}

function share(items,begin,end,vertices,elements){
  const geometry=new T.BufferGeometry()
  const layout=items[begin].mesh.geometry.attributes
  for(const name in layout){
    const {array,itemSize,normalized}=layout[name]
    const data=new array.constructor(vertices*itemSize)
    geometry.setAttribute(name,new T.BufferAttribute(data,itemSize,normalized))
  }
  const indices=new Uint16Array(elements)
  geometry.setIndex(new T.BufferAttribute(indices,1))
  geometry.boundingBox=new T.Box3()
  let base=0,next=0
  function bind(mesh,offset){
    const source=mesh.geometry
    const length=source.index.count
    mesh.boundingSphere=source.boundingSphere
    mesh.district={offset,start:0,count:length,length}
    mesh.geometry=geometry
    mesh.onBeforeRender=selectRange
  }
  function append(index){
    const start=next,a=index.array
    for(let i=0;i<a.length;i++)indices[next++]=base+a[i]
    releaseArray(a)
    return start
  }
  for(let i=begin;i<end;i++){
    const {mesh,cover,split}=items[i]
    const g=mesh.geometry
    geometry.boundingBox.union(g.boundingBox)
    for(const name in layout){
      const a=g.attributes[name].array
      geometry.attributes[name].array.set(a,base*g.attributes[name].itemSize)
      releaseArray(a)
    }
    const start=append(g.index)
    bind(mesh,start)
    if(split)bind(split.special,start)
    if(cover)bind(cover.mask,append(cover.mask.geometry.index))
    base+=g.attributes.position.count
  }
  geometry.boundingSphere=geometry.boundingBox.getBoundingSphere(new T.Sphere())
}

// Keep each building, sign, pane and patch of grass independently visible.
// Combine only storage, after all CPU readers have finished with the data.
// The last unsigned short is reserved for primitive restart in WebGL 2.
export function packDistricts(buildings){
  const layouts=new Map()
  for(const item of buildings){
    const g=item.mesh.geometry
    if(g.attributes.position.count>=65535)continue
    const layout=Object.keys(g.attributes).join(',')
    if(!layouts.has(layout))layouts.set(layout,[])
    layouts.get(layout).push(item)
  }
  for(const items of layouts.values()){
    let begin=0
    while(begin<items.length){
      let end=begin,vertices=0,elements=0
      while(end<items.length){
        const {mesh,cover}=items[end]
        const count=mesh.geometry.attributes.position.count
        if(vertices+count>=65535)break
        vertices+=count
        elements+=mesh.geometry.index.count+(cover?cover.mask.geometry.index.count:0)
        end++
      }
      if(end-begin>1)share(items,begin,end,vertices,elements)
      begin=end
    }
  }
}
