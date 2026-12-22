import { floorAt, blocked } from './colliders.ts'

export type Input = { forward?: number | boolean; right?: number | boolean; run?: boolean; jump?: boolean }
export const stepHeight = .45

export class Player {
  x = -97.2
  z = 216
  y = 0
  yaw = 0
  pitch = 0
  vy = 0
  grounded = true
  distance = 0
  elapsed = 0
  arrived = false

  teleport(x: number,y: number,z: number,yaw = 0,pitch = 0) {
    if (![x,y,z,yaw,pitch].every(Number.isFinite)) throw new Error('Invalid coordinates')
    const ground = floorAt(x,z)
    Object.assign(this, new Player(), {x,z,y:Math.max(y,ground),yaw,pitch,grounded:y<=ground})
  }

  step(input: Input, dt: number, stopOnArrival=false) {
    if (!Number.isFinite(dt) || dt<=0) return
    const f = Number(input.forward || 0), r = Number(input.right || 0)
    const speed = (input.run ? 3.2 : 1.35)/Math.max(1,Math.hypot(f,r))
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw)
    // Bound horizontal displacement to 5.4 cm even under long automation steps.
    const n = Math.ceil(dt*60), t = dt/n
    const dx = (f*sin + r*cos)*speed*t, dz = (r*sin - f*cos)*speed*t
    if (input.jump && this.grounded) {
      this.vy = 4.6
      this.grounded = false
    }
    // Finish measuring the current input even when a substep first reaches the stairs.
    const measuring = !this.arrived
    for(let i=0;i<n;i++) {
      const x = this.x, z = this.z
      if (dx && !blocked(x+dx,z,this.y)) this.x += dx
      if (dz && !blocked(this.x,z+dz,this.y)) this.z += dz
      const ground = floorAt(this.x,this.z)
      this.vy -= 9.81*t
      this.y += this.vy*t
      if (this.y<=ground || (this.grounded && this.y-ground<stepHeight)) {
        this.y = ground
        this.vy = 0
        this.grounded = true
      } else this.grounded = false
      if (measuring) {
        this.distance += Math.hypot(this.x-x,this.z-z)
        if (this.distance>0) this.elapsed += t
        this.arrived ||= this.x>=-30.4 && this.x<=-26.2 && Math.abs(this.z-97.2)<=4
        if(stopOnArrival && this.arrived) return (i+1)*t
      }
    }
    return dt
  }
}
