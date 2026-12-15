// Decouple short presses from animation frames. A step followed by Use can
// arrive before a fixed tick. Preserve both edges and their order.
const commands={KeyA:-1,ArrowLeft:-1,ArrowUp:-1,KeyD:1,ArrowRight:1,ArrowDown:1,
  Escape:'leave',KeyR:'other',Backspace:'other',KeyE:'use',Space:'use',Enter:'use',NumpadEnter:'use'}
const code={leave:32,other:65536,use:4}
const buttons=c=>code[c]??0
const delta=c=>typeof c==='number'?c:0

export class Switches {
  constructor(){
    this.id=0
    this.clear()
  }
  clear(){
    this.actions=[]
    this.hold=0
    this.wheel=0
    this.lastWheel=-Infinity
    this.lastStep=-Infinity
    this.delay=0
  }
  send(c){
    if(c==='leave')this.clear()
    if(this.actions.length<20)this.actions.push(c)
  }
  press(step){
    this.send(step)
    this.hold=step
    this.delay=this.id===27?34:21
  }
  release(step=this.hold){
    if(this.hold===step)this.hold=0
  }
  key(e){
    const c=commands[e.code]
    if(!c)return
    if(['Space','Enter'].includes(e.code)&&e.target.closest?.('button:focus-visible'))return
    e.preventDefault()
    if(e.repeat)return
    if(typeof c==='string')this.send(c)
    else this.press(c)
  }
  up(e){
    if(typeof commands[e.code]==='number')this.release(commands[e.code])
  }
  turn(e){
    if(e.timeStamp-this.lastWheel>145)this.wheel=0
    this.lastWheel=e.timeStamp
    this.wheel+=e.deltaMode?e.deltaY*36:e.deltaY
    if(Math.abs(this.wheel)>=31&&e.timeStamp-this.lastStep>86){
      this.send(Math.sign(this.wheel))
      this.lastStep=e.timeStamp
      this.wheel=0
    }
  }
  drive(sim,flags){
    if(this.hold&&--this.delay<=0){
      this.send(this.hold)
      this.delay=this.id===27?32:this.id===26?19:this.id===14?6:10
    }
    const c=this.actions.shift()
    sim.drive(0,0,0,0,flags|buttons(c),delta(c))
  }
}
