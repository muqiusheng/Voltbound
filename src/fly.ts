import { blocked } from './colliders.ts'
import { fence } from './layout.ts'

const clamp=(value:number,min:number,max:number)=>Math.max(min,Math.min(max,value))
const obstacle=(x:number,y:number,z:number)=>blocked(x,z,y,.5,.9)

export type FlyInput = { forward?:number; right?:number; up?:number; boost?:boolean }

export class Fly {
  x=0
  y=2
  z=0
  yaw=0
  pitch=0
  speed=18
  noclip=true
  private vx=0
  private vy=0
  private vz=0

  teleport(x:number,y:number,z:number,yaw=0,pitch=0) {
    if(![x,y,z,yaw,pitch].every(Number.isFinite)) throw new Error('Invalid flight coordinates')
    this.x=clamp(x,-700,700)
    this.y=clamp(y,.6,450)
    this.z=clamp(z,-600,600)
    this.yaw=yaw
    this.pitch=clamp(pitch,-Math.PI/2,Math.PI/2)
    this.vx=this.vy=this.vz=0
    if(!this.noclip) this.ensureClear()
  }

  setNoclip(enabled:boolean) {
    this.noclip=enabled
    if(!enabled) this.ensureClear()
  }

  private ensureClear() {
    if(!obstacle(this.x,this.y,this.z)) return
    // The shared walking collider treats the river and perimeter as infinitely tall.
    this.x=clamp(this.x,2-fence.x,fence.x-2)
    this.z=clamp(this.z,2-fence.z,fence.z-2)
    const origin=this.x
    for(let i=1;obstacle(this.x,450,this.z);i++) this.x=origin+(i%2?1:-1)*Math.ceil(i/2)
    while(obstacle(this.x,this.y,this.z)) this.y=Math.min(450,this.y+.5)
  }

  setSpeed(mps:number) {
    if(Number.isFinite(mps)) this.speed=clamp(mps,5,90)
  }

  step({forward=0,right=0,up=0,boost=false}:FlyInput,dt:number) {
    if(!Number.isFinite(dt) || dt<=0) return
    const sin=Math.sin(this.yaw),cos=Math.cos(this.yaw)
    const flat=forward*Math.cos(this.pitch)
    const x=flat*sin+right*cos, y=forward*Math.sin(this.pitch)+up, z=right*sin-flat*cos
    const scale=this.speed*(boost?2.4:1)/Math.max(1,Math.hypot(x,y,z))
    // Integrate exponential damping exactly so long test steps match short frames.
    const blend=1-Math.exp(-10*dt)
    const ax=(x*scale-this.vx)*blend, ay=(y*scale-this.vy)*blend, az=(z*scale-this.vz)*blend
    const endX=clamp(this.x+x*scale*dt-ax/10,-700,700)
    const endY=clamp(this.y+y*scale*dt-ay/10,.6,450)
    const endZ=clamp(this.z+z*scale*dt-az/10,-600,600)
    this.vx+=ax
    this.vy+=ay
    this.vz+=az
    if(this.noclip) {
      this.x=endX
      this.y=endY
      this.z=endZ
      return
    }
    // Subdivide boosted motion and slide along clear axes, including under bridges.
    const dx=endX-this.x, dy=endY-this.y, dz=endZ-this.z
    const count=Math.ceil(Math.hypot(dx,dy,dz)/.35)
    for(let i=0;i<count;i++) {
      const nx=this.x+dx/count, ny=clamp(this.y+dy/count,.6,450), nz=this.z+dz/count
      if(dx && !obstacle(nx,this.y,this.z)) this.x=nx
      if(dy && !obstacle(this.x,ny,this.z)) this.y=ny
      if(dz && !obstacle(this.x,this.y,nz)) this.z=nz
    }
  }
}
