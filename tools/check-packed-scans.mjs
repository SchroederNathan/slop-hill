import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {MeshoptDecoder} from 'meshoptimizer/decoder'
import catalogue from '../world/catalogue.js'
import bundles from '../world/bundles.js'
import {decode,compactScan} from '../app/scans.js'
const data=Buffer.concat(bundles.map(b=>readFileSync('public/salvage/'+b.file)))
await MeshoptDecoder.ready
// Reconstruct every attribute used by the cutout, sun, torch and
// colour shaders from the compact buffers, including the moving spools.
let pos=0,n=0,before=0,after=0
const size=g=>[...new Set(Object.values(g.attributes).map(a=>a.array.buffer))].reduce((s,b)=>s+b.byteLength,0)
for(const [name,{lods}] of Object.entries(catalogue)){
  for(const lod of lods){
    const mesh=decode(data,lod),a=decode(data,lod).attributes
    const dynamic=name==='filmstrip_projector_8mm'
    mesh.computeBoundingBox()
    const box=mesh.boundingBox.clone()
    before+=size(mesh)
    compactScan(mesh,dynamic?null:lod.factor)
    assert(mesh.boundingSphere&&box.equals(mesh.boundingBox))
    after+=size(mesh)
    const b=mesh.attributes
    assert(!b.chart)
    assert(b.uv.array instanceof Int16Array)
    assert(b.position.array instanceof (dynamic?Float32Array:Int16Array))
    for(let i=0;i<lod.n;i++){
      const code=b.ink.getX(i)
      assert.equal(code===0,dynamic)
      const f=code?code/8192:1
      for(let j=0;j<3;j++){
        if(a.position.getComponent(i,j)!==b.position.getComponent(i,j)*f)throw Error(name+' altered vertex '+i)
        if(a.normal.getComponent(i,j)!==b.normal.getComponent(i,j))throw Error(name+' altered normal '+i)
        assert.equal(a.ink.getComponent(i,j),255)
      }
      for(let j=0;j<2;j++){
        if(a.uv.getComponent(i,j)!==b.uv.getComponent(i,j)/4096)throw Error(name+' altered UV '+i)
        const packed=b.ink.getComponent(i,j+1)*(j?128:-128)/32767
        if(a.chart.getComponent(i,j)!==packed)throw Error(name+' altered chart '+i)
      }
      assert.equal(a.ink.getW(i),b.ink.getW(i))
    }
    pos+=lod.n;n++
  }
}
assert(after<before*.65)
console.log({pos,n,before,after,save:before-after})
