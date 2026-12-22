import layout from '../references/round1/derived/campus_layout_v1.json' with { type: 'json' }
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
// R1's coarse polyline cuts through A8, A3, C10 and C4. Retain the surveyed
// endpoints and A0 section, skirt those footprints on the map's east bank.
const bends: [number,number][] = [
  [380,-2400],[213,-460],
  [line[0].threejs_x,line[0].threejs_z],[130,-178.2],[150,-143],[150,-89],
  [97.2,-48.6],[line[2].threejs_x,0],[86,72],[86,123],[65,176.9],
  [70,193],[70,250],[47,277],[47,301],[line[4].threejs_x,line[4].threejs_z],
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
export const pools = [51.5,110.5].map(x=>({x,z:0,w:22,d:water.central_mirror_pool.depth_ns_m}))
export const bridges = water.bridges.map(b=>{
  const x=b.center.threejs_x,z=b.center.threejs_z
  const arch=b.id==='BR_ARCH'
  const span=b.id==='BR_S'?70:b.id==='BR_MID_N'?60:52
  // The west landing of the footbridge must clear A3's east wall at x=66.2.
  return {id:b.id,x,z,west:arch?67:x-span/2,east:arch?106:x+span/2,
    width:arch?6:b.id==='BR_MID_N'?20:13,arch}
})
export type Bridge = typeof bridges[number]
export function deckHeight(b:Bridge,x:number) {
  const u=(x-b.west)/(b.east-b.west)
  return .09+(b.arch?8*u*(1-u):0)
}
export const supports = [-26,-1].flatMap(x=>[122,134].map(z=>({x,z})))
export const towers = [-1,1]
export const steps = [0,1,2].map(i=>({x:-25.9-i,h:[.14,.28,.42][i],w:1}))
export const fence = {x:468,z:348}
