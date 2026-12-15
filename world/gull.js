// Adult herring gull, in metres. +Z is the direction of travel. Two skins
// share their topology. One wraps around the ribs and one bears lift. The
// shoulder and wrist rotate the extended skin independently in the shader.
import {TAU,unit,cross,sub,len,clamp,rgb} from './build.js'

const white=0xeae9e1,down=0xc4c4bf,slate=0x959a9e,black=0x232327
const leg=0xd99a82,bill=0xe7ab37
const linear=colour=>rgb(colour).map(c=>(c/255)**2.2)
const blend=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const point=(profile,t)=>{
  const n=profile.length-1,k=Math.min(n-1,Math.floor(clamp(t)*n))
  return blend(profile[k],profile[k+1],clamp(t)*n-k)
}
function shell(profile,u,v){
  const [z,cy,width,height]=point(profile,v)
  return [width*Math.cos(TAU*u),cy+height*Math.sin(TAU*u),z]
}

export function birdModel(tier=0){
  const full=tier===0,far=tier===2
  const count=full?20:far?5:10
  const pos=[],norm=[],rest=[],fold=[],skin=[],st=[],index=[]
  function panel(id,cols,rows,fn,colour,sign=1){
    const at=pos.length/3
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const u=i/cols,v=j/rows
      function surface(on,p,n){
        const a=fn(u,v,on)
        const d=.00033
        const du=sub(fn(Math.min(u+d,1),v,on),fn(Math.max(u-d,0),v,on))
        const dv=sub(fn(u,Math.min(v+d,1),on),fn(u,Math.max(v-d,0),on))
        const normal=unit(cross(du,dv))
        if(len(normal)<.1)normal[1]=1
        p.push(...a)
        n.push(...normal.map(x=>x*sign*(id===2&&!on?-1:1)))
      }
      surface(true,pos,norm)
      if(id===2||id===6)surface(false,rest,fold)
      else{rest.push(...pos.slice(-3));fold.push(...norm.slice(-3))}
      const paint=typeof colour==='function'?colour(u,v):colour
      skin.push(...linear(paint),id)
      st.push(u,v)
      if(i&&j){
        const c=at+j*(cols+1)+i,b=c-cols-1,a=b-1
        if(sign>0)index.push(a,b,c,a,c,c-1)
        else index.push(a,c,b,a,c-1,c)
      }
    }
  }
  const hull=(id,profile,colour,sides=count)=>panel(id,sides,profile.length-1,(u,v)=>shell(profile,u,v),colour)
  function oval(id,[x,y,z],[w,h,d],colour,sides=count){
    panel(id,sides,Math.max(3,Math.ceil(sides*.593)),(u,v)=>{
      const a=(v-.5)*3.132
      return [x+w*Math.cos(a)*Math.cos(TAU*u),y+h*Math.cos(a)*Math.sin(TAU*u),z+d*Math.sin(a)]
    },colour)
  }
  // Set the grey mantle over the low keel of the breast. Taper the rump
  // into a separate fan of tail feathers and extend the neck in flight.
  const body=[[-.212,.199,.001,.001],[-.164,.202,.036,.027],[-.113,.203,.059,.05],
    [-.069,.204,.069,.068],[-.028,.203,.078,.082],[.019,.21,.079,.091],
    [.058,.218,.076,.091],[.102,.232,.064,.082],[.129,.246,.053,.067],
    [.149,.255,.032,.045],[.158,.25,.001,.001]]
  hull(0,far?body.filter((_,i)=>i%2===0):body,(u,v)=>v<.67&&Math.sin(TAU*u)>.524?slate:white)
  const neck=[[.164,.26,.001,.001],[.189,.266,.038,.033],[.222,.273,.055,.054],
      [.247,.286,.061,.057],[.283,.305,.053,.049],[.313,.313,.047,.043],[.34,.317,.019,.024]]
  panel(6,count,neck.length-1,(u,v,open)=>{
    const [h,z,w,d]=point(neck,v)
    return [w*Math.cos(u*TAU),h-(open?.072*v:0),z-.19+d*Math.sin(-u*TAU)+(open?.061*v:0)]
  },white)
  const head=[[.066,.322,.001,.001],[.071,.324,.024,.029],[.081,.326,.037,.042],
    [.104,.329,.045,.049],[.128,.329,.049,.049],[.15,.324,.045,.044],
    [.167,.323,.035,.034],[.18,.321,.022,.024],[.186,.322,.008,.014]]
  hull(1,far?head.filter((_,i)=>i%2===0):head,white)
  const beak=[[.163,.326,.021,.018],[.181,.325,.014,.015],[.205,.323,.011,.0114],
    [.221,.322,.01,.0118],[.231,.32,.009,.011],[.239,.317,.007,.009],[.245,.311,.004,.006],[.248,.304,.0008,.001]]
  hull(1,far?beak.filter((_,i)=>!i||i===3||i===7):beak,bill,full?13:5)
  if(!far)hull(5,[[.172,.312,.014,.008],[.184,.311,.012,.006],[.207,.309,.01,.004],
       [.22,.307,.009,.006],[.229,.307,.007,.007],[.239,.31,.004,.001]],(u,v)=>v>.58?0xa63018:0xde902e,9)
  for(const s of [-1,1]){
    if(!far){
      oval(1,[s*.0446,.336,.143],[.0048,.0076,.0079],0xb45428,full?15:6)
      oval(1,[s*.0468,.336,.143],[.004,.0059,.0064],0xd6b36b,full?16:6)
      oval(1,[s*.0495,.336,.1432],[.0026,.0038,.0039],0x161311,full?14:6)
    }
    if(full){
      oval(1,[s*.0514,.338,.145],[.00086,.00126,.00121],0xf8f6db,7)
      oval(1,[s*.0121,.327,.192],[.0015,.00131,.0057],0x674526,8)
      oval(1,[s*.0091,.3138,.214],[.00164,.00082,.021],0x633117,8)
    }
    if(!far){
      // Tarsus, hock and the toes over the curved top of a rail.
      const profile=[[.004,.003,.006],[.017,.004,.004],[.072,-.019,.004],[.081,-.021,.0066],
          [.087,-.021,.0054],[.112,-.01,.006],[.125,-.004,.012],[.155,.006,.024],[.173,.011,.011]]
      panel(3,full?9:5,profile.length-1,(u,v)=>{
        const [y,z,d]=point(profile,v)
        return [s*.035+d*Math.cos(TAU*u),y,z-d*Math.sin(TAU*u)]
      },(u,v)=>v>.701?down:leg)
      panel(3,full?8:2,3,(u,v)=>[s*.035+(u-.5)*(.014+v*.043),.004-.003*v*v,
        .002+v*(.039+.009*Math.cos((u-.5)*4.83))],leg,-1)
      if(full)for(const x of [-1,0,1]){
        panel(3,5,4,(u,v)=>[s*.035+.031*x*v+.0023*Math.cos(TAU*u),
          .004+.0021*Math.sin(TAU*u)-v**4*.006,.002+v*(.051-.012*Math.abs(x))],
          (u,v)=>v>.78?0x594336:leg)
      }
    }
  }
  panel(4,far?4:14,far?2:6,(u,v)=>{
    const side=2*u-1
    return [side*(.035+.048*v),.202-.019*side*side+.026*v-.016*v*v,
      -.106-.182*v+.019*side*side*v-.0038*Math.cos(TAU*7*u)*v**6]
  },white)
  // Each row defines the leading edge, trailing edge and camber. The inner
  // arm extends slightly forward before the pointed black primaries sweep
  // back. The same chord lines wrap around the body in the resting shape.
  const extended=[
    [.027,.09,-.112,.263,.027],[.12,.085,-.151,.254,.026],
    [.218,.103,-.153,.248,.024],[.311,.137,-.133,.246,.021],
    [.398,.147,-.127,.242,.019],[.486,.117,-.161,.231,.015],
    [.567,.066,-.182,.218,.012],[.643,-.002,-.188,.206,.009],
    [.709,-.103,-.186,.19,.006],[.743,-.167,-.177,.185,.002]]
  const shut=[
    [.017,.266,.099,.039,.214,.097,.023],[.034,.294,.076,.069,.187,.049,.024],
    [.044,.298,.042,.076,.167,-.008,.029],[.041,.292,-.007,.073,.161,-.061,.026],
    [.035,.282,-.061,.064,.161,-.116,.024],[.024,.269,-.128,.053,.17,-.175,.022],
    [.018,.251,-.184,.038,.182,-.219,.018],[.013,.244,-.237,.029,.191,-.266,.011],
    [.007,.24,-.298,.023,.216,-.314,.006],[.003,.226,-.337,.012,.221,-.34,.002]]
  for(const s of [-1,1]){
    function wing(u,v,open){
      const arc=Math.sin(Math.PI*u)
      const scallop=.005*clamp((u-.79)*5)*Math.cos(v*TAU*23)
      if(open){
        const [x,front,back,y,curve]=point(extended,v)
        return [s*x,y+arc*curve-.019*u*u,front+(back-front)*u+scallop]
      }
      const [x,y,z,a,b,c,d]=point(shut,v)
      return [s*(x+(a-x)*u+arc*d),y+(b-y)*u+.014*arc+scallop*.58,z+(c-z)*u]
    }
    const paint=(u,v)=>v>.805&&u+v*.76>1.044||v>.899?
      v>.979||u>.953||v>.912&&u>.362&&u<.692?white:black:
      u>.886?white:u>.626?0x838b98:slate
    panel(2,full?11:far?2:5,full?36:far?6:15,wing,paint,-s)
    if(!far){
      // A gently rounded leading edge gives the wing an aerofoil section.
      panel(2,full?6:3,full?36:15,(u,v,open)=>{
        const p=wing(u,v,open)
        const d=(.31+.69*Math.sin(u*Math.PI))*(1-v*.821)*.022*Math.sin(Math.PI*u)**.401
        if(open)p[1]-=d
        else p[0]-=s*d
        return p
      },(u,v)=>v>.752?paint(u,v):down,s)
    }
    if(full)for(let k=0;k<23;k++){
      const outer=k>13
      panel(2,4,5,(u,v,open)=>{
        const t=clamp((k+.073+u*.963+v*(outer?.856:.23))/24)
        const q=wing((outer?.419:.59)+v*(outer?.592:.415)-.047*v**5*(2*u-1)**2,t,open)
        const rise=.0006+.0023*Math.sin(u*Math.PI)
        if(open)q[1]+=rise
        else q[0]+=s*rise
        return q
      },(u,v)=>v>.916?white:k>=18?v<.877?black:down:u>.96?0x747c86:k%2?0x8e97a0:0x919aa4,-s)
    }
  }
  return {pos,norm,rest,fold,skin,st,index}
}
