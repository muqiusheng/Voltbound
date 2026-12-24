import { type Building, towers } from './layout.ts'

// Local coordinates in metres. Each solid wing is shared by rendering and collision.
export function wings({id,w,d,h}:Building) {
  const parts:{x:number,z:number,w:number,d:number,h:number,floors:number}[]=[]
  const add=(x:number,z:number,width:number,depth:number,floors:number,height=h)=>
    parts.push({x,z,w:width,d:depth,h:height,floors})
  const court=(side:number,floors:number,t=12,south=t)=>{
    const span=d-t-south
    add(0,(t-d)/2,w,t,id==='B2'?4:floors,id==='B2'?16:h)
    add(0,(d-south)/2,w,south,floors)
    for(const s of towers) if(s!==side) {
      const low=id==='C1'||id==='B2'
      add(s*(w-t)/2,(t-south)/2,t,span,low?3:floors,low?(id==='C1'?10:12):h)
    }
  }
  switch(id) {
    case 'A1': court(0,4); break
    case 'A2': court(1,4); break
    case 'A3': court(-1,4); break
    case 'A6': court(1,5); break
    case 'A7': court(0,3,11,21); break
    case 'C11': court(0,2,9); break
    case 'C1': case 'C8': court(1,6,16); break
    case 'C2': case 'C9': court(-1,6,16); break
    case 'B1': case 'B2': case 'B5': court(-1,5); break
    case 'B3':
      court(-1,5)
      add(6,-10,13,13,2,8.4)
      break
    case 'B6': case 'A8': {
      const n=id==='A8'?3:6
      add(0,8-d/2,w,16,n)
      add(8-w/2,8,16,d-16,n)
      break
    }
    case 'P3_DORM_NORTH':
      for(const s of towers) add(s*24,0,37,d,12)
      break
    default: add(0,0,w,d,h>=38?12:/^C[36]$/.test(id)?6:Math.round(h/4))
  }
  return parts
}

// Two rows of columns run east, then return towards the gate porticoes.
export function collegeLink({id,x,z,w,d}:Building) {
  const s=id==='B1'?-1:1
  const a=w/2,b=405-x,c=d/2-3,e=-8.1+19*s-z
  const columns:{x:number,z:number}[]=[]
  for(const t of towers) {
    for(let i=0;i<6;i++) columns.push({x:a+2+i*3.7,z:-s*c+t*1.65})
    for(let i=0;i<=6;i++) columns.push({x:b+t*1.65,z:-s*c+(e+s*c)*i/6})
  }
  return {columns,beams:[
    {x:(a+b)/2,z:-s*c,w:b-a,d:5},
    {x:b,z:(e-s*c)/2,w:5,d:Math.abs(e+s*c)+5},
    {x:b+3,z:e,w:6,d:5}
  ]}
}
