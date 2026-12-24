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
export const bay = {west:40,east:136,halfDepth:13}
export const pools = [[bay.west,riverX(0)],[riverX(0),bay.east]].map(([a,b])=>
  ({x:(a+b)/2,z:0,w:b-a,d:2*bay.halfDepth}))
export const overpass = {id:'BR_OVERPASS',x:73.5,z:260,west:42,east:105,width:7,arch:false}
export const upperWalk = {z:overpass.z+2.5,y:4.65,width:4.2,west:38,east:104,arm:35.8,ramp:3}
export const bridgePiers = [38,54,67,80,93,104].map(x=>({x,z:upperWalk.z}))
bridgePiers.push({x:upperWalk.arm,z:251.5},{x:upperWalk.east,z:257})
export const bridgeStairs = [
  {x:upperWalk.west,z:upperWalk.z+upperWalk.width/2,dir:1},
  {x:upperWalk.east,z:256,dir:-1}
]
export const flight = {run:4.5,landing:1.8,width:3.8,steps:14}
export const bridges = water.bridges.map(b=>{
  const x=b.center.threejs_x,z=b.center.threejs_z
  const arch=b.id==='BR_ARCH'
  const span=b.id==='BR_S'?70:b.id==='BR_MID_N'?60:52
  // The west landing of the footbridge must clear A3's east wall at x=66.2.
  return {id:b.id,x,z,west:arch?67:x-span/2,east:arch?106:x+span/2,
    width:arch?6:b.id==='BR_MID_N'?20:13,arch}
}).concat(overpass)
export type Bridge = typeof bridges[number]
export function deckHeight(b:Bridge,x:number) {
  if(b.id===overpass.id) return .45*Math.max(0,1-Math.max(0,b.west-x,x-b.east)/upperWalk.ramp)
  // Leave headroom above the water for the three spans, with level road ends.
  if(b.id==='BR_S') return .09+Math.min(1,(x-b.west)/10,(b.east-x)/10)*1.15
  const u=(x-b.west)/(b.east-b.west)
  return .09+(b.arch?8*u*(1-u):0)
}
export const supports = [-26,-1].flatMap(x=>[122,134].map(z=>({x,z})))
export const towers = [-1,1]
export const fence = {x:468,z:348}
export const gymAnnex = {x:-223,z:287,w:12,d:34,h:4.6}
export const sports = [
  {id:'D3',x:-248.4,z:144.5,w:92,d:181},
  {id:'BASKETBALL',x:-246,z:12,w:80,d:40},
  {id:'TENNIS',x:-233,z:-212,w:70,d:40}
]
// Fence runs share their endpoints with collision. East and south gates stay open.
export const courtFences = sports.flatMap(({id,x,z,w,d})=>{
  const l=x-w/2,r=x+w/2,n=z-d/2,s=z+d/2,gap=id==='D3'?4:2
  return [[l,n,r,n],[l,n,l,s],[r,n,r,z-gap],[r,z+gap,r,s],
    [l,s,x-gap,s],[x+gap,s,r,s]].map(([x1,z1,x2,z2])=>({id,x1,z1,x2,z2}))
})
