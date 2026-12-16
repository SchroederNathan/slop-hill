import {pipeGrowth} from './creeper.js'
import {parkland,grid} from './parkland.js'
import {rearWall,pane} from './architecture.js'
import {foundry} from './foundry.js'
import {M,mat,PI,TAU,X,Y,Z,tar,steel,add,mix,plus,scale,random,clamp,unit,sub,cross} from './build.js'
import {Frame,steps} from './frame.js'

const ivory=mat('grime',0xd5ccb5,3.11)
const kerb=mat('cement',0xa49988,1.782)
const asphalt=mat('asphalt',0xb1ddf9,4.31)
const oldYellow={...mat('grime',0xd6a749,.84),layer:50}
const stripe={...mat('grime',0xbab9a3,1.93),layer:50}
const trim=mat('cement',0xe2d2b6,1.75)
const transom=mat('rust',0x546762,.94)
const charcoal=mat('brick',0x554e4c,2.31)
const cinder=mat('cement',0x393c3c,1.53)
const shopTints=[0x30746e,0xb94b2f,0x556771,0xd9d5a8,0x95854f]
const bricks=[M.red,mat('brick',0xcdac96),M.panel,mat('red',0x956253),mat('brick',0x948775),M.ruin]
const billboard=mat('plate',0x2f5553)
const iron=mat('rust',0x59605d,.96)

export function terrain(w){
  parkland(w)
  for(let i=-8;i<8;i++)for(let j=-4;j<8;j++){
    const x=i*20,z=j*20
    if(x<grid.x+grid.width&&z>=grid.z)continue
    const m=asphalt
    w.rect([x,0,z+20],[20,0,0],[0,0,-20],m,Math.abs(x+10)<32&&z>-40&&z<60?7:Math.max(Math.abs(x),Math.abs(z))>70?1.2:2.2)
    w.obstacle([x+10,-.4,z+10],[20,.8,20],m)
  }
  const r=random(735)
  for(let i=-77;i<75;i+=4.23){
    if(i<11&&i> -9)continue
    for(const x of [-.143,.143])w.box([x,.005,i],[.113,.006,4.199],oldYellow)
    for(const x of [-5.43,5.43])w.box([x,.006,i],[.094,.005,2.25],stripe)
  }
  for(let j=0;j<=13;j++){
    if(j===6||j===7)continue
    w.box([-5.868+j*.903,.008,12.798],[.424,.006,r(2.45,2.96)],stripe)
  }
  for(const x of [-1,1]){
    for(let i=0;i<64;i++){
      const z=11.627+i
      if(z>=47&&z<=61)continue
      w.box([7.46*x,.072,z],[.29,.177,.983],i%3?kerb:M.cement,true)
      if(!(i%8))w.box([x*7.07,.014,z],[.479,.025,.675],tar)
    }
    for(let [from,to] of [[11.14,47.07],[61.12,75.9]]){
      w.box([x*9.893,.052,(from+to)/2],[4.642,.196,to-from],mat('pave',0xd4caba),true,0,4)
    }
  }
}
function fireEscape(w,x,width,stories){
  for(let j=0;j<stories;j++){
    const y=4.79+j*3.28
    w.box([x,y,1.241],[width,.146,1.818],iron)
    w.box([x+.1,y-.073,2.14],[width+.204,.13,.072],M.rust)
    for(let h of [.16,1.04])w.tube([x-width/2,y+h,2.129],[x+width/2,y+h,2.129],.037,iron,6)
    const n=Math.ceil(width/.225)
    for(let i=0;i<=n;i++)w.box([x-width/2+width*i/n,y+.52,2.129],[i%5?.031:.076,1.074,.04],iron)
    for(const side of [-1,1]){
      const a=x+side*width/2
      w.beam([a,y-1.005,.21],[a,y,2.141],.084,.077,iron,X)
      w.box([a,y+.542,1.191],[.042,1.12,.068],iron)
      w.box([a,y+1.034,1.151],[.057,.058,1.956],iron)
    }
    if(j>0){
      const sign=j%2?1:-1
      for(let z of [.818,1.796]){
        w.beam([x+1.41*sign,y-3.28,z],[x-1.41*sign,y,z],.13,.106,iron)
        w.beam([x+1.41*sign,y-2.27,z],[x-1.41*sign,y+1.01,z],.058,.044,iron)
      }
      for(let i=1;i<15;i++)w.box([x+(1.41-i*.19)*sign,y-3.28+i*.219,1.31],[.25,.024,.985],steel)
    }
  }
  for(let a of [-.451,.451])w.box([x+a,3.3,2.328],[.065,4.599,.053],iron)
  for(let i=0;i<15;i++)w.box([x,1.033+i*.29,2.329],[.926,.041,.041],iron)
}
function windowBay(w,x,y,width,h,seed,depth){
  const low=y-h/2
  const trimWidth=width+.38
  w.box([x,y,.056],[width+.173,h+.168,.172],cinder)
  pane(w,x,y,.146,width,h,Math.floor(252*seed),43)
  w.box([x,low-.146,.107],[trimWidth,.213,.368],trim)
  w.box([x,y+h/2+.109,.093],[trimWidth,.186,.283],seed<.38?M.brick:trim)
  w.box([x,y+.067,.175],[width,.071,.113],iron)
  w.box([x,y,.165],[.058,h,.083],iron)
  if(depth>0){
    for(const side of [-1,1])w.box([x+side*width/2,y,.171],[.083,h,.096],M.plate)
    if(seed>.86)w.prop('exterior_aircon_unit',[x,low-.024,.368],0,.81)
    if(seed<.19)for(let i=0;i<3;i++)
      w.beam([x-width*.56,low+.34+i*.48,.211],[x+width*.57,low+.23+i*.51+seed,.211],.19,.072,M.boards)
  }
}
function facade(ctx,x,z,yaw,width,stories,k,shop,accessible=true){
  const w=new Frame(ctx,[x,0,z],yaw)
  const openSide=shop==='pharmacy'
  const seed=Math.abs(Math.floor(333+x*19+z*171+61*k)),rng=random(seed)
  const h=4.436+3.28*stories,wall=bricks[k%bricks.length]
  const depth=rng(10.72,14.88)
  const accent=mat('grime',shopTints[k%shopTints.length],2.76)
  const n=Math.round(width/3.09),spacing=width/n
  w.box([0,(h+4.39)/2,-depth/2],[width,h-4.39,depth],wall,true,0,2)
  for(const t of [4.37,h-.38,h+.1])w.box([0,t,.06],[width+.129,.22,.52],t===h+.1?trim:M.stone)
  w.box([0,h+.27,.101],[width+.264,.151,.78],ivory)
  w.box([0,h+.464,-.009],[width,.318,.276],wall)
  for(let i=0;i<n;i++){
    const u=(i+.5)*spacing-width/2
    for(let j=0;j<stories;j++){
      const t=5.986+j*3.28
      windowBay(w,u,t,Math.min(1.674,spacing*.566),j?2.045:2.211,rng(),j>3?0:1)
    }
    if(i%2===0)w.box([u,h-.105,.221],[.374,.519,.395],trim)
  }
  for(const side of [-1,1]){
    const a=side*(width/2-.239)
    w.box([a,h/2,.023],[.47,h,.298],k%3?wall:trim)
    w.box([a,1.92,.066],[.6,3.82,.486],M.ruin)
    w.box([a,.511,.076],[.807,1.03,.608],M.cement)
    w.box([a,4.08,.09],[.686,.448,.71],trim)
    w.tube([a,.223,.404],[a,h,.404],.063,steel,8)
    if((seed+side*5)%7!==0)pipeGrowth(w,a,.404,side,h,seed+side*47471)
    for(let y=.8;y<h;y+=2.53)w.tube([a,y,.407],[a,y+.077,.407],.09,M.rust,8,.09,true)
    for(let j=0;j<Math.min(5,stories);j++)for(let i=0;i<3;i++){
      const t=-depth*.5-3.68+i*3.61
      w.box([side*(width/2+.029),5.99+j*3.28,t],[.084,2.17,1.47],cinder)
      pane(new Frame(w,[side*(width/2+.082),0,t],side*PI/2),0,5.99+j*3.28,.01,1.371,2.085,k*13+i*4+j)
      w.box([side*(width/2+.095),4.894+j*3.28,t],[.25,.179,1.69],trim)
    }
  }
  if(k%3!==1)w.detail(82,()=>fireEscape(w,spacing*(n%2?.55:0),4.9,Math.min(4,stories)),true)
  w.box([0,h+.95,-depth*.72],[width*.41,1.9,depth*.37],M.roofing)
  w.box([-.116*width,h+1.96,-depth*.29],[1.23,3.93,1.03],M.brick)
  w.box([-.116*width,h+3.95,-depth*.29],[1.46,.231,1.25],M.cement)
  if(k%2===0){
    const a=[width*.344,h,-3.9]
    w.tube(a,add(a,Y,5.3),.075,iron)
    for(let i=0;i<5;i++){
      let b=add(a,Y,4+i*.218)
      w.tube(add(b,X,-1.44),add(b,X,1.44),.026,tar,6)
    }
  }

  if(!accessible){
    w.box([0,2.195,-depth/2],[width,4.411,depth],charcoal,true)
  }else{
    w.box([0,2.21,-depth+.13],[width,4.42,.26],M.ruin,true,0,5)
    for(const side of [-1,1]){
      const a=side*(width/2-.18)
      if(openSide&&side===-1){
        // Missing south bay, open to the alley and to direct sunlight.
        w.box([a,2.21,-1.214],[.359,4.42,2.428],flaked(k),true,0,6)
        w.box([a,2.21,-(10.16+depth)/2],[.359,4.42,depth-10.16],flaked(k),true,0,6)
        w.box([a,4.072,-6.294],[.44,.694,7.772],M.ruin,true,0,6)
      }else w.box([a,2.21,-depth/2],[.359,4.42,depth],flaked(k),true,0,4)
    }
    w.box([0,.076,-depth/2],[width,.152,depth],shop==='diner'?{...M.stone,layer:52}:shop==='hospital'?{...M.stone,layer:63}:k%2?M.wood:M.stone,true,0,6)
    w.rect([-width/2,4.345,-depth],[width,0,0],[0,0,depth],M.cement,3)
    if(!['cinema','foundry','radio'].includes(shop))for(let i=0;i<3;i++){
      const p=[i*3.39-3.464,3.012,-depth/2]
      w.prop('hanging_industrial_lamp',p,0,.974)
    }
  }
  const door=-width*.206
  w.box([0,3.862,.021],[width-.49,1.116,.355],accent,true)
  w.box([0,4.343,.304],[width-.51,.184,.692],M.rust)
  w.box([0,3.376,.214],[width-.54,.096,.461],accent)
  w.sign(shop,[0,3.865,.209],width-.84,.91)
  for(const side of [-1,1]){
    const a=side<0?-width/2+.529:door+1.026,b=side<0?door-1.026:width/2-.529
    const mid=(a+b)/2
    const dim=b-a
    w.box([mid,.492,.027],[dim,.982,.35],M.brick,true,0,3)
    w.box([mid,.947,.096],[dim+.043,.146,.422],trim)
    w.box([mid,2.957,0],[dim,.072,.17],transom)
    const bays=Math.max(1,Math.round(dim/1.493))
    const glass=mat('grime',0xbdd0d5,2.95,'glass')
    if(accessible)glass.lookout=w.lookout([mid,2.074,.777])
    for(let j=0;j<=bays;j++){
      const u=a+j*dim/bays
      w.box([u,2.16,.015],[.084,2.341,.161],transom)
      if(j===bays)continue
      const r=u+dim/bays
      w.face([u,2.95,0],[r,2.95,0],[r,3.32,0],[u,3.32,0],glass)
      if(accessible){
        w.face([u,2.95,0],[u,rng(1.23,2.7),0],[rng(u,r),rng(2.42,2.9),0],[r,2.95,0],glass)
        w.face([u,.99,0],[r,.99,0],[rng(u,r),rng(1.15,1.76),0],null,glass)
      }else{
        w.box([(u+r)/2,1.542,.016],[r-u-.034,2.994,.099],M.roofing)
      }
      if(rng()<.31||!accessible)for(let b=0;b<2;b++)
        w.beam([u-.086,1.322+b*.42,.248],[r+.084,rng(1.057,2.5)+b*.14,.251],.205,.078,M.boards)
    }
  }
  for(const s of [-1,1])w.box([door+s*.976,1.68,.022],[.146,3.38,.195],accent,true)
  w.box([door,2.926,-.011],[1.962,.741,.23],M.plate,true)
  w.sign('address'+k,[door,2.874,.113],1.082,.351)
  if(!accessible)w.box([door,1.265,.046],[1.905,2.526,.154],M.boards,true)
  else w.box([door+.78,1.35,-.752],[.093,2.389,1.73],transom,true,.145)
  rearWall(w,width,stories,k,depth)
  // Above the raised floor the back and both sides are solid. Only the
  // front can expose street-level water, except in the open pharmacy.
  return {w,depth,door,frontOnly:accessible&&!openSide}
}
const flaked=k=>k%2?M.ruin:M.paint
export function streets(w){
  const records={}
  for(const [s,z,width,h,k,name,open] of [
    [-1,34.45,18.9,5,0,'pharmacy',true],[-1,45.08,2.15,6,3,'front',false],
    [-1,68.84,15.44,1,4,'grand',false],[1,19.26,16.32,4,1,'diner',true],
    [1,36.625,18.375,6,5,'hotel',false],[1,68.63,14.837,3,0,'laundry',false],
    [1,-17.14,16.25,4,3,'radio',true],[1,-32.724,14.63,5,2,'grocer',false]
  ]){
    if(width<6)continue
    records[name]=facade(w,s*12.04,z,-s*PI/2,width,h,k,name,open)
  }
  records.bakery=facade(w,34.53,11.18,PI,17.18,4,2,'bakery',true)
  records.quay=facade(w,53.627,11.18,PI,20.89,5,4,'quay',false)
  records.foundry=foundry(w)
  records.hospital=facade(w,37.78,-9.08,0,20.429,6,0,'hospital',true)
  records.bank=facade(w,57.17,-9.08,0,18.,3,1,'bank',false)
  records.cinema=facade(w,-37.39,47.14,PI,24.128,4,3,'cinema',true)
  records.club=facade(w,35.475,47.25,PI,16.836,4,2,'club',false)
  records.store=facade(w,49.1,64.41,PI,24.54,6,5,'store',false)
  records.harbor=facade(w,-39.717,65.52,PI,18.26,4,4,'harbor',false)
  return records
}
