import {strict as assert} from 'node:assert'
import {chromium} from 'playwright'

const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  const page=await browser.newPage({viewport:{width:720,height:405}})
  await page.goto('http://127.0.0.1:5173/')
  await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready)
  const result=await page.evaluate(async ()=>{
    lab.freeze(true)
    const {random}=await import('/world/build.js')
    const t=lab.view.u.fireTree.value.image.data
    const r=random(8961)
    const hops=[],tests=[]
    let wrong=0,blocked=0,triangleTotal=0
    for(const {p,s,root} of lab.view.fires){
      const end=t[root*4+3],tris=[]
      for(let k=root;k<end;){
        const count=t[k*4+7]
        for(let z=0;z<count;z++)tris.push((k+2+z*3)*4)
        k+=2+3*count
      }
      triangleTotal+=tris.length
      for(let n=0;n<1352;n++){
        const radius=r(.21,6.41),a=r(0,6.283185)
        const x=p[0]+radius*Math.sin(a),z=p[2]+radius*Math.cos(a)
        const y=n%3?p[1]+s*r(-.8,2.46):Math.max(.025,p[1]-.814*s)
        const dx=p[0]+r(-.084,.084)-x,dy=p[1]+r(.223,.592)-y,dz=p[2]+r(-.081,.081)-z
        const sx=1/(dx+3e-7),sy=1/(dy+3e-7),sz=1/(dz+3e-7)
        function hit(k){
          const ex=t[k+4],ey=t[k+5],ez=t[k+6],hx=t[k+8],hy=t[k+9],hz=t[k+10]
          const ux=dy*hz-dz*hy,uy=dz*hx-dx*hz,uz=dx*hy-dy*hx
          const det=ex*ux+ey*uy+ez*uz
          if(Math.abs(det)<1e-7)return false
          const wx=x-t[k],wy=y-t[k+1],wz=z-t[k+2]
          const u=(wx*ux+wy*uy+wz*uz)/det
          if(u<0||u>1)return false
          const qx=wy*ez-wz*ey,qy=wz*ex-wx*ez,qz=wx*ey-wy*ex
          const v=(dx*qx+dy*qy+dz*qz)/det
          if(v<0||u+v>1)return false
          const h=(hx*qx+hy*qy+hz*qz)/det
          return h>.003&&h<.991
        }
        let k=root,h=0,count=0,found=false
        while(k<end&&!found){
          if(++h>(end-root)/2)throw Error("Non-forward escape link")
          const j=k*4
          const ax=(t[j]-x)*sx,bx=(t[j+4]-x)*sx
          const ay=(t[j+1]-y)*sy,by=(t[j+5]-y)*sy
          const az=(t[j+2]-z)*sz,bz=(t[j+6]-z)*sz
          const enter=Math.max(0,Math.min(ax,bx),Math.min(ay,by),Math.min(az,bz))
          const leave=Math.min(1,Math.max(ax,bx),Math.max(ay,by),Math.max(az,bz))
          if(enter<=leave){
            const size=t[j+7]
            if(size===0){k+=2;continue}
            for(let l=0;l<size;l++){
              count++
              if(hit(j+8+12*l)){found=true;break}
            }
          }
          k=t[j+3]
        }
        if(found!==tris.some(hit))wrong++
        if(found)blocked++
        hops.push(h)
        tests.push(count)
      }
    }
    function data(a){
      a.sort((x,y)=>x-y)
      return {mean:Math.round(a.reduce((a,b)=>a+b)/a.length),p95:a[Math.floor(a.length*.95)],max:a.at(-1)}
    }
    return {rays:hops.length,triangleTotal,wrong,blocked,nodes:data(hops),intersections:data(tests)}
  })
  console.log(result)
  assert.equal(result.wrong,0)
  assert(result.nodes.p95<84)
  assert(result.blocked>60)
}finally{await browser.close()}
