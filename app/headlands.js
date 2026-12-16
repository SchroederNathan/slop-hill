import * as T from 'three'
import {bankHeight} from '../world/sounding.js'
import {random} from '../world/build.js'
import common from './shaders/common.glsl?raw'

// The 4 m relief grid extends far beyond the simulation. The red and green
// channels of the landscape capture already include its own horizon shadows.
const stride=385, half=768, cells=stride*stride
const vs=`
varying vec3 ws;
varying vec2 st;
varying vec2 atlasUV;
varying float colour;
attribute vec3 profile;
void main(){
    ws=position;
    st=position.xz/1536.+.5;
    #ifdef FOREST
      vec2 d=normalize(cameraPosition.xz-ws.xz);
      ws.xz+=vec2(-d.y,d.x)*profile.x;
      ws.y+=profile.y;
      atlasUV=uv;
      colour=profile.z;
    #endif
    gl_Position=projectionMatrix*viewMatrix*vec4(ws,1.);
}`
const fs=`
varying vec3 ws;
varying vec2 st;
varying vec2 atlasUV;
varying float colour;
precision highp sampler2DArray;
uniform sampler2DArray diffuseMaps;
uniform sampler2D relief;
uniform sampler2D treeline;
void main(){
    vec3 rgb=texture(relief,st).rgb;
    rgb=rgb*rgb*(1./2.28);
    #ifdef FOREST
      float alpha=texture(treeline,atlasUV).r;
      if(alpha<.287)discard;
      vec3 spruce=vec3(.0041,.0089,.0084)+min(rgb*vec3(.283,.477,.416),vec3(.06));
      float height=1.-atlasUV.y;
      rgb=spruce*(.39+colour)*(.326+.83*height)*(.73+.47*alpha);
    #else
      vec3 detail=texture(grainMap,(ws.xz+ws.y*vec2(.42,.81))*.087).rgb;
      vec3 normal=normalize(cross(dFdx(ws),dFdy(ws)));
      vec3 k=abs(normal);
      vec2 stratum=vec2(ws.x+ws.z,ws.y+ws.z*.156-ws.x*.082);
      float rock=texture(diffuseMaps,vec3(stratum*.042,24.)).r;
      float grit=texture(diffuseMaps,vec3(stratum*.182,25.)).g;
      float soil=texture(diffuseMaps,vec3(ws.xz*.062,30.)).r;
      float seam=smoothstep(.003,.21,rock)*(.31+rock*.72+grit*.69);
      float bed=.401+1.379*soil;
      float slope=smoothstep(.41,.913,k.y+detail.r*.156);
      rgb*=mix(seam*seam,bed*bed,slope)*(.56+.632*detail.g+.16*detail.r);
      rgb*=mix(vec3(.507,.528,.529),vec3(.96,.993,1.044),smoothstep(-.72,1.931,ws.y+.823*detail.b));
    #endif
    float range=length(ws-cameraPosition);
    float mist=smoothstep(74.,636.,range);
    float valley=(1.-smoothstep(0.,77.,ws.y))*smoothstep(52.,356.,range);
    float depth=.407*mist+.242*valley;
    vec3 dir=normalize(ws-cameraPosition);
    float facing=pow(max(0.,dot(sunDir,dir)),4.);
    vec3 air=mix(vec3(.112,.149,.169),vec3(.269,.226,.175),facing);
    if(mirrorPass>.5)depth=max(depth,.61*smoothstep(0.,241.,range));
    rgb=mix(rgb,air,min(.97,depth));
    gl_FragColor=vec4(rgb*skyGain,1.);
}`
export function coastline(view,data){
  if(data.byteLength!==cells*3)throw Error('Missing coastal relief')
  const field=new Uint16Array(data,0,cells)
  const cover=new Uint8Array(data,cells*2)
  const r=random(82462)
  const height=i=>bankHeight(i%stride*4-half,Math.floor(i/stride)*4-half,field[i]/190-9)
  const terrain=new T.ShaderMaterial({uniforms:view.u,vertexShader:vs,fragmentShader:common+fs,side:T.DoubleSide})
  const forest=new T.ShaderMaterial({uniforms:view.u,vertexShader:vs,fragmentShader:common+fs,side:T.DoubleSide,defines:{FOREST:1}})
  const step=view.mobile?2:1
  const coast=[]
  // In dense fog the far headlands project behind an opaque bank.
  // Retain the full skyline for clear weather, high overlooks and prints.
  view.coastalRange=(eye,mist,mirror)=>{
    const full=view.detail>=2||mist<.35||eye.y>19||view.plate
    const r=(mirror?132:view.eco?154:192)/Math.max(.01,mist)
    for(const {chunk,bounds} of coast)chunk.visible=full||bounds.distanceToPoint(eye)<r
  }
  const geometry=(mat,positions,indices,attr,uv)=>{
    if(!indices.length)return
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    if(attr){
      g.setAttribute('profile',new T.Float32BufferAttribute(attr,3))
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    }
    g.setIndex(indices)
    g.computeBoundingSphere()
    g.boundingSphere.radius+=24
    view.preload?.geometry.add(g)
    const chunk=new T.Mesh(g,mat)
    chunk.renderOrder=mat===terrain?81:82
    g.computeBoundingBox()
    coast.push({chunk,bounds:g.boundingBox.clone().expandByScalar(24)})
    view.add(chunk,0,false)
  }
  // Tile the remote land by 192 metres for frustum rejection. Coordinates on
  // shared edges are read from the same integer-height sample.
  for(let iz=0;iz<stride-1;iz+=48)for(let ix=0;ix<stride-1;ix+=48){
    if(Math.hypot((ix+24)*4-half,(iz+24)*4-half)>876)continue
    const v=[],tri=[],trees=[],br=[],attr=[],uv=[]
    const n=48/step+1
    for(let j=0;j<n;j++)for(let k=0;k<n;k++){
      const x=ix+k*step,z=iz+j*step,c=x+z*stride
      const px=x*4-half,pz=z*4-half
      const y=height(c)
      v.push(px,y,pz)
      if(k===n-1||j===n-1)continue
      if(Math.max(y,height(c+step),height(c+stride*step),height(c+(1+stride)*step)) < -2.05)continue
      const a=j*n+k
      if((x+z)%2)tri.push(a,a+n,a+1,a+1,a+n,a+n+1)
      else tri.push(a,a+n,a+n+1,a,a+n+1,a+1)
      if(y<1.26||cover[c]<12)continue
      const attempts=y>80||Math.hypot(px,pz)>410?1:view.mobile?3:2
      for(let plant=0;plant<attempts;plant++){
        if(r()*255>cover[c]*1.112)continue
        const size=r(4.58,12.461)*(view.mobile?1.26:1)
        const w=size*r(.143,.19),base=trees.length/3
        const off=Math.floor(r(0,4))*.25,t=r(.24,.96)
        const dx=r(),dz=r(),tx=px+step*4*dx,tz=pz+step*4*dz
        const south=height(c+stride*step),east=height(c+step),corner=height(c+(stride+1)*step)
        const yRoot=(x+z)%2?(dx+dz<1?y*(1-dx-dz)+east*dx+south*dz:
          corner*(dx+dz-1)+east*(1-dz)+south*(1-dx)):
          (dx>dz?y*(1-dx)+corner*dz+east*(dx-dz):y*(1-dz)+corner*dx+south*(dz-dx))
        if(yRoot<.47)continue
        for(const [u,v] of [[0,1],[1,1],[1,0],[0,0]]){
          trees.push(tx,yRoot-.841,tz)
          attr.push((2*u-1)*w,(1-v)*size*1.181,t)
          uv.push(off+u*.25,v)
        }
        br.push(base,base+1,base+2,base,base+2,base+3)
      }
    }
    geometry(terrain,v,tri)
    geometry(forest,trees,br,attr,uv)
  }
}
