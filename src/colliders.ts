import { buildings, pools, bridges, deckHeight, riverX, halfRiver, supports, fence, towers } from './layout.ts'

export type Collider = {id:string,x:number,z:number,w:number,d:number,h:number,base:number}
export const solids: Collider[]=[]
function add(id:string,x:number,z:number,w:number,d:number,h:number,base=0) {
  solids.push({id,x,z,w,d,h,base})
}
for (const {id,x,z,w,d,h} of buildings) {
  switch (id) {
    case 'A1': case 'A2': case 'A3':
      for(const s of towers) add(id,x,z+s*(d/2-6),w,12,h)
      add(id,x-w/2+6,z,12,d-24,h)
      if(id==='A2') {
        for(const s of towers) add(id,-34.4,z+s*9,12,10,h)
        add(id,-35.4,z,10,8,h)
        add(id,-29.4,z,2,8,h,4)
      } else add(id,x+w/2-6,z,12,d-24,h)
      break
    case 'G1':
      add(id,x+3,z,13,11,h)
      for(const s of towers) add(id,x,z+s*19,w,5,h)
      add(id,x,z,w,d,h,6.7)
      add('motto',387,z,4,11,3)
      break
    case 'G3':
      for (const s of towers) add(id,x+s*9,z,3.6,d,h)
      add(id,x,z,w,d,h,4)
      break
    case 'D3':
      add(id,x-w/2+4,z,8,92,h)
      break
    case 'P3_DORM_NORTH':
      for(const s of towers) add(id,x+s*24,z,37,d,h)
      break
    case 'P3_TECH':
      for (const s of towers) add(id,x,z+s*(d/4+5),w,d/2-10,h)
      add(id,x,z,20,20,16,8)
      break
    default: add(id,x,z,w,d,h)
  }
}
for (const p of pools) add('pool',p.x,p.z,p.w,p.d,4)
for (const {x,z} of supports) add('column',x,z,.65,.65,5)
for (const z of [82,105]) add('skywalk',-13.5,z,29.8,6,8.2,4.6)
add('canopy',-13.5,128,34,16,5.3,4.7)
for(const b of bridges) for(const s of towers)
  add(b.id,(b.west+b.east)/2,b.z+s*b.width/2,b.east-b.west,.22,4)
for(const s of towers) {
  add('fence',s*fence.x,0,1,2*fence.z,4)
  add('fence',0,s*fence.z,2*fence.x,1,4)
}

export function floorAt(x:number,z:number) {
  if (Math.abs(z-97.2)<=4 && x>=-30.4 && x<=-25.4)
    return x<=-27.4 ? .42 : x<=-26.4 ? .28 : .14
  for(const b of bridges) if(Math.abs(z-b.z)<b.width/2 && x>=b.west && x<=b.east)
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
