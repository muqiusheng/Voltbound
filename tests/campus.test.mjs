import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Player } from '../src/player.ts'
const data = readFileSync('public/data/campus_layout.json')
const layout = JSON.parse(data)
test('32 archived entries and safe start, 1.35 m/s north', () => {
  assert.deepEqual(data, readFileSync('references/round1/derived/campus_layout_v1.json'))
  assert.equal(layout.buildings.length, 32)
  const p = new Player()
  p.step({forward:1}, 10)
  assert.ok(Math.abs(p.z - 202.5) < 1e-6)
  assert.equal(p.x, -97.2)
  assert.equal(p.y, 0)
})
test('walk and run the surveyed route through the covered arcade onto A2 steps', () => {
  for (const run of [false, true]) for (const startZ of [216,221.4]) {
    const p = new Player()
    p.z = startZ
    for (const {coords} of layout.primary_candidate_route.waypoints.slice(1)) {
      const dx = coords.threejs_x-p.x, dz = coords.threejs_z-p.z
      p.yaw = Math.atan2(dx,-dz)
      p.step({forward:1,run},Math.hypot(dx,dz)/(run?3.2:1.35))
      assert.ok(Math.hypot(p.x-coords.threejs_x,p.z-coords.threejs_z)<0.01)
    }
    console.log({startZ,run,meters:p.distance.toFixed(3),seconds:p.elapsed.toFixed(3),height:p.y})
    assert.ok(p.distance>=210 && p.distance<=225)
    assert.ok(Math.abs(p.elapsed-(run?67:160))<5)
    assert.equal(p.y,0.42)
  }
})
test('slide along A2 without crossing it, jump and land, stop at campus fence', () => {
  const p = new Player()
  p.teleport(-25,0,120)
  p.step({forward:1,right:-1,run:true,jump:true},.3)
  assert.ok(p.y>0)
  p.step({forward:1,right:-1,run:true},6)
  assert.ok(p.x>=-28.1 && p.x<-28 && p.z<107 && p.y===0)
  p.teleport(-430,0,0)
  p.step({right:-1,run:true},30)
  assert.ok(p.x>=-480 && p.x<-440)
})
test('river, mirror pools and bridge railings stop the player; all four decks cross', () => {
  const p = new Player()
  p.teleport(34,0,50)
  p.step({right:1,run:true},30)
  assert.ok(p.x<75)
  p.teleport(115,0,20)
  p.step({forward:1,run:true},8)
  assert.ok(p.z>12)
  for (const [z,west,east] of [[-178.2,104,156],[-48.6,68,126],[108,68,109],[176.9,15,90]]) {
    p.teleport(west,0,z)
    p.step({right:1,run:true},(east-west)/3.2)
    assert.ok(Math.abs(p.x-east)<.01 && p.y<.15, String(z))
  }
  p.teleport(85,0,108)
  assert.ok(p.y>1)
  p.step({forward:1,run:true},5)
  assert.ok(p.z>103)
})
