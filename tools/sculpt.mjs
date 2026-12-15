// Inspect the rig without the town, at fixed scale from several angles.
// This uses the compressed geometry, not the intermediate drawing data.
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'

const width=Number(process.env.W||954),height=Number(process.env.H||1100)
const [file,options]=process.argv.slice(2)
const tasks=JSON.parse(options)
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
mkdirSync('.work/shots',{recursive:true})
try{
  const page=await browser.newPage({viewport:{width,height}})
  const errors=[]
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1200))})
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/turntable',route=>route.fulfill({contentType:'text/html',body:
    '<!doctype html><style>html,body,canvas{margin:0;display:block}</style><canvas></canvas>'}))
  await page.goto('http://127.0.0.1:5174/turntable')
  await page.evaluate(async file=>{
    const T=await import('/node_modules/three/build/three.module.js')
    const {GLTFLoader}=await import('/node_modules/three/examples/jsm/loaders/GLTFLoader.js')
    const {MeshoptDecoder}=await import('/node_modules/meshoptimizer/meshopt_decoder.mjs')
    const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/cast/'+file+'.glb')
    const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,innerWidth/innerHeight,.015,50)
    scene.background=new T.Color(0x222629)
    const renderer=new T.WebGLRenderer({canvas:document.querySelector('canvas'),antialias:true,preserveDrawingBuffer:true})
    renderer.setSize(innerWidth,innerHeight)
    renderer.shadowMap.enabled=true
    renderer.shadowMap.type=T.PCFShadowMap
    renderer.toneMapping=T.ACESFilmicToneMapping
    renderer.toneMappingExposure=1.1
    scene.add(gltf.scene)
    const mesh=gltf.scene.children.find(m=>m.isSkinnedMesh)
    const lods=await gltf.parser.getDependencies('mesh')
    const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.61,metalness:.035,side:T.DoubleSide})
    mat.onBeforeCompile=shader=>{
      shader.vertexShader='attribute vec4 _surface; varying vec4 cover;\n'+shader.vertexShader
        .replace('#include <color_vertex>','#include <color_vertex>\n cover=_surface;')
      shader.fragmentShader='varying vec4 cover;\n'+shader.fragmentShader
        .replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb*=.13+.87*cover.g;')
        .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n if(cover.r*255.<2.5)roughnessFactor=.33;')
    }
    mesh.material=mat
    mesh.castShadow=mesh.receiveShadow=true
    mesh.frustumCulled=false
    const bones=Object.fromEntries(mesh.skeleton.bones.map(b=>[b.name,b]))
    scene.add(new T.HemisphereLight(0xe8efff,0x644b42,.98))
    function sun(p,colour,strength,shadows=false){
      const l=new T.DirectionalLight(colour,strength)
      l.position.fromArray(p)
      if(shadows){
        l.castShadow=true
        l.shadow.mapSize.set(3072,3072)
        Object.assign(l.shadow.camera,{near:.01,far:16,top:3,bottom:-1.5,left:-2,right:2})
        l.shadow.camera.updateProjectionMatrix()
        l.shadow.normalBias=.0011;l.shadow.bias=-.000028
      }
      scene.add(l,l.target)
      return l
    }
    sun([-2,4,3],0xffdfbb,2.91,true)
    sun([1.6,3,-1.9],0xc0dbff,4.03)
    sun([2,2,1],0xffba9d,.59)
    window.studio={T,scene,mesh,bones,lods,cam,renderer}
    window.draw=({target=[0,1.104,0],span=2.49,yaw=0,pitch=0,lod=0,pose={},move={},wire=false,exposure=1.11,frame})=>{
      cam.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
        .multiplyScalar(span/(2*Math.tan(cam.fov*Math.PI/360))).add(new T.Vector3(...target))
      cam.lookAt(...target)
      mesh.geometry=lods[lod].geometry
      mesh.skeleton.pose()
      mat.wireframe=wire
      renderer.toneMappingExposure=exposure
      for(const [name,r] of Object.entries(pose))bones[name].rotation.set(...r)
      for(const [name,t] of Object.entries(move))bones[name].position.add(new T.Vector3(...t))
      if(window.beforeDraw)window.beforeDraw(window.studio,frame)
      renderer.render(scene,cam)
      return renderer.info.render.triangles
    }
  },file)
  if(process.env.EVAL)await page.evaluate(process.env.EVAL)
  for(const [name,shot] of Object.entries(tasks)){
    const triangles=await page.evaluate(o=>window.draw(o),shot)
    assert.deepEqual(errors,[])
    console.log(name,triangles)
    await page.screenshot({path:'.work/shots/'+name+'.png'})
  }
}finally{await browser.close()}
