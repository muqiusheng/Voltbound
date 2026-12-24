import { type Building, towers } from './layout.ts'

// Local coordinates in metres. Each solid wing is shared by rendering, paving aprons and collision.
export function wings({id,w,d,h}:Building) {
  const parts:{x:number,z:number,w:number,d:number,h:number,floors:number}[]=[]
  const add=(x:number,z:number,width:number,depth:number,floors:number,height=h)=>
    parts.push({x,z,w:width,d:depth,h:height,floors})
  const court=(side:number,floors:number,t=12,south=t)=>{
    const span=d-t-south
    add(0,(t-d)/2,w,t,floors,h)
    add(0,(d-south)/2,w,south,floors,h)
    for(const s of towers) if(s!==side) {
      const low=id==='C1' && s===-1
      add(s*(w-t)/2,(t-south)/2,t,span,low?3:floors,low?10:h)
    }
  }
  switch(id) {
    case 'A1': court(0,4); break
    case 'A2': court(1,4); break
    case 'A3': court(-1,4); break
    case 'A6': court(1,5); break
    case 'A7': court(0,3,11,21); break
    case 'A8': {
      // 3F south-opening U-shape: north, west, east wings surround the 2F glazed dining hall + roof terrace.
      const t=13.5
      add(0,(t-d)/2,w,t,3,h)
      for(const s of towers) add(s*(w-t)/2,t/2,t,d-t,3,h)
      break
    }
    case 'C11': court(0,2,9); break
    case 'C1': case 'C8': court(1,6,16); break
    case 'C2': case 'C9': court(-1,6,16); break
    case 'B1': case 'B2': {
      // Closed 4-sided 5-5-5-3 stepped courtyard: N/S/E 5F (20m), West wing steps down to 3F (12m).
      const t=12, span=d-2*t
      add(0,(t-d)/2,w,t,5,h)
      add(0,(d-t)/2,w,t,5,h)
      add((w-t)/2,0,t,span,5,h)
      add(-(w-t)/2,0,t,span,3,12)
      break
    }
    case 'B5': {
      // Closed 4-sided 5-5-5-2 stepped courtyard: N/S/E 5F (20m), West wing 2F colonnade lobby (8.5m).
      const t=12, wt=10, span=d-2*t
      add(0,(t-d)/2,w,t,5,h)
      add(0,(d-t)/2,w,t,5,h)
      add((w-t)/2,0,t,span,5,h)
      add(-(w-wt)/2,0,wt,span,2,8.5)
      break
    }
    case 'B6':
      // Straight 6F east-west residential slab (no L-wing).
      add(0,0,w,d,6,h)
      break
    case 'B3':
      // 5F west-opening U-shape + enlarged 25x21x7m north-half courtyard lecture hall (leaves z=0..+25.5 open).
      court(-1,5,12)
      add(4.5,-15,25,21,2,7)
      break
    case 'P3_DORM_NORTH':
      // Twin slender 12F east-west slabs (37x17m) + 2F connecting entrance podium.
      for(const s of towers) add(s*23.5,0,37,17,12,h)
      add(0,0,10,15,2,7.5)
      break
    default: add(0,0,w,d,h>=38?12:/^C[36]$/.test(id)?6:Math.round(h/4))
  }
  return parts
}
