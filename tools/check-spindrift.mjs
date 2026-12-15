import assert from 'node:assert/strict'
import {spindrift} from '../world/spindrift.js'
import {place,sounding,breathAt,mouth} from '../world/sounding.js'
import {flukeEdge} from '../world/humpback.js'
import {len,sub} from '../world/build.js'
import {tide} from '../world/channel.js'

for(const small of [false,true]){
  const wave=(x,z,t)=>tide+.213*Math.sin(t*2.6+x*.11+z*.196)
  const data=spindrift(wave,small)
  for(const v of Object.values(data))assert.ok(v.every(Number.isFinite))
  assert.deepEqual(data,spindrift(wave,small))
  const {root,motion,runoff,triangles,jets,seeds,shape}=data
  assert.equal(jets.length,seeds.length)
  assert.equal(jets.length,shape.length)
  assert(jets.length/4>(small?12000:32500))
  assert(jets.length/4<(small?17000:41200))
  let height=-Infinity,dist=0
  const count=[0,0]
  for(let i=0;i<jets.length;i+=4){
    const t=jets[i+3]
    const k=shape[i+3],duration=seeds[i+2],mist=seeds[i+3]>0
    assert(t>1.5&&t<14&&duration>.27&&duration<3.5)
    assert(seeds[i]>0&&seeds[i]<.25&&k>0)
    if(!mist)continue
    const young=+(t>4)
    count[young]++
    assert(t>=breathAt[young]&&t<=breathAt[young]+.648)
    const start=place(sounding(t,!!young,wave),mouth)
    dist=Math.max(dist,len(sub(start,jets.slice(i,i+3))))
    // Peak of the vertical trajectory under linear drag, compared
    // against a numerical integration to guard against a sign error.
    const g=-9.81*.314,y0=jets[i+1],vy=shape[i+1]-.031
    const end=Math.log((vy-g/k)/(-.031-g/k))/k
    const travel=(1-Math.exp(-k*end))/k
    const apex=y0+vy*travel+.031*end+g*(end-travel)/k
    let y=y0,v=vy,dt=end/800
    for(let j=0;j<800;j++){y+=(v+.031)*dt;v+=(g-v*k)*dt}
    assert(Math.abs(y-apex)<.007)
    height=Math.max(height,apex-tide)
  }
  assert(count.every(x=>x>90))
  assert(height>4&&height<6.6&&dist<.26)
  const cols=small?52:88,n=cols+1
  assert.equal(root.length,146*n*2*3)
  assert.equal(root.length,runoff.length)
  assert.equal(motion.length/4,root.length/3)
  assert.equal(triangles.length,145*cols*6*2)
  for(let i=0;i<triangles.length;i+=3){
    const tri=triangles.slice(i,i+3)
    assert(Math.max(...tri)-Math.min(...tri)<=n+1)
    assert(tri.every(k=>k>=0&&k<root.length/3))
  }
  let gap=0
  for(let i=0;i<root.length/3;i+=n){
    const t=motion[4*i+3]
    const pose=sounding(t,i>=146*n,wave)
    for(let j=0;j<=cols;j++){
      const ix=i+j,p=root.slice(3*ix,3*ix+3)
      const at=place(pose,flukeEdge(2*j/cols-1))
      gap=Math.max(gap,len(sub(at,p)))
      assert(runoff[ix*3+1]>=0&&runoff[ix*3+1]<=1)
      assert(motion[ix*4+1]<0)
      assert.equal(motion[ix*4+3],t)
    }
  }
  console.log({small,droplets:jets.length/4,rows:root.length/(3*n),height,dist,gap})
  assert(gap<.16)
}
