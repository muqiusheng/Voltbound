export type RushOptions = { withGuide?:boolean; limitSec?:number; autoStart?:boolean }

export class Rush {
  active=false
  started=false
  finished=false
  won=false
  elapsedSec=0
  limitSec=85
  bestSec:number|null=null
  usedGuide=false

  get remainingSec() { return this.limitSec-this.elapsedSec }

  start({withGuide=false,limitSec=85,autoStart=false}:RushOptions={}) {
    this.stop()
    this.active=true
    this.started=autoStart
    this.usedGuide=withGuide
    if(Number.isFinite(limitSec) && limitSec>0) this.limitSec=limitSec
  }

  stop() {
    Object.assign(this,new Rush(),{bestSec:this.bestSec})
  }

  advance(seconds:number,moved:boolean,arrived:boolean) {
    if(!this.active || this.finished || !Number.isFinite(seconds) || seconds<0) return
    this.started ||= moved
    if(!this.started) return
    this.elapsedSec=Math.min(this.limitSec,this.elapsedSec+seconds)
    this.finished=this.remainingSec===0 || arrived
    this.won=arrived && this.remainingSec>0
    if(this.won) this.bestSec=Math.min(this.bestSec??Infinity,this.elapsedSec)
  }
}
