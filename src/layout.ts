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
// Straight surveyed diagonal canal x(z) = 136 - 0.295 * z (verified on ref2 & amap_3 within <1.2m).
export function riverX(z:number) {
  return 136 - .295 * z
}
export const river: [number,number][] = [
  -2400,-1200,-400,-352,-340.5,-178.2,-140,-90,-48.6,-13,0,13,58,90,140,176.9,220,260,300,340.5,352,400,1200,2400
].map(z => [riverX(z), z])

// Central mirror pool bay: frees 20.5m A0 east granite plaza (x=41.5..62) and aligns east bank (x=176)
// flush with BR_MID_N east granite promenade & East Ceremonial Plaza!
export const bay = {west:62,east:176,halfDepth:13}
export const pools = [[bay.west,riverX(0)],[riverX(0),bay.east]].map(([a,b])=>
  ({x:(a+b)/2,z:0,w:b-a,d:2*bay.halfDepth}))
export const overpass = {id:'BR_OVERPASS',x:61,z:260,west:38,east:84,width:7,arch:false}
export const upperWalk = {z:overpass.z+2.5,y:4.65,width:4.2,west:38,east:85,arm:35.8,ramp:3}
export const bridgePiers = [38,46,54,65,76,85].map(x=>({x,z:upperWalk.z}))
bridgePiers.push({x:upperWalk.arm,z:251.5},{x:upperWalk.east,z:255.4})
export const bridgeStairs = [
  {x:upperWalk.west,z:upperWalk.z+upperWalk.width/2,dir:1},
  {x:upperWalk.east,z:256,dir:-1}
]
export const flight = {run:4.5,landing:1.8,width:3.8,steps:14}
export const bridges = water.bridges.map(b=>{
  const x=b.center.threejs_x,z=b.center.threejs_z
  const arch=b.id==='BR_ARCH'
  if(b.id==='BR_N') return {id:b.id,x,z,west:171,east:206,width:13,arch:false}
  if(b.id==='BR_MID_N') return {id:b.id,x,z,west:133,east:168,width:13.5,arch:false}
  if(b.id==='BR_S') return {id:b.id,x,z,west:68,east:99.6,width:12,arch:false}
  // Slender 29m x 4.6m single-arch pedestrian bridge centered on riverX(90)=109.5 (28.8m clear of A3 east wall!).
  return {id:b.id,x,z,west:95,east:124,width:4.6,arch}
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
// Double row of warm sand-grey columns under the wide 72m south covered arcade (leaving 19.8m central portal clear).
export const supports = [-48,-36,-24,-3,9,21].flatMap(x=>[123.6,131.4].map(z=>({x,z})))
export const courtyardPiers = [
  ...[-29.2, 2.2].flatMap(x=>[88.5, 93.2, 101.2, 105.5].map(z=>({x,z})))
]
export const towers = [-1,1]
export const fence = {west:-460,east:458,x:460,z:340.5}
export type Span = readonly [start:number,end:number]
export const perimeterOpenings:Record<'south'|'north'|'east'|'west',readonly Span[]> = {
  south:[[-199.5,-187.5],[19,54],[306.5,321.5]],
  north:[[-200,-187],[218,255],[274,286],[308,320]],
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
