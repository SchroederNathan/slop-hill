import {V,Q,sides,rot,clamp,gauss,pulse,smooth,Spring,grip} from './rig.js'
import {boots,Stance} from './stance.js'

const {sin,cos}=Math
const goal=V(),palm=Q(),bend=V()
const faces=['Proxy','Near_L','Far_R','Near_R','Far_L']

export class Toller {
  constructor(pose,scale=1){
    this.pose=pose
    this.stance=new Stance(boots(.192,.122,-.003),{scale,period:.878,limp:.097,
      turnRadius:.104,reach:.342,trigger:.143,lift:.093,stance:.192,roll:.237,drag:.847})
    this.flare=new Spring()
    this.tongue=new Spring()
    this.drape=[new Spring(),new Spring()]
    this.trail=[new Spring(),new Spring()]
    this.points=[V(),V()]
  }
  update(dt,state,floor){
    const p=this.pose,g=this.stance.advanceFeet(dt,state,floor)
    const {time,seed=0,strike=0,hand=-1,hurt=0,down=0,attention=0,cry=0,
      side=1,pitch=0,gaze=0,stun=0}=state
    const t=time+seed
    const air=sin(1.2417*t+.763*sin(t*1.081)),arch=cos(.615*t+.787*air)
    const stagger=pulse(0,.204,.339,1,hurt),shock=stagger*sin(18.*hurt)
    const fall=smooth(.013,.89,down)
    const gather=pulse(.01,.38,.437,.578,strike)
    const rush=pulse(.422,.619,.71,.974,strike)
    const boom=pulse(.542,.629,.68,.9,strike)
    const tilt=arch*.133+g.lean*.1+side*stagger*.257
    const chest=clamp(cry+gather*.88+rush+.061*attention+.06*air+.358*stagger)
    const sway=this.flare.drive(g.swing*.146+.069*air-.096*stagger,5.16,dt,.35)
    const turn=sway+.136*gaze-.226*side*stagger
    const bendOver=.213*fall+.117*stun
    p.reset()
    p.offset('Hips',.06*g.lean-.047*side*stagger+.014*arch,
      -.077+.034*g.load-.037*gather-.137*fall-.066*stun,
      .118*rush-.042*stagger+.02*air)
    p.rotate('Hips',-.063-.031*air+.036*rush,.111*g.swing,.018-.053*g.lean)
    p.rotate('Waist',.12+.024*air-.106*gather+.158*rush+.153*fall-.139*stagger,
      -.092*g.swing+.071*turn,-.164*tilt)
    p.rotate('Frame',.04+bendOver+.051*rush-.107*gather-.085*stagger,
      -.046*g.swing+turn*.257,.075*g.lean-.079*tilt)
    p.rotate('Yoke',.061*air-.048*attention+.014*shock,.084*turn-.106*side*stagger,.163*tilt)
    p.rotate('Mast',.137-.163*attention+.193*bendOver-.023*stagger,.171*gaze,-.061*g.lean)
    const bell=clamp(-.043+.083*air+.091*g.load+.093*sway+.184*gather-.661*rush+
      .083*shock+.117*stagger+.163*fall,-.694,.27)
    const clapper=this.tongue.drive(-sway*.29-.121*air+.081*stagger,8.31,dt,.18)
    p.rotate('Bell',bell,-.037*air,.103*tilt)
    p.rotate('Clapper',clamp(clapper+.169*rush-.471*boom+.073*shock,-.317,.304),0,.096*tilt)
    for(const [i,name] of faces.entries()){
      // Attention travels across the row instead of snapping five
      // ceramic masks to the same heading on one frame.
      const delay=i*.076
      const swivel=t-delay+1.724*i
      const flinch=gauss((sin(.579*swivel+1.746*i)-.32)*8.6)
      const call=pulse(.031+delay,.296+delay,.711+delay*.44,.923+delay*.22,strike)
      const head=sin(swivel*1.037+.42*arch)
      p.rotate(name,.057+.072*head+.762*pitch+.126*attention-.211*call+.133*stagger+.227*fall,
        .177*head+.416*gaze-.147*flinch+call*(i?(i%2?-.346:.346):-.134*hand),
        .088*cos(swivel*2.317)+.071*flinch-.131*stagger*side+.123*shock)
    }
    for(const [i,[sign,s]] of sides.entries()){
      const fabric=this.drape[i].drive(.133*g.swing*sign+.057*g.lean-.153*rush+.141*stagger,7.4,dt,.52)
      const skirt=this.trail[i].drive(.057*air+.153*sign*g.swing+.14*rush+.111*stagger,8.3,dt,.54)
      p.rotate('Ribs'+s,.034*air+.081*shock,sign*(.021+.327*chest-.064*stun),sign*.047*chest)
      p.rotate('Train'+s,.092+skirt,sign*.019*arch,sign*(.012+.046*fall))
      p.rotate('Fringe'+s,.046+skirt*.77,sign*.036*air,-.069*skirt)
      p.offset('Train'+s,sign*.02*fall,.063+.178*fall+.062*stun,.018)
      p.offset('Fringe'+s,0,.086*g.load+.032*Math.abs(skirt),0)
      p.rotate('Shawl'+s,.073+fabric,.167*sway,sign*(.027+.023*attention))
      p.rotate('Flounce'+s,.071+.74*fabric,.107*sway,-.079*fabric)
      p.rotate('Braid'+s,-.044-.317*chest,.162*side*stagger+.034*sign*air,.112*sway)
      p.rotate('Knot'+s,.831*fabric-.194*chest,.122*arch,.047*air+.073*g.lean)
      const step=sign*.117*g.swing
      p.rotate('Shoulder'+s,.096+step-.091*gather-.106*rush+.117*stagger,
        sign*(-.071-.079*arch),sign*(.029+.087*attention+.19*gather+.13*stagger-.079*fall))
      p.rotate('Elbow'+s,-.168+.073*air-.067*sign+.057*step-.233*gather+.154*stagger,
        sign*(-.249+.103*air),-.087*sign)
      p.rotate('Wrist'+s,-.154+.117*arch,sign*(.126*air+.16*attention),sign*(.212+.067*tilt))
      const close=.173+.079*air+.061*sign-.141*gather+.321*boom+.231*stagger+.19*fall
      grip(p,sign,s,[close*.76,close-.118,close,close+.071,close+.147],.332+.327*gather,
        .032*chest,t*9.88)
    }
    p.fk()
    g.solve(p,'Hips')
    p.fk()
    const spread=pulse(.043,.34,.724,.984,strike)
    if(spread>0)for(const [sign,s] of sides){
      const reach=smooth(.41,.613,strike)*smooth(.944,.706,strike)
      const fast=hand===sign
      const h=fast?1.:.86
      goal.set(sign*(.914-.722*reach*h),1.497+.357*gather-.352*pitch+.032*sign-.26*boom+.151*reach,
        .539+.909*reach*h)
      bend.set(sign,-.774,-.179)
      rot(-1.103-.376*reach,-sign*.16,.46*sign,'YXZ',palm)
      p.solve('Shoulder'+s,'Elbow'+s,'Wrist'+s,goal,bend,palm,spread,-.293*sign)
      // Keep the weight of the mantle behind the back when the arm rises.
      const q=p.q('Shoulder'+s)
      p.q('Shawl'+s).slerp(palm.copy(q).invert(),.773*spread)
    }
    p.fk()
    for(const [i,[sign,s]] of sides.entries())this.points[i].copy(p.at('Middle3'+s))
    this.gape=chest
    this.ring=boom
    return this
  }
}
