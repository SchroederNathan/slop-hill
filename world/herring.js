import {TAU,unit,sub,cross,mix,add,plus} from './build.js'

// Sections of Atlantic herring, measured as fractions of fork length.
// Z runs from the narrow caudal peduncle to the upturned lower jaw. The
// dorsal is softer than the deeply forked tail. The flank is almost flat.
const profile=[
  [-.364,.011,.018,.022],[-.331,.013,.026,.025],[-.278,.014,.034,.041],
  [-.229,.009,.047,.059],[-.171,.007,.059,.074],[-.108,.006,.068,.083],
  [-.028,.004,.079,.102],[.052,.002,.083,.112],[.133,-.001,.085,.117],
  [.199,-.003,.082,.119],[.258,-.003,.077,.114],[.316,.001,.072,.101],
  [.354,.006,.065,.091],[.393,.01,.055,.074],[.444,.014,.034,.051],
  [.482,.018,.018,.03],[.503,.026,.003,.007],
]
export function herring(tier){
  const p=[],n=[],details=[],index=[]
  function vertex(a,b,kind,u=0,v=0){
    p.push(...a);n.push(...b);details.push(kind,u,v)
    return p.length/3-1
  }
  function facet(a,b,c,k,s,t,u){
    const d=unit(cross(sub(b,a),sub(c,a)))
    index.push(vertex(a,d,k,...s),vertex(b,d,k,...t),vertex(c,d,k,...u))
  }
  const rows=profile.filter((v,i)=>tier===0||i%(tier===1?2:4)===0)
  const steps=[16,9,6][tier]
  const spine=(i,j)=>{
    const [z,h,width,depth]=rows[i],t=TAU*j/steps
    return [Math.cos(t)*width,h+Math.sin(t)*depth,z]
  }
  for(let i=0;i<rows.length;i++){
    const [z,h,width,depth]=rows[i]
    for(let j=0;j<steps;j++){
      const v=spine(i,j)
      const dz=sub(spine(Math.min(i+1,rows.length-1),j),spine(Math.max(i-1,0),j))
      const dv=sub(spine(i,j+1),spine(i,j-1))
      const normal=unit(cross(dv,dz))
      const a=vertex(v,normal,0,z,(v[1]-h)/depth),b=j===steps-1?a+1-steps:a+1
      if(i)index.push(a-steps,b-steps,b,b,a,a-steps)
    }
    if(i===0||i===rows.length-1){
      const base=p.length/3-steps
      for(let j=2;j<steps;j++)index.push(base,base+j-1,base+j)
    }
  }
  function fin(root,tip,kind=1){
    // Longitudinal UV follows the rays of each fin, including both
    // independent lobes of the caudal fin.
    const n=tip.length-1
    for(let j=0;j<n;j++){
      const a=j/n,b=(j+1)/n
      const q=mix(...root,a),r=mix(...root,b)
      facet(q,r,tip[j+1],kind,[a,0],[b,0],[b,1])
      facet(q,tip[j+1],tip[j],kind,[a,0],[b,1],[a,1])
    }
  }
  for(const s of [-1,1]){
    fin([[0,.009,-.34],[0,.011+.019*s,-.331]],[[0,.009,-.432],[0,.008+.054*s,-.498],
      [0,.006+.138*s,-.551],[0,.012+.113*s,-.471],[0,.012+.068*s,-.401],[0,.011+.04*s,-.367]])
  }
  fin([[0,.077,-.09],[0,.099,.095]],[[0,.093,-.131],[0,.121,-.122],[0,.163,-.119],[0,.176,-.076],[0,.132,.04],[0,.113,.079]])
  fin([[0,-.025,-.28],[0,-.076,-.11]],[[0,-.041,-.303],[0,-.078,-.245],[0,-.112,-.168],[0,-.092,-.114]])
  if(tier<2)for(const s of [-1,1]){
    fin([[s*.074,-.041,.261],[s*.08,-.016,.237]],[[s*.086,-.058,.201],[s*.135,-.067,.089],[s*.148,-.031,.092],[s*.126,.002,.132]],2)
    fin([[s*.025,-.096,.046],[s*.024,-.1,.064]],[[s*.076,-.132,-.058],[s*.055,-.119,-.038]])
    const axis=unit([s,.024,.479]),u=[-.431*s,0,.902],v=[0,1,0]
    const eye=[.0521*s,.026,.398]
    const ring=(r,h,a)=>plus(add(add(eye,u,Math.cos(a)*r),v,Math.sin(a)*r),axis.map(x=>x*h))
    const count=tier===0?16:8
    for(let j=0;j<count;j++){
      const a=TAU*j/count,b=TAU*(j+1)/count
      for(const [size,h,next,dh,kind] of [[.032,-.004,.024,.003,3],[.024,.003,.014,.006,4],[.014,.006,0,.011,5]]){
        const l=ring(size,h,a),m=ring(size,h,b),o=ring(next,dh,b),q=ring(next,dh,a)
        facet(l,m,o,kind,[0,0],[0,0],[0,0])
        if(next)facet(l,q,o,kind,[0,0],[0,0],[0,0])
      }
    }
    if(tier!==0)continue
    const line=(path,kind,width)=>{
      for(let k=1;k<path.length;k++){
        const a=path[k-1],b=path[k]
        facet(a,b,plus(a,width),kind,[0,0],[0,0],[0,0])
        facet(plus(a,width),b,plus(b,width),kind,[0,0],[0,0],[0,0])
      }
    }
    line([[s*.034,.071,.304],[s*.071,.041,.292],[s*.076,.018,.288],[s*.069,-.037,.297],[s*.045,-.079,.307]],6,[0,0,.0037])
    line([[s*.049,-.005,.419],[s*.039,.002,.436],[s*.03,.009,.458],[s*.014,.018,.487],[s*.001,.027,.503]],5,[0,-.004,0])
  }
  return {p,n,details,index}
}
