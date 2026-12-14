// Growth is concentrated where water and soil collect. The traffic lanes stay
// navigable. Cutout leaves on the tree crowns follow the original scanned canopy.
import {mat,M,TAU,PI,add,scale,plus,mix,sub,X,Y,Z,rot,random,clamp} from './build.js'
const uv=[[.005,.995],[.995,.995],[.995,.005],[.005,.005]]
const leaf=(i,colour)=>({...mat('leaves',colour,1,'leaf'),layer:i})
const blades=[leaf(37,0xd9e395),leaf(37,0x97b780),leaf(38,0xc7a969),leaf(39,0xced693)]
const bough=[leaf(33,0xc6ca8e),leaf(34,0xd2c67b),leaf(34,0x99c589)]
const ivy=[leaf(35,0x9cae70),leaf(36,0xaebe7c),leaf(35,0xccbc72)]
const soil=mat('leaves',0xa1b481,1.39)

export function drape(w,p,yaw,width,length,rng){
  if(w.baking)return
  const side=rot(X,yaw),forward=rot(Z,yaw)
  const n=Math.ceil(width/.72)
  for(let j=0;j<n;j++){
    const x=(j/n-.5)*width
    const a=add(add(p,side,x),forward,rng(.034,.289))
    const l=length*rng(.3,1.234)
    const b=add(add(a,Y,-l),forward,rng(-.04,.362))
    const extent=scale(side,rng(.421,.984))
    w.face(sub(b,extent),plus(b,extent),plus(a,extent),sub(a,extent),ivy[j%3],0,uv)
    for(let i=0;i<5;i++){
      const t=rng(0,.74),pos=mix(a,b,t)
      const u=scale(rot(side,rng(-.73,.73)),rng(.39,.85)*(1-t))
      const v=add(scale(Y,rng(.47,1.18)*(1.-t)),forward,-.24)
      w.rect(add(sub(pos,u),v,-.51),scale(u,2),v,bough[j%3],0,uv)
    }
    if(j%3===0){
      const c=add(b,Y,-rng(.2,2.406))
      w.cable(a,c,.11,.012,soil,6)
      for(let m=1;m<8;m++){
        const v=mix(b,c,m*.114)
        w.rect(add(v,side,-.107),scale(side,.212),[.04,.16,.04],bough[2],0,uv)
      }
    }
  }
}

export function turf(w,p,radius,amount,rng,yellow=false){
  if(w.baking)return
  w.detail(41,()=>{
    for(let j=0;j<amount;j++){
      const a=rng(0,TAU),angle=rng(0,PI)
      const t=rng(.01,.99),spread=radius*Math.sqrt(t)
      const q=[p[0]+Math.cos(a)*spread,p[1]-.022,p[2]+Math.sin(a)*spread]
      const h=rng(.24,.887)*(1-t*.48)
      const m=yellow&&rng()<.43?blades[2]:blades[Math.floor(rng()*4)]
      for(let i=0;i<2;i++){
        const ax=rot(X,angle+i*1.498)
        const u=scale(ax,rng(.86,1.86)*h)
        const v=[rng(-.083,.084),h,rng(-.083,.083)]
        w.rect(add(q,u,-.5),u,v,m,0,uv)
      }
    }
  })
}
export function bed(w,p,size,rng,thick=1){
  const [rx,rz]=size
  const n=16,path=mat('leaves',rng()<.51?0xacb58a:0xccbd96,1.62)
  const centre=add(p,Y,rng(.035,.107))
  let previous
  for(let i=0;i<=n;i++){
    const t=i/n*TAU,r=i%n?rng(.736,1.11):1.
    const a=[p[0]+rx*Math.cos(t)*r,p[1]+.008,p[2]+rz*Math.sin(t)*r]
    if(previous)w.face(centre,a,previous,null,path)
    previous=a
  }
  if(w.baking)return
  const amount=Math.floor(5+rx*rz*3)
  for(let i=0;i<amount;i++){
    const t=rng(0,TAU),d=Math.sqrt(rng(.02,1)),x=p[0]+Math.cos(t)*rx*d,z=p[2]+Math.sin(t)*rz*d
    const at=[x,p[1]+(1-d)*.057,z]
    if(rng()<.24*thick)w.plant('fern_02',at,rng(.5,1.42),t*2)
    else if(i%5===0)w.plant('nettle_plant',at,rng(1.3,3.31),t)
    if(i%2===0)turf(w,at,.53,5,rng)
  }
}
export function tree(w,p,s,yaw,big=true){
  w.plant(big?'jacaranda_tree':'tree_small_02',p,s,yaw)
  const d=(big?1.184:.244)*s,h=(big?7.19:2.72)*s
  w.obstacle(add(p,Y,h/2),[d,h,d],M.bark,yaw)
  // The bake uses a coarser trunk than the visible tree.
  if(w.baking){
    w.tube(p,add(p,Y,h),d*.49,M.bark,7,d*.217)
    const r=random(Math.floor(39+p[0]*11+p[2]*73))
    for(let i=0;i<18;i++){
      const a=r(0,TAU),d=r(.14,1.31)*h
      const q=add(p,[Math.cos(a)*d/h,r(1.253,2.37),Math.sin(a)*d/h],h)
      const u=rot(X,a),v=rot([0,Math.sin(a)*.68,1],a)
      w.rect(add(add(q,u,-.19*h),v,-.19*h),scale(u,.38*h),scale(v,.38*h),soil)
    }
  }
}

export function reclaim(w,lots){
  const r=random(8142)
  const big=[
    [-13.65,0,17.24,.64,.531],[9.18,.146,39.15,.738,1.42],
    [12.4,0,8.71,.711,3.48],[-30.2,0,-7.6,.49,1.64],
    [-8.2,0,53.11,.72,1.62],[19.96,0,51.66,1.19,3.23],
    [8.642,.146,65,1.06,4.713],[-25.96,0,21.2,1.09,4.51],
    [-33.3,0,35.92,1.18,2.84],[9.06,0,-23.3,.7,1.22],[-6.7,0,-38.8,.96,3.15],
    [22.75,0,-43.1,1.08,.26],[51.9,0,-6.55,.93,1.55],
    [37.31,0,28.13,1.18,2.37],[58.4,0,39.7,1.21,.79],
    [-55.5,0,8.62,.96,1.99],[-41.6,0,-8.3,1.07,.674],
    [1.46,0,-61.12,1.114,4.02]
  ]
  for(const [x,y,z,s,a] of big)tree(w,[x,y,z],s,a)
  for(const [x,y,z,s] of [
    [-8.851,.15,19.276,1.154],[6.52,0,18.9,.92],[-8.318,.15,42.03,1.34],[3.694,0,9.85,.617],
    [8.78,.149,13.591,.835],[-5.35,0,2.69,1.59],[-11.19,.15,21.26,.76],
    [-9.979,0,8.414,1.23],[-8.935,0,-4.92,1.17],[6.39,0,-11.18,1.342],
    [6.723,0,49.234,1.056],[-9.491,.147,62.22,1.644],[4.741,0,67.595,.964]
  ])tree(w,[x,y,z],s,r(0,TAU),false)
  const edge=random(821)
  for(let i=0;i<134;i++){
    const x=i%2?edge(-98,98):(i%4===0?-1:1)*edge(73,99)
    const z=i%2?(i%4===1?edge(-132,-103):edge(78.6,79.73)):edge(-104,69)
    tree(w,[x,0,z],edge(.575,1.232),edge(0,TAU),true)
  }
  const a=random(411)
  for(const [x,y,z,rx,rz] of [
    [-6.94,0,20.151,.724,1.184],[6.159,0,19.816,1.5,3.327],[3.962,0,9.902,2.02,1.37],
    [-10.715,0,8.269,2.858,1.91],[-8.45,.15,42.1,1.048,2.327],[8.74,.15,12.871,1.023,1.703],
    [-13.4,0,17.3,3.21,4.283],[-16.27,0,20.8,3.21,2.693],
    [-1.478,0,17.48,1.253,.532],[-3.975,0,34.27,1.256,.772],[2.663,0,26.724,1.138,.634],
    [5.623,0,35.453,1.419,2.683],[-5.416,0,28.1,.686,1.277],[9.35,.15,39.08,1.316,2.515],
    [6.012,0,44.53,.959,1.317],[-9.36,0,-5.48,2.215,1.46],[-4.436,0,3.287,1.934,1.659]
  ])bed(w,[x,y,z],[rx,rz],a)
  for(let side of [-1,1])for(let i=0;i<22;i++){
    const z=12.319+1.492*i
    turf(w,[6.932*side,0,z],.62,17,a,i%2===0)
    if(i%2===0)turf(w,[11.167*side,.15,z],.741,15,a)
  }
  // Runners invade the railings and wrap the lintels, leaving clear doorways.
  const d=random(29)
  for(const [x,z,width,l] of [[-12.55,7.242,9.574,3.866],[15.798,7.231,11.26,3.325],[27.084,7.238,5.53,2.028]]){
    drape(w,[x,7.721,z],0,width,l,d)
  }
  drape(w,[-8.381,7.9,5.16],PI/2,6.55,3.4,d)
  for(const [key,{w:f}] of Object.entries(lots)){
    const side=key==='diner'||key==='hospital'||key==='pharmacy'?1:d()<.5?1:-1
    drape(f,[side*4.6,4.464,.593],0,d(2.44,4.67),d(2.21,4.12),d)
    drape(f,[side*4.6,8.32,.315],0,d(3.44,6.86),d(3.56,5.45),d)
    drape(f,[-side*4.97,11.92,.274],0,d(2.52,4.79),d(3.06,7.39),d)
  }
}
