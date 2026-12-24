import { wings, collegeLink } from './footprints.ts'
import { buildings, pools, bridges, deckHeight, riverX, halfRiver, supports, fence, towers,
  courtFences, gymAnnex, overpass, upperWalk, bridgePiers, bridgeStairs, flight } from './layout.ts'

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
      local(3,0,13,11,3)
      for(const s of towers) {
        local(-5.25,s*19,w+10.5,5,h,7.35)
        for(const t of towers) for(let j=-3;j<=6;j++) local(-12.25+3.5*j,s*19+t*1.65,1.05,1.28,7.35)
        local(11.65,s*19,3.7,5,7.35)
        local(7.68,s*15.1,3.04,2.47,3)
        local(2.06,s*7.6,.45,4,1.5)
      }
      add('motto',387,z,4,11,3)
      break
    case 'G2':
      for(const s of towers) local(s*7,0,1.2,1.2,4)
      local(0,0,13,.25,2.35)
      local(10,0,3.6,4,3.1)
      local(-10,0,3.8,.2,1.05)
      break
    case 'G3':
      local(-8,0,5.5,5,3.6)
      local(6,0,9,.45,1.5)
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
        const cut=16*(i+.5)/20
        local(-cut/2,d*((i+.5)/20-.5),w-cut,d/20)
      }
      local(-w/2-2,18,4,18,8.4)
      local(-w/2-1.6,0,3.2,42,8.4,4)
      local(-w/2-2,-19,3,12,4.2)
      local(-w/2+6,d/2+2,12,4,4.2)
      break
    case 'B4': {
      const edge=[[-24.3,-11,19],[-19,-19,23.5],[-18,-19.35,24.3],[-4,-24.3,24.3],[17,-19.24,24.3],[18,-19,23.57],[24.3,-6,19]]
      for(let i=1;i<edge.length;i++) {
        const [a,l,r]=edge[i-1], [t,L,R]=edge[i]
        const n=Math.ceil((t-a)/1.5)
        for(let j=0;j<n;j++) {
          const u=(j+.5)/n,left=l+(L-l)*u,right=r+(R-r)*u
          local((left+right)/2,a+(t-a)*u,right-left,(t-a)/n)
        }
      }
      break
    }
    default:
      for(const p of wings(b)) local(p.x,p.z,p.w,p.d,p.h)
      if(id==='A2'||id==='A3') local((id==='A2'?1:-1)*(w/2-4),d/2-5,8,10,20.5)
      if(id==='B1'||id==='B2') {
        const {columns,beams}=collegeLink(b)
        for(const p of columns) local(p.x,p.z,1,1.25,7.35)
        for(const p of beams) local(p.x,p.z,p.w,p.d,8.5,7.35)
      }
      if(id==='A8') local(0,0,14,14,4.3)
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
for (const {x,z} of supports) add('column',x,z,1.15,1.15,5)
for (const z of [82,105]) add('skywalk',-13.5,z,29.8,12,8.2,4.6)
add('canopy',-13.5,128,34,16,5.9,4.7)
for(const b of bridges) for(const s of towers)
  add(b.id,(b.west+b.east)/2,b.z+s*b.width/2,b.east-b.west,.22,4)
for(const s of towers) {
  add('fence',s*fence.x,0,1,2*fence.z,4)
  add('fence',0,s*fence.z,2*fence.x,1,4)
}

export function floorAt(x:number,z:number) {
  for(const b of bridges) if(Math.abs(z-b.z)<b.width/2 && (b===overpass || (x>=b.west && x<=b.east)))
    return deckHeight(b,x)
  return 0
}
export function blocked(x:number,z:number,y:number,radius=.31,body=1.75) {
  if(Math.abs(x)>=fence.x || Math.abs(z)>=fence.z) return true
  if(Math.abs(x-riverX(z))<halfRiver+radius &&
    !bridges.some(b=>Math.abs(z-b.z)<b.width/2-radius && x>=b.west && x<=b.east)) return true
  return solids.some(c=>Math.abs(x-c.x)<c.w/2+radius && Math.abs(z-c.z)<c.d/2+radius &&
    y+body>c.base && y<c.h)
}
