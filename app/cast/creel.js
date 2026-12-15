import {V,clamp,gauss,pulse,smooth,Spring} from './rig.js'
import {Stance} from './stance.js'
const {sin}=Math

function feet(pose){
  const list=[]
  for(const [sign,letter] of [[1,'L'],[-1,'R']])for(let i=0;i<3;i++){
    const key=i+letter
    const upper='Arm'+key,lower='Crook'+key,end='Pad'+key
    const {x,y,z}=pose.at(end)
    const bend=V(x*.67,1.31,z*.37)
    list.push({key,upper,lower,end,i,x,y,z,sign,group:(i+(sign>0?0:1))%2,bend,out:0})
  }
  return list
}

export class Creel {
  constructor(pose,scale=1){
    this.pose=pose.reset().fk()
    this.stance=new Stance(feet(pose),{scale,period:.634,limp:.074,reach:.266,drag:.76,turnRadius:.913,minimum:.124,
      trigger:.15,turn:.166,lift:.133,roll:0})
    this.handle=new Spring()
    this.pot=new Spring()
    this.points=[V(),V()]
    this.t=0
  }
  update(dt,state,floor){
    const {time,attention=0,seed=0,gaze=0,pitch=0,strike=0,hand=1,hurt=0,stun=0,
      down=0,side=1,cry=0,still=0}=state
    const p=this.pose,g=this.stance.advanceFeet(dt,state,floor)
    if(g.reset)this.t=time+seed
    else this.t+=dt*(1-still)
    const t=this.t,breathe=sin(t*1.84+.49*sin(.77*t))
    const shiver=gauss((sin(t*1.48)-.467)*6.)*sin(t*21.19)
    const hit=pulse(.0,.162,.318,1,hurt),spasm=sin(21.1*hurt)*hit
    const rear=pulse(0,.359,.42,.613,strike)
    const spring=pulse(.394,.616,.713,.989,strike)
    const snap=pulse(.586,.686,.746,.924,strike)
    const opening=clamp(cry+spring*.71+rear*.69+attention*.31+hit*.69-snap*.81)
    const fold=smooth(0.,.79,down)
    const hunger=.63*attention+.25*cry+rear
    const weight=clamp(fold+stun*.54+still*.41)
    const rock=this.pot.drive(g.swing*.07-.22*rear+.19*spring-.16*hit-.12*weight,8.46,dt,.41)
    const arch=sin(t*1.261+.29*sin(t*2.054))
    p.reset()
    const crouch=weight*.17
    p.offset('Keel',.044*g.lean+.013*arch-.072*side*hit,
      .013*breathe+.032*g.load+.069*rear+.161*spring-.021*hit-crouch,
      .026*sin(.93*t)+.284*spring-.13*rear-.086*hit)
    p.rotate('Keel',.03*arch-.092*hunger-.232*spring+.063*hit+.033*still,
      -.11*g.swing+.133*gaze+.082*hit*side+.053*hand*spring,
      g.lean*.058+.033*arch+.267*hit*side+.058*fold)
    p.rotate('Wicker',-.038-.174*rock-.066*fold+.036*g.load,-.074*g.swing,.089*rock-.031*side*hit-.041)
    p.rotate('Crown',this.handle.drive(.87*rock-.29*hit,9.,dt,.214),.12*arch,.121*sin(t*.87))
    p.rotate('Sack',-.078*breathe+.183*spring,-.094*g.swing-.051*arch+.126*side*hit,.092*arch)
    p.rotate('Crop',.061*breathe-.047*rear,0,.059*g.lean)
    p.offset('Crop',0,.011*breathe+.013*opening,.008*arch)
    p.offset('Throat',.016*sin(t*1.91),.022*opening,.117*spring-.041*rear)
    p.rotate('Throat',.047*breathe-.074*attention-.163*rear-.071*spring+.073*fold-.31*hit,
      .338*gaze+.087*arch+.146*side*hit,-.127*side*hit-.074*g.lean)
    p.offset('Maw',0,.006*shiver,.173*spring-.009*still)
    p.rotate('Maw',.126*arch+.074*shiver+.071*rear+.26*pitch+.079*spring+.11*spasm-
      .082*weight,.267*gaze+.242*arch+.034*sin(4.92*t)+.27*hit,-.111*arch+.069*shiver+.213*side*hit)
    p.rotate('Palate',-.042*breathe-.384*opening,.031*arch,0)
    p.rotate('Lower',.06+.112*sin(3.41*t)+.482*opening-.129*still,.076*arch,.021*spasm)
    for(const [sign,letter] of [[1,'L'],[-1,'R']]){
      const wave=sin(2.57*t+.97*sign+.93*arch),fast=sin(5.71*t-1.7*sign)
      p.rotate('Lip'+letter,0,sign*(.061*wave+.13*breathe+.48*opening-.079*still),-.114*spasm)
      p.rotate('Feel'+letter,.154*arch+.141*wave+.234*hit+.324*still+.031*sin(11.*time),
        sign*(.27*arch+.16*wave-.44*spring+.32*rear),.081*sign*shiver)
      p.rotate('FeelEnd'+letter,.22*wave+.62*spasm+.079*fast,sign*(.24*fast+.182*wave),.15*fast)
      p.rotate('Taster'+letter,.091*wave-.09-.154*hunger-.251*spring-.247*fold,
        sign*(.091+.113*wave+.442*rear-.182*snap),sign*(.129*arch+.356*(opening+.3*still)))
      p.rotate('Frill'+letter,.14*wave-.39*snap+.19*rear,sign*(.076*fast-.32*snap+.39*rear),sign*.44*opening)
    }
    for(const f of g.feet){
      // The advancing toes leave one after another, then unfold before
      // the pad lands. A startle response grips the floor with all six.
      const curl=clamp(f.lift/.11)
      for(let j=0;j<3;j++){
        const suffix=f.key+j
        const r=sin(t*3.01+f.i*1.247+j*1.927+f.sign)
        const spread=.011+.289*curl+.019*hit+.017*fold+.028*r
        const x=f.z*.76,z=-f.x
        p.rotate('Digit'+suffix,spread*x,(j-1)*(.096-.226*curl),spread*z)
        p.rotate('Tip'+suffix,x*(.076*r+.391*curl-.111*still),0,z*(.046*r+.348*curl-.141*still))
      }
      f.bend.set(f.x*.67,1.31-.81*fold,f.z*.37)
    }
    p.fk()
    g.solve(p,'Keel',1,.19)
    p.fk()
    for(const [i,letter] of ['L','R'].entries()){
      const j=p.bones['Frill'+letter]
      this.points[i].set(i?.132:-.132,.09,.125).applyQuaternion(j.world).add(j.at)
    }
    this.gape=opening
    return this
  }
}
