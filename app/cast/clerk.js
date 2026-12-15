import {V,Q,rot,sides,clamp,mix,smooth,pulse,gauss,Spring,grip} from './rig.js'
import {boots,Stance} from './stance.js'

const {sin,cos}=Math
const goal=V(),bend=V(),target=V(),wrist=Q()
const cords=['Four','One','Seven']

export class Clerk {
  constructor(pose,scale=1){
    this.pose=pose
    this.stance=new Stance(boots(),{scale})
    this.swing=[new Spring(),new Spring(),new Spring()]
    this.sway=[new Spring(),new Spring(),new Spring()]
    this.tails=[new Spring(),new Spring()]
    this.points=[V(),V()]
  }
  update(dt,state,floor){
    const p=this.pose,g=this.stance.advanceFeet(dt,state,floor)
    const {time,attention=0,seed=0,gaze=0,pitch=0,strike=0,hand=-1,hurt=0,stun=0,
      down=0,side=1,cry=0}=state
    const t=time+seed,move=clamp(g.speed/.59),walk=g.swing,lean=g.lean
    const breathe=sin(1.652*t+.68*sin(t*.637))+.136*sin(4.68*t+2.31)
    const twitch=gauss(8.3*(sin(.84*t+.33*sin(2*t))-.318))
    const clutch=gauss(5.14*(sin(t*1.41)-.41))
    const tilt=sin(t*.691+sin(t*.77)*1.214)
    const stagger=pulse(0,.164,.294,1,hurt)
    const recoil=stagger*side
    const knee=smooth(0,.735,down),slump=smooth(.271,1,down)
    const draw=pulse(0,.32,.371,.587,strike)
    const swing=pulse(.374,.626,.69,.988,strike)
    const snatch=pulse(.554,.676,.8,.964,strike)
    const lunge=swing-.39*draw
    const twist=hand*(draw*.481-swing*.359)
    const strain=clamp(stagger+stun+.61*draw+.65*cry)
    const shock=stagger*sin(hurt*32.)
    const drop=-.101+.029*g.load-.038*stun-.021*strain-.034*draw-.031*swing
    p.reset()
    p.offset('Hips',mix(lean*.052+.023*tilt-.037*recoil,.024,knee),
      mix(drop,-.478,knee),mix(.008+.012*move+.113*lunge-.071*stagger,-.086,knee))
    p.rotate('Hips',mix(-.067+.032*move,.324,knee),.101*walk+.088*twist,
      mix(.037-.049*lean-.078*recoil,-.09,knee))
    p.rotate('Belly',.162+.018*breathe+.052*attention+.051*draw-.174*stagger+.271*slump,
      .097*twist-.104*recoil-.063*walk,.056+.047*sin(t*.951)-.094*recoil)
    p.rotate('Ribs',.063+.022*breathe+.121*stun+.102*swing-.181*stagger+.379*slump,
      -.084*walk+.457*twist-.179*recoil+gaze*.15,-.072+.073*lean-.077*recoil)
    p.rotate('Chest',.048-.041*breathe-.106*draw+.097*swing+.364*slump+.06*shock,
      .437*twist-.05*walk+gaze*.13-.139*recoil,.074+.214*twist-.132*recoil-.034*lean)
    p.rotate('Neck',.088+.312*stun-.236*attention+.091*shock+.11*slump,
      -.17*tilt+.237*gaze+.117*twitch,-.14+.073*sin(t*1.13))
    p.rotate('Nape',.10-.14*attention-.041*walk+.131*slump-.34*stagger+.044*twitch,
      .14*gaze-.186*recoil+.032*sin(2*t),.217*tilt-.14*recoil)
    p.rotate('Head',-.242+.114*tilt-.074*twitch+.063*breathe+.13*draw+.36*stun-.147*stagger+
      pitch*.78-.083*swing+.27*slump,.391*gaze+.33*tilt*(1-attention)-.226*twitch-.242*recoil,
      -.263+.098*attention+.079*sin(t*1.73)+.223*twitch+.118*shock+.28*slump)
    const gape=clamp(.174+.103*breathe+.13*clutch+.611*cry+.498*stagger+.83*swing+.32*draw)
    p.rotate('Jaw',-.021+.306*gape+.017*sin(12.4*t),.043*twitch,.017*clutch)
    p.rotate('Tongue',.041*sin(5.2*t)+.12*gape,0,.136*sin(2.28*t)+.13*strain)
    for(const [i,[sign,s]] of sides.entries()){
      const striking=hand===sign
      p.rotate('Fold'+s,.014*cos(t*7+sign),sign*(-.096+.286*gape+.013*sin(4*t+sign)),
        sign*(-.057+.225*gape+.01*sin(t*6+sign)))
      p.rotate('Clavicle'+s,-.024-.084*strain+.081*sign*walk,-.051*sign*(striking?swing:0),
        sign*(.055*strain+.036*breathe)-.079)
      const follow=(striking?.14*draw-.97*swing:.341*swing-.317*draw)
      const trail=.061*sin(1.82*t+sign)+.167*sign*walk+.087*move
      p.rotate('Shoulder'+s,.084+trail-.068*attention+.183*stagger+follow,
        -.091*sign-.047*sin(1.16*t+sign),sign*(.01+.038*tilt+.041*sign*lean+.172*stagger+.107*strain))
      p.rotate('Elbow'+s,-.25-.169*(sign===-1?1:0)-.096*tilt+.069*sign*walk-
        .161*attention-.39*stagger,-.27*sign+.193*sin(.631*t+sign),-sign*.047)
      p.rotate('Wrist'+s,.115+.16*tilt+.063*sin(3.91*t+sign)-.448*strain,sign*.23*tilt,
        sign*(.148+.111*sin(t*1.673+sign)+.216*stun))
      const finger=.147+.059*sign+.042*breathe+.087*clutch+.103*strain+(striking?.43*snatch:0)
      grip(p,sign,s,[finger+.18,finger-.099,finger+.021,finger+.062,finger+.186],.44+.131*tilt,
        .021+.054*twitch,t*13.21)
      const v=this.tails[i].drive(.156*sign*walk+.106*move-.09*lean+stagger*.393,9.8,dt,.44)
      p.rotate('Tail'+s,v+.185*knee,.043*sin(t*.93+sign),sign*(.096+.076*strain))
    }
    for(let i=0;i<3;i++){
      const swing=this.swing[i].drive(lean*.121+twist*.323-.31*recoil,10-i,dt,.29)
      const pitch=this.sway[i].drive(g.load*.206+.36*strain+.469*lunge+.28*slump,12-i,dt,.26)
      p.rotate(cords[i],-.062-.091*i-Math.max(0,pitch),.072*sin(t*.741+i),swing+.061*breathe)
    }
    p.fk()
    for(const f of g.feet)if(knee>0){
      f.goal.lerp(target.set(f.sign*.203,.154,-.422),knee)
      f.goal.y+=.153*Math.sin(Math.PI*knee)
      f.orient.slerp(rot(2.412,f.sign*.11,0,'YXZ',wrist),knee)
    }
    g.solve(p,'Hips')
    p.fk()
    for(const [i,[sign,s]] of sides.entries()){
      const reaching=sign===hand
      const weight=reaching?pulse(.044,.31,.76,.997,strike):0
      if(weight||slump){
        // Draw back to the side, then reach across the last fraction of
        // the lunge. The fingers close after the tips arrive at the target.
        const reach=smooth(.31,.613,strike)*smooth(.962,.725,strike)
        goal.set(sign*(.643-.57*reach+.165*sin(Math.PI*reach)),1.426+.129*draw+.126*reach-
          .341*pitch*reach-.21*snatch,.066+1.207*reach)
        bend.set(.957*sign,-.506,-.23)
        goal.lerp(target.set(sign*.603,.234+.116*sin(Math.PI*slump),.866+.127*sign),slump)
        bend.lerp(target.set(sign,.17,-.92),slump)
        rot(-.93-reach*.561+slump*.043,-sign*.124,sign*.54,'YXZ',wrist)
        p.solve('Shoulder'+s,'Elbow'+s,'Wrist'+s,goal,bend,wrist,Math.max(slump,weight),-.179*sign)
      }
    }
    p.fk()
    for(const [i,[sign,s]] of sides.entries())this.points[i].copy(p.at('Middle3'+s))
    this.gape=gape
    return this
  }
}
