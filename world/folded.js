import {TAU,add,sub,cross,unit} from './build.js'

export const wick=[0,.134,.159]
// The long edges meet along the keel, then turn up to expose two inner
// triangles. The writing is on the inside of the fold facing the light.
export function folded(){
  const p=[],normal=[],kind=[],uv=[]
  function tri(a,b,c,material=0,side=1){
    const n=unit(cross(sub(b,a),sub(c,a)))
    for(const v of [a,b,c]){
      p.push(...v)
      normal.push(...n)
      kind.push(material)
      uv.push(.5-(v[2]+.0087)*side*8.793,.5+(.113-v[1])*14.6)
    }
  }
  function face(a,b,c,d,k=0,s=1){
    tri(a,b,c,k,s)
    tri(a,c,d,k,s)
  }
  const crown=[0,.215,-.011]
  for(const s of [-1,1]){
    const amid=[.112*s,.084,.004],low=[.062*s,-.032,.001]
    const back=[.035*s,.027,-.127],front=[.034*s,.028,.115]
    const peak=add(crown,[1,0,0],s*.0013)
    tri(peak,back,front,1,s)
    for(const f of [-1,1]){
      const lower=[.041*s,-.024,.149*f]
      const tip=[0,.151,.296*f]
      const upper=[.079*s,.103,.151*f]
      face(low,lower,upper,amid)
      tri(lower,tip,upper)
      tri(low,lower,[0,-.036,.15*f])
      tri(low,[0,-.036,.15*f],[0,-.036,0])
      tri(lower,[0,-.036,.15*f],tip)
      const corner=f===1?front:back
      tri(peak,corner,[0,.01,.129*f],2)
      tri(corner,lower,tip,2)
      tri(low,lower,corner,2)
      tri(low,corner,[s*.033,.024,.001],2)
      // The hem is folded once more, giving a visible edge at a grazing angle.
      const out=v=>add(v,[.0031*s,-.0081,0],1)
      face(amid,upper,out(upper),out(amid),2)
      tri(upper,tip,out(upper),2)
    }
  }
  const ring=(r,y,i,n)=>[Math.cos(TAU*i/n)*r,y,wick[2]+Math.sin(TAU*i/n)*r]
  // Rolled tin, a shallow wax meniscus, a charred wick and the curved
  // envelope of the flame. Each surface has a separate optical treatment.
  for(const [r,y,r1,y1,k,n] of [[.034,.033,.037,.075,3,18],[.037,.075,.038,.077,3,18],
    [.038,.077,.036,.079,3,18],[.036,.079,.034,.077,3,18],[.034,.077,.033,.076,4,18],
    [.033,.076,.023,.071,4,18],[.023,.071,0,.072,4,18],[.002,.072,.0012,.101,5,6],
    [.002,.093,.009,.099,6,10],[.009,.099,.012,.106,6,10],[.012,.106,.0128,.114,6,10],
    [.0128,.114,.012,.122,6,10],[.012,.122,.009,.135,6,10],[.009,.135,.006,.144,6,10],
    [.006,.144,.003,.155,6,10],[.003,.155,0,.173,6,10]]){
    for(let i=0;i<n;i++){
      const a=ring(r,y,i,n),b=ring(r,y,i+1,n),c=ring(r1,y1,i+1,n)
      if(!r1)tri(a,b,c,k)
      else face(a,b,c,ring(r1,y1,i,n),k)
    }
  }
  return {p,normal,kind,uv}
}
