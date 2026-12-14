import {PI,TAU,Y,add,sub,cross,unit,len,scale,mat,mix,plus} from './build.js'

// The four tie points can lie in different planes. Sample a sagging surface
// with radial folds spreading from the seams, then differentiate that surface
// so a soft edge catches the light while the stitch line stays straight.
export function fabric(w,a,b,c,d,colour,sag=.19,depth=.033,pleats=5,wear=null){
  const width=len(sub(a,b)),height=len(sub(a,c))
  const nu=wear?wear.panels*3:Math.max(7*pleats,Math.min(48,Math.ceil(width*12)))
  const nv=Math.max(9,Math.min(32,Math.ceil(height*10)))
  const n=unit(cross(sub(b,a),sub(c,a)))
  const point=(u,v)=>{
    const edge=Math.sin(u*PI),down=Math.sin(v*PI)
    const e=edge+down*.746
    const fold=(u*pleats+.232*Math.sin(4*v+u*6)+v*.16)*TAU
    const corner=(u-.35)*(.46+v)*TAU
    let p=mix(mix(a,b,u),mix(c,d,u),v)
    p=add(p,Y,-sag*e*.728)
    const wrinkle=(Math.sin(fold)+.24*Math.sin(fold*2.91)+.287*Math.sin(corner*4+fold)*edge)
    if(wear?.tear){
      const slit=wear.tear-u
      const flap=Math.exp(-113*slit*slit)*Math.max(0,v-.27)
      p=add(p,Y,-flap*(slit>0?.59:1.325))
    }
    return add(p,n,depth*e*(wrinkle+.27*Math.sin(v*TAU*3+5*u)))
  }
  const m={...mat('grime',colour),layer:51}
  const stripe=wear?{...mat('grime',wear.stripe),layer:51}:m
  const rows=[]
  for(let j=0;j<=nv;j++){
    const row=[],v=j/nv
    for(let i=0;i<=nu;i++){
      const u=i/nu,p=point(u,v)
      const s=sub(point(u+.004,v),point(u-.004,v))
      const t=sub(point(u,v+.004),point(u,v-.004))
      row.push({p,uv:[u,v],n:unit(cross(s,t))})
    }
    rows.push(row)
  }
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){
    if(wear?.tear){
      const x=Math.abs((i+.5)/nu-wear.tear),y=j/nv
      if(y>.294&&x<(y-.27)*.087+.014*Math.cos(j*1.314))continue
      if(y>.49&&Math.abs(x-.179)<.027*Math.sin(j*.719))continue
    }
    const q=[rows[j][i],rows[j][i+1],rows[j+1][i+1],rows[j+1][i]]
    w.face(...q.map(x=>x.p),Math.floor(i/3)%2?stripe:m,0,q.map(x=>x.uv),q.map(x=>x.n))
  }
  return point
}
