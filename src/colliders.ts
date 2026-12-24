import { wings } from './footprints.ts'
import { buildings, pools, bridges, deckHeight, riverX, halfRiver, supports, courtyardPiers, fence, perimeterOpenings,
  fenceSegments, towers, courtFences, gymAnnex, overpass, upperWalk, bridgePiers, bridgeStairs, flight } from './layout.ts'

export type Collider = {id:string,x:number,z:number,w:number,d:number,h:number,base:number}
export const solids: Collider[]=[]
function add(id:string,x:number,z:number,w:number,d:number,h:number,base=0) {
  solids.push({id,x,z,w,d,h,base})
}
for (const b of buildings) {
  const {id,x,z,w,d,h}=b
  const local=(a:number,t:number,width:number,depth:number,top=h,base=0)=>
    add(id,x+a,z+t,width,depth,top,base)
  switch (id) {
    case 'A0':
      local(0,0,w-14.4,d)
      for(const s of towers) {
        local(0,s*(d/4+6.5),w,d/2-13,8)
        local(0,0,w,26,8,7.7)
        local(w/2-4,s*10,1.6,1.6,7.7)
      }
      break
    case 'G1':
      // Central granite sign wall & floral island + straight 90m x 10m 2F stone colonnades (x=328..418).
      local(3,0,13,11,3)
      for(const s of towers) {
        const cz=s*21.5
        local(-43,cz,90,10,8.5,7.35)
        for(const t of towers) for(let i=0;i<14;i++) local(-86+i*6.5,cz+t*4.1,1.15,1.15,7.35)
        local(2,cz,3.8,10,7.35)
        local(7.68,s*14.8,3.04,2.47,3)
        local(2.06,s*7.6,.45,4,1.5)
      }
      // Motto stone relocated to east ceremonial plaza head west of East Ring Road.
      add('motto',292,-6,4.5,11,3.2)
      break
    case 'G2':
      for(const s of towers) local(s*7,0,1.2,1.2,4)
      local(0,0,13,.25,2.35)
      local(10,0,3.6,4,3.1)
      local(-4,-1.6,3.6,.24,1.05)
      break
    case 'G3':
      // East-side guardhouse (平安屋), booth/turnstile, retractable gate, west brick pier.
      local(9.5,-2.2,6,5,3.6)
      local(6.1,-0.5,1.6,2.2,2.4)
      local(-6.5,0,1,1,2.5)
      local(-.3,0,10.8,.45,1.55)
      break
    case 'D3':
      local(-w/2-7,0,12,92)
      for(const a of [-34,0,34]) local(-w/2-15,a,4,7,5)
      break
    case 'P3_TECH':
      for (const s of towers) local(0,s*(d/4+5),w,d/2-10)
      local(0,0,20,20,16,8)
      break
    case 'AIR_DOME':
      for(let i=-10;i<10;i++) {
        const t=(i+.5)/10
        local(0,t*d/2,w*Math.sqrt(1-t*t),d/20,h*Math.sqrt(1-t*t))
      }
      break
    case 'C10':
      for(let i=0;i<20;i++) {
        const cut=16.7*(i+.5)/20
        local(-cut/2,d*((i+.5)/20-.5),w-cut,d/20,8.4,0)
      }
      local(-10.1,0,33.8,56.7,13.85,8.4)
      for(let i=0;i<6;i++) {
        const offset=16*(i+.5)/6
        const east=w/2-16.7*offset/d
        local((6.8+east)/2,offset-d/2,east-6.8,16/6,13.85,8.4)
      }
      local(-35.475,20.85,16.95,15,8.6,0)
      local(-25.6,-17.8,2.8,11.5,4.2,0)
      break
    case 'B4':
      // Three interlocking terracotta-red sculptural volumes (North sloped bar, Central-South theatre, SW 2F annex).
      local(0,-13.5,46,19,17)
      local(9,8.5,28,25,17.5)
      local(-13.5,13,17,16,9)
      break
    default:
      for(const p of wings(b)) local(p.x,p.z,p.w,p.d,p.h)
      if(id==='A2'||id==='A3') local((id==='A2'?1:-1)*(w/2-4),d/2-5,8,10,20.5)
      if(id==='A8') local(0,6.5,19,20,8.6)
      if(id==='A6') for(const i of [-2,-1,1,2]) for(const r of [1,4]) local(w/2-r,i*5,.7,.7,4.6)
      if(id==='C1') for(const i of [-9,-6,6,9]) local(-w/2-3,i,.45,.45,2.8)
  }
}
for (const p of pools) add('pool',p.x,p.z,p.w,p.d,4)
add('gymAnnex',gymAnnex.x,gymAnnex.z,gymAnnex.w,gymAnnex.d,gymAnnex.h)
for(const {id,x1,z1,x2,z2} of courtFences)
  add(id+'_fence',(x1+x2)/2,(z1+z2)/2,x2-x1||.08,z2-z1||.08,2.8)
for(const {x,z} of bridgePiers) add('overpassPier',x,z,1.05,1.05,4.1)
for(const {x,z,dir} of bridgeStairs) {
  const length=2*flight.run+flight.landing
  add('overpassStairs',x,z+dir*length/2,flight.width,length,upperWalk.y)
}
const {arm,east,width,y}=upperWalk
add('overpassDeck',(arm+east)/2,upperWalk.z,east-arm+width,width,y,y-.56)
add('overpassArm',arm,254.7,width,11.4,y,y-.56)
add('overpassArm',east,258.2,width,4.4,y,y-.56)
add('relief',-46,41,10,.6,2.6)
for (const {x,z} of supports) add('column',x,z,1.15,1.15,4.4)
for (const {x,z} of courtyardPiers) add('courtColumn',x,z,.7,.7,4.4)
// North 2F open-air glass skybridge (z=76.7, locked between A2/A3 north wings)
add('skywalk',-13.5,76.7,30.2,5.4,6.0,4.0)
// South inner 2F enclosed glass skybridge (z=118.5, locked between A2/A3 5F corner towers)
add('skywalk',-13.5,118.5,30.2,8.0,8.5,4.8)
// Flanking 1F N-S courtyard colonnade roofs (open underneath at grade)
add('courtCanopy',-30.9,97.2,5.0,27.5,5.0,4.3)
add('courtCanopy',3.9,97.2,5.0,27.5,5.0,4.3)
// Wide 72m south covered arcade roof (open underneath at grade)
add('canopy',-13.5,127.5,72.0,10.0,6.5,4.3)
for(const b of bridges) for(const s of towers)
  add(b.id,(b.west+b.east)/2,b.z+s*b.width/2,b.east-b.west,.22,4)
for(const [a,b] of fenceSegments(fence.west,fence.east,perimeterOpenings.south))
  add('fence',(a+b)/2,fence.z,b-a,.6,2.5)
for(const [a,b] of fenceSegments(fence.west,fence.east,perimeterOpenings.north))
  add('fence',(a+b)/2,-fence.z,b-a,.6,2.5)
for(const [a,b] of fenceSegments(-fence.z,fence.z,perimeterOpenings.east))
  add('fence',fence.east,(a+b)/2,.6,b-a,2.5)
for(const [a,b] of fenceSegments(-fence.z,fence.z,perimeterOpenings.west))
  add('fence',fence.west,(a+b)/2,.6,b-a,2.5)

export function floorAt(x:number,z:number) {
  for(const b of bridges) if(Math.abs(z-b.z)<b.width/2 && (b===overpass || (x>=b.west && x<=b.east)))
    return deckHeight(b,x)
  return 0
}
export function blocked(x:number,z:number,y:number,radius=.31,body=1.75) {
  if(x<=fence.west || x>=fence.east || Math.abs(z)>=fence.z) return true
  if(Math.abs(x-riverX(z))<halfRiver+radius &&
    !bridges.some(b=>Math.abs(z-b.z)<b.width/2-radius && x>=b.west && x<=b.east)) return true
  return solids.some(c=>Math.abs(x-c.x)<c.w/2+radius && Math.abs(z-c.z)<c.d/2+radius &&
    y+body>c.base && y<c.h)
}
