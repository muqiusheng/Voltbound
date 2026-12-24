import layout from '../public/data/campus_layout.json' with { type: 'json' }
export const buildings = layout.buildings.map(b => ({
  id:b.id, name:b.name, x:b.center.threejs_x, z:b.center.threejs_z,
  w:b.footprint_m.width_ew, d:b.footprint_m.depth_ns, h:b.height_m_est
}))
export type Building = typeof buildings[number]
export const route = layout.primary_candidate_route.waypoints.map(p => ({
  id:p.point_id, x:p.coords.threejs_x,z:p.coords.threejs_z
}))
export const cameras = layout.fixed_cameras.map(c=>c.cam_id==='CAM_P04'
  ? {...c,pos:{...c.pos,threejs_x:-24,threejs_z:182}} : c)
export const water = layout.water_and_roads
export const roads = water.key_roads
export const halfRiver = water.donglian_river_width_m_est/2
const line = water.donglian_river_centerline
// Keep the narrow passages past A8, A3 and C4 and the existing bridge landings.
// The south reach follows C10's taper down to the shared piers.
const bends: [number,number][] = [
  [380,-2400],[213,-460],
  [line[0].threejs_x,line[0].threejs_z],[130,-178.2],[149,-143],[149,-91],
  [101,-48.6],[line[2].threejs_x,0],[87,108],[85,126],[68,176.9],
  [72,193],[70,260],[51,284],[52,325],[25,352],
  [-48,405],[-220,2400]
]
// Round each corner locally so the long off-campus reaches cannot pull the
// in-campus channel away from bridge landings. Rendering and collision share it.
export const river: [number,number][] = [bends[0]]
for(let i=1;i<bends.length-1;i++) {
  const [x,z]=bends[i]
  const [a,b]=bends[i-1], [c,d]=bends[i+1]
  const r=Math.min(10,(z-b)*.4,(d-z)*.4)
  for(let j=0;j<=8;j++) {
    const t=j/8
    river.push([x+r*((a-x)/(z-b)*(1-t)**2+(c-x)/(d-z)*t*t),z+r*(2*t-1)])
  }
}
river.push(bends[bends.length-1])
export function riverX(z:number) {
  for(let i=1;i<river.length;i++) {
    const [a,b]=river[i-1], [x,y]=river[i]
    if(z>=b && z<=y) return a+(x-a)*(z-b)/(y-b)
  }
  return Infinity
}
// Freed A0 east plaza (x=41.5..54) and dry east waterfront terrace (x=122..162) for CAM_A0_EAST.
export const bay = {west:54,east:122,halfDepth:13}
export const pools = [[bay.west,riverX(0)],[riverX(0),bay.east]].map(([a,b])=>
  ({x:(a+b)/2,z:0,w:b-a,d:2*bay.halfDepth}))
export const overpass = {id:'BR_OVERPASS',x:71,z:260,west:44,east:98,width:7,arch:false}
export const upperWalk = {z:overpass.z+2.5,y:4.65,width:4.2,west:38,east:97,arm:35.8,ramp:3}
export const bridgePiers = [38,54,67,80,91,97].map(x=>({x,z:upperWalk.z}))
bridgePiers.push({x:upperWalk.arm,z:251.5},{x:upperWalk.east,z:257})
export const bridgeStairs = [
  {x:upperWalk.west,z:upperWalk.z+upperWalk.width/2,dir:1},
  {x:upperWalk.east,z:256,dir:-1}
]
export const flight = {run:4.5,landing:1.8,width:3.8,steps:14}
export const bridges = water.bridges.map(b=>{
  const x=b.center.threejs_x,z=b.center.threejs_z
  const arch=b.id==='BR_ARCH'
  if(b.id==='BR_N') return {id:b.id,x,z,west:111,east:153,width:13,arch:false}
  if(b.id==='BR_MID_N') return {id:b.id,x,z,west:81,east:125,width:15,arch:false}
  if(b.id==='BR_S') return {id:b.id,x,z,west:50,east:88,width:12,arch:false}
  // The west landing of the footbridge clears A3's east wall at x=66.2.
  return {id:b.id,x,z,west:67,east:106,width:6,arch}
}).concat(overpass)
export type Bridge = typeof bridges[number]
export function deckHeight(b:Bridge,x:number) {
  if(b.id===overpass.id) return .45*Math.max(0,1-Math.max(0,b.west-x,x-b.east)/upperWalk.ramp)
  // Flat 3-span beam bridge rising smoothly from street grade (0.03m) to 0.55m over sunken river (-0.85m).
  if(b.id==='BR_S') return .03+Math.min(1,Math.max(0,x-b.west)/6,Math.max(0,b.east-x)/6)*.52
  const u=Math.min(1,Math.max(0,(x-b.west)/(b.east-b.west)))
  if(b.arch) return .08+8*u*(1-u)
  return .03+Math.sin(Math.PI*u)*.24
}
export const supports = [-26,-1].flatMap(x=>[122,134].map(z=>({x,z})))
export const towers = [-1,1]
export const fence = {west:-460,east:458,x:460,z:340.5}
export type Span = readonly [start:number,end:number]
export const perimeterOpenings:Record<'south'|'north'|'east'|'west',readonly Span[]> = {
  south:[[-199.5,-187.5],[19,54],[306.5,321.5]],
  north:[[-200,-187],[164,200],[274,286],[308,320]],
  east:[[-35,18]],
  west:[]
}
export function fenceSegments(min:number,max:number,gaps:readonly Span[]):[number,number][] {
  const sorted=[...gaps].sort((a,b)=>a[0]-b[0])
  const out:[number,number][]=[]
  let cur=min
  for(const [a,b] of sorted) {
    if(a>cur) out.push([cur,Math.min(a,max)])
    cur=Math.max(cur,b)
  }
  if(cur<max) out.push([cur,max])
  return out
}
export const gymAnnex = {x:-207.5,z:276,w:13,d:30,h:4.6}
export const sports = [
  {id:'D3',x:-248.4,z:144.5,w:92,d:181},
  {id:'BASKETBALL',x:-250,z:-14,w:84,d:80},
  {id:'TENNIS',x:-245,z:-222,w:52,d:50}
]
// Fence runs share their endpoints with collision. East and south gates stay open.
export const courtFences = sports.flatMap(({id,x,z,w,d})=>{
  const l=x-w/2,r=x+w/2,n=z-d/2,s=z+d/2,gap=id==='D3'?4:2
  return [[l,n,r,n],[l,n,l,s],[r,n,r,z-gap],[r,z+gap,r,s],
    [l,s,x-gap,s],[x+gap,s,r,s]].map(([x1,z1,x2,z2])=>({id,x1,z1,x2,z2}))
})
