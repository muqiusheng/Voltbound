import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { blocked, floorAt, solids } from '../src/colliders.ts'
import { bay, buildings, bridges, sports } from '../src/layout.ts'
import { Player } from '../src/player.ts'
import { Rush } from '../src/rush.ts'
import { Fly } from '../src/fly.ts'
import { texture } from '../src/textures.ts'

test('procedural material maps fall back to untextured surfaces without a DOM', () => {
  for(const key of ['brickWall','stoneGrid','plazaStone','brickPaver','grass','asphalt','urbanGround','waterNormal'])
    assert.equal(texture(key),null)
})

test('flight follows the pitched view, strafes horizontally and climbs in world space', () => {
  const fly = new Fly()
  fly.teleport(0,50,0,Math.PI/2,Math.PI/4)
  fly.step({forward:1},1)
  assert.ok(fly.x>11 && Math.abs(fly.y-50-fly.x)<1e-6 && Math.abs(fly.z)<1e-6)
  fly.teleport(0,50,0,Math.PI/2,-Math.PI/4)
  fly.step({right:1},1)
  assert.ok(fly.z>16 && fly.y===50)
  fly.step({up:1},1)
  assert.ok(fly.y>66)
  fly.step({up:-1},2)
  assert.ok(fly.y<35)
})

test('flight speed clamps, boost is temporary and damping is independent of frame rate', () => {
  const fly = new Fly()
  assert.equal(fly.speed,18)
  fly.setSpeed(-1)
  assert.equal(fly.speed,5)
  fly.setSpeed(500)
  assert.equal(fly.speed,90)
  fly.teleport(0,100,0)
  fly.step({forward:1,boost:true},1)
  assert.ok(fly.z < -194 && fly.z > -195)
  assert.equal(fly.speed,90)
  const end = fly.z
  fly.teleport(0,100,0)
  for(let i=0;i<60;i++) fly.step({forward:1,boost:true},1/60)
  assert.ok(Math.abs(fly.z-end)<1e-6)
  fly.step({},1)
  assert.ok(fly.z < -215 && fly.z > -216)
})

test('flight stays in bounds and cannot tunnel through a thin fence with noclip off', () => {
  const fly = new Fly()
  assert.equal(fly.noclip,true)
  fly.teleport(701,451,-605)
  assert.deepEqual([fly.x,fly.y,fly.z],[700,450,-600])
  fly.step({up:-1},30)
  assert.equal(fly.y,.6)
  // Test against updated BASKETBALL north fence at z = -54
  fly.teleport(-250,1.5,-46)
  fly.setSpeed(90)
  fly.setNoclip(false)
  fly.step({forward:1,boost:true},.25)
  assert.ok(fly.z > -54 && fly.z < -53)
  fly.setNoclip(true)
  fly.step({forward:1},.25)
  assert.ok(fly.z < -54)
  fly.teleport(0,2,0)
  fly.setNoclip(false)
  assert.equal(blocked(fly.x,fly.z,fly.y,.5,.9),false)
})

test('rush waits for movement, then counts idle time against 85 seconds', () => {
  const rush = new Rush()
  rush.start()
  rush.advance(10, false, false)
  assert.equal(rush.started, false)
  assert.equal(rush.remainingSec, 85)
  rush.advance(2, true, false)
  rush.advance(83, false, false)
  assert.equal(rush.finished, true)
  assert.equal(rush.won, false)
  assert.equal(rush.remainingSec, 0)
  assert.equal(rush.bestSec, null)
})
test('rush settles once, carries the fastest success across retries and stops on timeout', () => {
  const rush = new Rush()
  rush.start({autoStart:true,withGuide:true})
  rush.advance(4, false, false)
  rush.advance(63, true, true)
  rush.advance(25, false, false)
  assert.equal(rush.won, true)
  assert.equal(rush.elapsedSec, 67)
  assert.equal(rush.bestSec, 67)
  assert.equal(rush.usedGuide, true)
  rush.start({limitSec:1})
  assert.equal(rush.usedGuide, false)
  rush.advance(2, true, true)
  assert.equal(rush.elapsedSec, 1)
  assert.equal(rush.won, false)
  assert.equal(rush.bestSec, 67)
  rush.start()
  rush.advance(70, true, true)
  assert.equal(rush.won, true)
  assert.equal(rush.bestSec, 67)
})

const data = readFileSync('public/data/campus_layout.json')
const layout = JSON.parse(data)

test('34 current entries and safe start, 1.35 m/s north', () => {
  assert.equal(buildings.length,34)
  assert.equal(new Set(buildings.map(b=>b.id)).size,34)
  for(const id of ['AIR_DOME','G2']) assert.ok(buildings.some(b=>b.id===id))
  assert.deepEqual(JSON.parse(readFileSync('public/data/colliders.json')),JSON.parse(JSON.stringify(solids)))
  const p = new Player()
  p.step({forward:1}, 10)
  assert.ok(Math.abs(p.z - 202.5) < 1e-6)
  assert.equal(p.x, -97.2)
  assert.equal(p.y, 0)
})

test('Phase 3 structural calibrations: dry A0 bay, aligned gates, sports layout, closed B1/B2/B5, slender Dorm 10, straightened canal & A2-A3 bridges', () => {
  assert.ok(bay.west >= 58 && bay.east <= 180)
  const g3 = buildings.find(b => b.id === 'G3')
  const g2 = buildings.find(b => b.id === 'G2')
  const dome = buildings.find(b => b.id === 'AIR_DOME')
  const b6 = buildings.find(b => b.id === 'B6')
  const dorm10 = buildings.find(b => b.id === 'P3_DORM_NORTH')
  const a3 = buildings.find(b => b.id === 'A3')
  assert.equal(g3.x, -193.5)
  assert.equal(g3.z, 340.5)
  assert.equal(g2.x, 314)
  assert.equal(g2.z, 340.5)
  // G3 guardhouse is on the EAST (+X) side of G3!
  assert.ok(blocked(g3.x + 9.5, g3.z - 2.2, 0))
  // AIR_DOME sits north of BASKETBALL without overlap
  const basket = sports[1]
  assert.equal(dome.z, -110)
  assert.ok(dome.z + dome.d / 2 < basket.z - basket.d / 2)
  assert.ok(blocked(-10, 242, 1), 'C10 southwest annex')
  assert.equal(blocked(-21, 242, 0), false, 'passage between C2 and C10')
  for (const x of [-10, 0, 6, 18])
    assert.equal(blocked(x, 254.5, 0), false, 'C10 south sidewalk at x=' + x)
  assert.equal(blocked(40, 225, 10), false, 'open sky above C10 river terrace')
  assert.ok(blocked(40, 225, 4), 'dining floors below C10 terrace')

  // B1/B2/B5 are closed 4-sided courtyards (blocked on all 4 wings including west wing)
  for (const id of ['B1', 'B2', 'B5']) {
    const b = buildings.find(x => x.id === id)
    assert.ok(blocked(b.x - b.w / 2 + 4, b.z, 0), id + ' west wing must close courtyard')
    assert.equal(blocked(b.x, b.z, 0), false, id + ' inner courtyard center stays open')
  }
  // B6 is a slender E-W slab; Dorm 10 lies completely east of central north axis (-13.5)
  assert.equal(b6.d, 18)
  assert.ok(dorm10.x - dorm10.w / 2 > 0)
  // BR_S centered on straightened riverX(176.9)=83.8; dry road west of 68 is y=0
  const brs = bridges.find(b => b.id === 'BR_S')
  assert.equal(brs.west, 68)
  assert.equal(brs.east, 99.6)
  assert.equal(floorAt(48, 176.9), 0)
  assert.ok(floorAt(83.8, 176.9) > 0.4 && floorAt(83.8, 176.9) <= 0.6)
  // BR_ARCH west abutment sits >=25m clear of A3 east wall (matching real riverside park spacing)
  const arch = bridges.find(b => b.id === 'BR_ARCH')
  assert.ok(arch.west - (a3.x + a3.w / 2) >= 25, 'BR_ARCH must sit >=25m east of A3 east wall')
  // A2-A3 central courtyard sky at z=105 is OPEN (no floating mid-court skybridge); north (z=76.7) & south inner (z=118.5) bridges exist overhead
  assert.equal(blocked(-13.5, 105, 6), false, 'A2-A3 central courtyard at z=105 must be open sky')
  assert.equal(blocked(-13.5, 76.7, 0), false, 'A2-A3 north skybridge clears ground')
  assert.ok(blocked(-13.5, 76.7, 4.8), 'A2-A3 north 2F open-air bridge present overhead')
  assert.equal(blocked(-13.5, 118.5, 0), false, 'A2-A3 south inner skybridge clears ground')
  assert.ok(blocked(-13.5, 118.5, 6.2), 'A2-A3 south inner 2F enclosed bridge present overhead')
})

test('walk and run the surveyed route through the covered arcade to the level A2 entrance', () => {
  for (const run of [false, true]) for (const startZ of [216,221.4]) {
    const p = new Player()
    p.z = startZ
    for (const {coords} of layout.primary_candidate_route.waypoints.slice(1)) {
      const dx = coords.threejs_x-p.x, dz = coords.threejs_z-p.z
      p.yaw = Math.atan2(dx,-dz)
      p.step({forward:1,run},Math.hypot(dx,dz)/(run?3.2:1.35))
      assert.ok(Math.hypot(p.x-coords.threejs_x,p.z-coords.threejs_z)<0.01)
    }
    assert.ok(p.distance>=210 && p.distance<=225)
    assert.ok(Math.abs(p.elapsed-(run?67:160))<5)
    assert.equal(p.y,0)
    assert.equal(p.arrived,true)
  }
})

test('open courts admit a player from the correct side and stop at the opposite wing', () => {
  for(const [id,side] of Object.entries({A2:1,A3:-1,A6:1,C1:1,C2:-1,C8:1,C9:-1,B3:-1})) {
    const {x,z,w,d}=buildings.find(b=>b.id===id)
    for(let i=0;i<=w/2+2;i+=.25) {
      assert.equal(blocked(x+side*i,z,0),false,id+' at '+i)
      assert.equal(floorAt(x+side*i,z),0,id)
    }
    assert.ok(blocked(x-side*(w/2-4),z,0),id)
    for(const s of [-1,1]) assert.ok(blocked(x,z+s*(d/2-4),0),id)
  }
  for(let z=70;z<=140;z+=.25) assert.equal(blocked(-13.5,z,0),false)
})

test('slide along A2 south wing, round its corner, jump and land, stop at campus fence', () => {
  const p = new Player()
  p.teleport(-25,0,120)
  p.step({forward:1,right:-1,run:true,jump:true},.3)
  assert.ok(p.y>0)
  p.step({forward:1,right:-1,run:true},3)
  assert.ok(p.x>=-28.1 && p.x<-28 && p.z>111 && p.y===0)
  p.step({forward:1,right:-1,run:true},3)
  assert.ok(p.x<-30 && p.z<107 && p.y===0)
  p.teleport(-430,0,0)
  p.step({right:-1,run:true},30)
  assert.ok(p.x>=-480 && p.x<-440)
})

test('river, bays and railings stop the player; the four original decks cross', () => {
  const p = new Player()
  p.teleport(34,0,50)
  p.step({right:1,run:true},35)
  assert.ok(p.x<115)
  p.teleport(115,0,20)
  p.step({forward:1,run:true},8)
  assert.ok(p.z>12)
  for (const [z,west,east] of [[-178.2,165,212],[-48.6,128,174],[90,92,127],[176.9,62,104]]) {
    p.teleport(west,0,z)
    p.step({right:1,run:true},(east-west)/3.2)
    assert.ok(Math.abs(p.x-east)<.01 && p.y<.15, String(z))
  }
  p.teleport(109.5,0,90)
  assert.ok(p.y>1.5)
  p.step({forward:1,run:true},5)
  assert.ok(p.z>86)
})

test('BR_OVERPASS lets the player cross on the lower deck and keeps them inside the rails', () => {
  const p = new Player()
  p.teleport(34,0,260)
  p.step({right:1,run:true},26/3.2)
  assert.ok(Math.abs(p.x-60)<.01 && p.grounded)
  assert.equal(p.y,.45)
  p.step({right:1,run:true},32/3.2)
  assert.ok(Math.abs(p.x-92)<.01 && p.grounded && p.y===0)
  assert.equal(floorAt(60,248),0)
  assert.ok(blocked(60,248,0))
  assert.ok(blocked(54,262.5,.45))
  assert.equal(blocked(54,260,.45),false)
  for(const sign of [-1,1]) {
    p.teleport(60,0,260)
    p.step({forward:sign,run:true},2)
    assert.ok(Math.abs(p.z-260)>3 && Math.abs(p.z-260)<3.5)
  }
})
