import * as T from 'three'
import { Batch, stone, white } from './geometry.ts'
import { metres, texture } from './textures.ts'
import { wings } from './footprints.ts'
import {
  bay, buildings, bridges, courtFences, fence, fenceSegments, gymAnnex, perimeterOpenings,
  sports, deckHeight, halfRiver, pools, river, riverX, roads, route, upperWalk,
  bridgePiers, bridgeStairs, flight, type Bridge
} from './layout.ts'

const asphalt = '#5B6068', plazaColor = '#B4AFA6', brickColor = '#939590'
const curbColor = '#B8B4AC', iron = '#27393e', blue = '#529CD6'
const steel = '#b7bec0', red = '#B33A32', concrete = '#9A9D9E', gold = '#FFD67A'
const sides = [-1, 1] as const
const tau = Math.PI * 2

type Rect = readonly [left:number, right:number, north:number, south:number]
type RoadKind = 'municipal' | 'main' | 'gate' | 'branch'

function finishBatch(batch:Batch, name:string, material:T.Material, shape?:T.BufferGeometry) {
  const group = batch.finish(name, false)
  for (const mesh of group.children) if (mesh instanceof T.InstancedMesh) {
    mesh.material = material
    if (shape) mesh.geometry = shape
  }
  return group
}

function groundMat(opts:T.MeshStandardMaterialParameters, offset = 1) {
  const mat = new T.MeshStandardMaterial(opts)
  if (offset !== 0) {
    mat.polygonOffset = true
    mat.polygonOffsetFactor = offset
    mat.polygonOffsetUnits = offset
  }
  return mat
}

function groundMesh(vertices:number[], material:T.Material, tileSize = 1) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  if (material instanceof T.MeshStandardMaterial) {
    const uv:number[] = []
    for (let i = 0; i < vertices.length; i += 3) uv.push(vertices[i] / tileSize, vertices[i + 2] / tileSize)
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  }
  geo.computeVertexNormals()
  const mesh = new T.Mesh(geo, material)
  mesh.receiveShadow = true
  return mesh
}

function groundRect(vertices:number[], x:number, y:number, z:number, w:number, d:number) {
  const l = x - w / 2, r = x + w / 2, a = z - d / 2, b = z + d / 2
  vertices.push(l, y, a, l, y, b, r, y, a, r, y, a, l, y, b, r, y, b)
}

function bounds(x:number, z:number, w:number, d:number, margin = 0):Rect {
  return [x - w / 2 - margin, x + w / 2 + margin, z - d / 2 - margin, z + d / 2 + margin]
}

function contains([l, r, n, s]:Rect, x:number, z:number, margin = 0) {
  return x > l - margin && x < r + margin && z > n - margin && z < s + margin
}

function subtract(rects:Rect[], [l, r, n, s]:Rect):Rect[] {
  return rects.flatMap((rect):Rect[] => {
    const [a, b, c, d] = rect
    const left = Math.max(a, l), right = Math.min(b, r), north = Math.max(c, n), south = Math.min(d, s)
    if (left >= right || north >= south) return [rect]
    const pieces:Rect[] = [[a, b, c, north], [a, b, south, d], [a, left, north, south], [right, b, north, south]]
    return pieces.filter(([x, u, z, v]) => u - x > 1e-6 && v - z > 1e-6)
  })
}

function pavingMesh(rects:Rect[], y:number, material:T.Material, tileSize:number, cut:Rect[] = []) {
  const vertices:number[] = [], drawn:Rect[] = []
  for (const rect of rects) {
    const pieces = [...cut, ...drawn].reduce(subtract, [rect])
    for (const [l, r, n, s] of pieces) groundRect(vertices, (l + r) / 2, y, (n + s) / 2, r - l, s - n)
    drawn.push(rect)
  }
  return groundMesh(vertices, material, tileSize)
}

function seededRandom(seed:number) {
  return () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296)
}

function reach(from:number, to:number):[number, number][] {
  if (to <= from) return []
  return [[riverX(from), from], ...river.filter(([, z]) => z > from && z < to), [riverX(to), to]]
}

function campusBankSpans(minZ:number, maxZ:number, skipBay = true, skipBridges = true):[number, number][] {
  const gaps:[number, number][] = []
  if (skipBay) gaps.push([-bay.halfDepth - 1, bay.halfDepth + 1])
  if (skipBridges) for (const b of bridges) gaps.push([b.z - b.width / 2 - 1.2, b.z + b.width / 2 + 1.2])
  return fenceSegments(minZ, maxZ, gaps)
}

// Deterministic hash-based corner tint so clipped river/bay edges stay seamless.
function lawnTint(x:number, z:number) {
  const ix = Math.round(x / 24), iz = Math.round(z / 24)
  const h = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453
  return .84 + .24 * (h - Math.floor(h))
}

function pushColoredQuad(
  verts:number[], cols:number[],
  x0:number, y0:number, z0:number,
  x1:number, y1:number, z1:number,
  x2:number, y2:number, z2:number,
  x3:number, y3:number, z3:number,
  rgb?:readonly [number, number, number]
) {
  // Two triangles: (0,1,3) and (3,1,2) in CCW winding looking down (+Y normal)
  const pts:readonly [number, number, number][] = [[x0, y0, z0], [x1, y1, z1], [x3, y3, z3], [x3, y3, z3], [x1, y1, z1], [x2, y2, z2]]
  for (const [px, py, pz] of pts) {
    verts.push(px, py, pz)
    if (rgb) cols.push(rgb[0], rgb[1], rgb[2])
    else {
      const t = lawnTint(px, pz)
      cols.push(t, t, .35 + .65 * t)
    }
  }
}

function campusLawn() {
  const vertices:number[] = [], colors:number[] = []
  const minX = -488, maxX = 488, minZ = -368, maxZ = 368
  const specials = [minZ, -bay.halfDepth, bay.halfDepth, 184, 252, 270, 340, maxZ]
  const zSet = new Set<number>(specials)
  for (let z = minZ; z <= maxZ; z += 16) zSet.add(z)
  const zs = [...zSet].sort((a, b) => a - b)

  function fillBand(l0:number, r0:number, l1:number, r1:number, z0:number, z1:number) {
    const span = Math.max(r0 - l0, r1 - l1)
    if (span <= .05) return
    const n = Math.max(1, Math.round(span / 24))
    for (let i = 0; i < n; i++) {
      const u0 = i / n, u1 = (i + 1) / n
      const ax0 = l0 + (r0 - l0) * u0, ax1 = l0 + (r0 - l0) * u1
      const bx0 = l1 + (r1 - l1) * u0, bx1 = l1 + (r1 - l1) * u1
      pushColoredQuad(vertices, colors, ax0, 0, z0, bx0, 0, z1, bx1, 0, z1, ax1, 0, z0)
    }
  }

  for (let j = 0; j < zs.length - 1; j++) {
    const z0 = zs[j], z1 = zs[j + 1]
    if (z1 - z0 < 1e-4) continue
    const inBay = z0 >= -bay.halfDepth - 1e-4 && z1 <= bay.halfDepth + 1e-4
    const swSlope = (z0 >= 184 - 1e-4 && z1 <= 252 + 1e-4) || (z0 >= 270 - 1e-4 && z1 <= 340 + 1e-4)
    const w0 = inBay ? bay.west : riverX(z0) - halfRiver - (swSlope ? 4.5 : 0)
    const w1 = inBay ? bay.west : riverX(z1) - halfRiver - (swSlope ? 4.5 : 0)
    const e0 = inBay ? bay.east : riverX(z0) + halfRiver
    const e1 = inBay ? bay.east : riverX(z1) + halfRiver
    fillBand(minX, w0, minX, w1, z0, z1)
    fillBand(e0, maxX, e1, maxX, z0, z1)
    if (swSlope) {
      // Natural sloping turf bank from grade down to sunken water (-0.85m) on SW shore (u_17).
      const rw0 = riverX(z0) - halfRiver, rw1 = riverX(z1) - halfRiver
      pushColoredQuad(vertices, colors, w0, 0, z0, w1, 0, z1, rw1, -.85, z1, rw0, -.85, z0, [.56, .70, .48])
    }
  }

  const lawn = groundMesh(vertices, new T.MeshStandardMaterial({
    color: '#ffffff', map: texture('grass'), vertexColors: true, roughness: .98, metalness: 0, envMapIntensity: .12,
    polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2
  }), metres.grass)
  lawn.geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  lawn.name = 'campusLawn'
  return lawn
}

function urbanSurround() {
  // Flat at y=-0.02 (no 62cm cliff!), cut around the campus+municipal envelope AND outer river channel.
  const v:number[] = [], y = -.02
  groundRect(v, -1444, y, 0, 1912, 736) // west wing [-2400,-488] x [-368,368]
  groundRect(v, 1444, y, 0, 1912, 736)  // east wing [488,2400] x [-368,368]
  for (const [zStart, zEnd] of [[-2400, -368], [368, 2400]] as const) {
    const path = reach(zStart, zEnd)
    for (let i = 1; i < path.length; i++) {
      const [a, z0] = path[i - 1], [b, z1] = path[i]
      const l0 = a - halfRiver, l1 = b - halfRiver, r0 = a + halfRiver, r1 = b + halfRiver
      v.push(-2400, y, z0, -2400, y, z1, l0, y, z0, l0, y, z0, -2400, y, z1, l1, y, z1)
      v.push(r0, y, z0, r1, y, z1, 2400, y, z0, 2400, y, z0, r1, y, z1, 2400, y, z1)
    }
  }
  const mesh = groundMesh(v, new T.MeshStandardMaterial({
    map: texture('urbanGround'), roughness: .98, metalness: 0, envMapIntensity: .1,
    polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2
  }), metres.urbanGround)
  mesh.name = 'urbanGround'
  return mesh
}

function surface(canvas:HTMLCanvasElement, x:number, z:number, w:number, d:number, y = .085) {
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const mat = new T.MeshLambertMaterial({ map, alphaTest: .5, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })
  const field = new T.Mesh(new T.PlaneGeometry(w, d), mat)
  field.rotation.x = -Math.PI / 2
  field.position.set(x, y, z)
  field.receiveShadow = true
  return field
}

function track() {
  const { x, z, w, d } = buildings.find(b => b.id === 'D3')!
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 2048
  const c = canvas.getContext('2d')!
  c.translate(512, 1024)
  c.scale(1024 / w, 2048 / d)
  function oval(r:number) {
    c.beginPath()
    c.arc(0, -42.195, r, Math.PI, tau)
    c.arc(0, 42.195, r, 0, Math.PI)
    c.closePath()
  }
  oval(w / 2)
  c.fillStyle = '#9A4E40'
  c.fill()
  // Grey-green synthetic D-zones inside track curves, then mowed-stripe pitch.
  oval(36.5)
  c.fillStyle = '#9BA39A'
  c.fill()
  c.save()
  oval(36.5)
  c.clip()
  const stripes = 16, pitchH = 104, band = pitchH / stripes
  for (let i = 0; i < stripes; i++) {
    c.fillStyle = i % 2 ? '#5BA335' : '#468829'
    c.fillRect(-35, -pitchH / 2 + i * band, 70, band + .2)
  }
  c.restore()
  c.strokeStyle = white
  c.lineWidth = .12
  for (let i = 0; i <= 7; i++) { oval(36.5 + i * 1.22); c.stroke() }
  c.strokeRect(-32, -50, 64, 100)
  c.strokeRect(-32, 0, 64, .02)
  c.beginPath()
  c.arc(0, 0, 9.15, 0, tau)
  c.stroke()
  for (const s of sides) {
    c.strokeRect(-20, s * 50, 40, -s * 16.5)
    c.strokeRect(-9, s * 50, 18, -s * 5.5)
    c.strokeRect(s * 36.5, 42, s * 8.54, .06)
  }
  return surface(canvas, x, z, w, d)
}

function basketballSurface() {
  // 2 rows x 5 columns = 10 standard N-S outdoor basketball courts (84m x 80m, v2_t230).
  const { id, x, z, w, d } = sports[1]
  const canvas = document.createElement('canvas')
  canvas.width = 2048
  canvas.height = 2048
  const c = canvas.getContext('2d')!
  c.scale(canvas.width / w, canvas.height / d)
  c.fillStyle = '#6B7178'
  c.fillRect(0, 0, w, d)
  c.strokeStyle = '#ffffff'
  c.lineWidth = .09
  const cols = 5, rows = 2, cw = 14.5, cl = 28
  for (let r = 0; r < rows; r++) for (let col = 0; col < cols; col++) {
    c.save()
    c.translate((col + .5) * w / cols, (r + .5) * d / rows)
    c.fillStyle = '#657D8F'
    c.fillRect(-cw / 2, -cl / 2, cw, cl)
    c.strokeRect(-cw / 2, -cl / 2, cw, cl)
    c.beginPath(); c.moveTo(-cw / 2, 0); c.lineTo(cw / 2, 0); c.stroke()
    c.beginPath(); c.arc(0, 0, 1.8, 0, tau); c.stroke()
    for (const s of sides) {
      c.save()
      c.scale(1, s)
      c.fillStyle = '#536D7E'
      c.fillRect(-2.45, 8.2, 4.9, 5.8)
      c.strokeRect(-2.45, 8.2, 4.9, 5.8)
      c.beginPath(); c.arc(0, 8.2, 1.8, 0, tau); c.stroke()
      c.beginPath()
      c.moveTo(-6.3, 14); c.lineTo(-6.3, 11.01)
      c.arc(0, 12.425, 6.5, Math.PI + .22, tau - .22)
      c.lineTo(6.3, 14); c.stroke()
      c.restore()
    }
    c.restore()
  }
  const field = surface(canvas, x, z, w, d)
  field.name = id
  return field
}

function tennisSurface() {
  // 3 courts stacked N-S, each oriented E-W (long axis 23.77m along X, width 10.97m along Z; v2_t155).
  const { id, x, z, w, d } = sports[2]
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 1024
  const c = canvas.getContext('2d')!
  c.scale(canvas.width / w, canvas.height / d)
  c.fillStyle = '#4E8A64'
  c.fillRect(0, 0, w, d)
  c.strokeStyle = '#ffffff'
  c.lineWidth = .085
  const courts = 3, len = 23.77, wid = 10.97
  for (let i = 0; i < courts; i++) {
    c.save()
    c.translate(w / 2, (i + .5) * d / courts)
    c.fillStyle = '#436e89'
    c.fillRect(-len / 2, -wid / 2, len, wid)
    c.strokeRect(-len / 2, -wid / 2, len, wid)
    c.beginPath(); c.moveTo(0, -wid / 2); c.lineTo(0, wid / 2); c.stroke()
    c.strokeRect(-len / 2, -4.115, len, 8.23)
    c.strokeRect(-6.4, -4.115, 12.8, 8.23)
    c.strokeRect(-6.4, 0, 12.8, .01)
    c.restore()
  }
  const field = surface(canvas, x, z, w, d)
  field.name = id
  return field
}

function sportsGrounds(g:Batch, p:Batch, rings:Batch) {
  g.group.add(track(), basketballSurface(), tennisSurface())
  const nets = new Batch(), black = '#202b2c'
  for (const { x1, z1, x2, z2 } of courtFences) {
    for (const y of [.12, 2.76]) p.line(x1, z1, x2, z2, y, .075, .08, black)
    const count = Math.ceil(Math.hypot(x2 - x1, z2 - z1) / 3.6)
    const dx = (x2 - x1) / count, dz = (z2 - z1) / count
    for (let i = 0; i <= count; i++) {
      const x = x1 + i * dx, z = z1 + i * dz
      p.box(x, 1.4, z, .085, 2.8, .085, black)
      if (i < count) nets.line(x, z, x + dx, z + dz, 1.43, .014, 2.62, black)
    }
  }
  // 20 hoops for 2x5 basketball courts.
  const basket = sports[1], tennis = sports[2]
  for (let r = 0; r < 2; r++) for (let col = 0; col < 5; col++) for (const s of sides) {
    const cx = basket.x - basket.w / 2 + (col + .5) * basket.w / 5
    const cz = basket.z - basket.d / 2 + (r + .5) * basket.d / 2 + s * 15.2
    p.box(cx, 1.68, cz, .22, 3.36, .22, '#345843')
    p.box(cx, 3.32, cz - s * .98, .16, .17, 2.05, '#345843')
    p.box(cx, 3.45, cz - s * 2.2, 1.8, 1.05, .09, white)
    p.box(cx, 3.32, cz - s * 2.26, .6, .45, .04, red)
    p.box(cx, 3.32, cz - s * 2.29, .52, .37, .03, white)
    rings.box(cx, 3.05, cz - s * 2.54, .48, .48, .25, red, 0, 0, Math.PI / 2)
  }
  // 3 N-S nets for 3 E-W tennis courts.
  for (let i = 0; i < 3; i++) {
    const tz = tennis.z - tennis.d / 2 + (i + .5) * tennis.d / 3
    for (const s of sides) p.box(tennis.x, .57, tz + s * 6.2, .09, 1.14, .09, iron)
    for (let j = -2; j < 2; j++) nets.box(tennis.x, .52, tz + (j + .5) * 3.1, .018, .94, 3.1, iron)
    p.box(tennis.x, 1, tz, .055, .06, 12.4, white)
  }
  const tile = document.createElement('canvas')
  tile.width = tile.height = 64
  const ctx = tile.getContext('2d')!
  ctx.strokeStyle = 'white'
  ctx.lineWidth = 3
  ctx.moveTo(0, 0); ctx.lineTo(64, 64)
  ctx.moveTo(0, 64); ctx.lineTo(64, 0)
  ctx.stroke()
  const map = new T.CanvasTexture(tile)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(24, 18)
  const wire = new T.MeshBasicMaterial({ map, transparent: true, opacity: .72, depthWrite: false })
  p.group.add(finishBatch(nets, '运动场围网', wire))

  // Cool blue-grey annex beside West Ring Road + small north waste-sorting shelter (u_02).
  const { x, z, w, d, h } = gymAnnex
  p.box(x, h / 2, z, w, h, d, '#7D8A96')
  p.box(x, h + .1, z, w + .5, .28, d + .5, '#7A4C42')
  for (const s of sides) for (let i = -3; i <= 3; i++) {
    p.box(x + s * w / 2, 2.25, z + i * 3.8, .1, 1.7, 2.6, '#455967')
    p.box(x + s * (w / 2 + .05), 2.25, z + i * 3.8, .14, 1.7, .09, steel)
  }
  p.box(x, 1.62, z + d / 2, 4, 3.24, .14, '#465861')
  p.box(x, 3.45, z + d / 2 + .7, 5, .2, 1.6, white)
  // Small dark-grey waste-sorting booth at north end.
  p.box(x + 1.5, 1.35, z - d / 2 - 3.2, 6.2, 2.7, 3.4, '#4B5056')
  p.box(x + 1.5, 2.76, z - d / 2 - 3.2, 6.8, .16, 4.0, '#363A3F')
}

function archRibs(group:T.Group, b:Bridge, count:number) {
  const profile = new T.Shape()
  profile.moveTo(b.west, -.95)
  for (let i = 0; i <= count; i++) {
    const x = b.west + (b.east - b.west) * i / count
    profile.lineTo(x, deckHeight(b, x) - .03)
  }
  profile.lineTo(b.east, -.95)
  profile.lineTo(b.east - 5.5, -.95)
  profile.quadraticCurveTo((b.west + b.east) / 2, 3.1, b.west + 5.5, -.95)
  profile.closePath()
  const geometry = new T.ExtrudeGeometry(profile, { depth: .56, bevelEnabled: false, curveSegments: 24 })
  const material = new T.MeshLambertMaterial({ color: white })
  for (const s of sides) {
    const rib = new T.Mesh(geometry, material)
    rib.position.z = b.z + s * b.width / 2 - .28
    rib.castShadow = rib.receiveShadow = true
    group.add(rib)
  }
}

function overpass(p:Batch, lights:Batch, b:Bridge) {
  const { west, east, z, width } = b, mid = (west + east) / 2, len = east - west
  const floor = deckHeight(b, mid), { y: top, z: axis, width: span, arm, ramp } = upperWalk
  const half = span / 2, armW = 4.0, armHalf = armW / 2, left = arm - armHalf, right = upperWalk.east + half
  const north = axis - half, south = axis + half
  function railing(x:number, start:number, end:number, finish:number, y = top, rise = 0, lit = true) {
    const dx = end - x, dz = finish - start, run = Math.hypot(dx, dz), count = Math.ceil(run / 1.85)
    const yaw = Math.atan2(-dz, dx), tilt = Math.atan2(rise, run), length = Math.hypot(run, rise)
    for (let i = 0; i <= count; i++) {
      const t = i / count
      p.box(x + t * dx, y + t * rise + .56, start + t * dz, .076, 1.12, .076, steel)
    }
    for (let i = 1; i <= 6; i++) p.box(x + dx / 2, y + rise / 2 + i * .15, start + dz / 2, length, .035, .035, steel, yaw, tilt)
    ;(lit ? lights : p).box(x + dx / 2, y + rise / 2 + 1.1, start + dz / 2, length, .082, .082, lit ? gold : steel, yaw, tilt)
  }
  p.box(mid, floor - .24, z, len, .48, width, '#4B5742')
  for (const x of [riverX(z) - 6, riverX(z) + 6]) {
    p.box(x, -.35, z, 1.2, 1.25, width - .4, concrete)
  }
  for (let x = west + 3; x < east; x += 3) p.box(x, floor + .002, z, .022, .006, width - .2, '#333d32')
  for (const side of sides) {
    const edge = z + side * width / 2
    p.box(mid, floor - .076, edge, len, .24, .17, red)
    railing(west, edge, east, edge, floor, 0, false)
    const tilt = -side * Math.atan2(floor, ramp)
    p.box(mid + side * (len + ramp) / 2, floor / 2 - .06, z, Math.hypot(ramp, floor), .12, width, '#4B5742', 0, tilt)
  }
  function girder(x:number, start:number, end:number, finish:number, w = span) {
    const length = Math.hypot(end - x, finish - start), yaw = Math.atan2(start - finish, end - x)
    const cx = (x + end) / 2, cz = (start + finish) / 2, hw = w / 2
    p.box(cx, top - .07, cz, length, .14, w, '#469BA0', yaw)
    for (const side of sides) {
      const a = cx + side * (hw - .13) * Math.sin(yaw), v = cz + side * (hw - .13) * Math.cos(yaw)
      p.box(a, top - .33, v, length, .41, .14, red, yaw)
      for (const y of [top - .15, top - .53]) p.box(a, y, v, length, .075, .36, red, yaw)
      lights.box(a, top + .016, v, length, .036, .065, gold, yaw)
    }
    const count = Math.ceil(length / 1.45)
    for (let i = 0; i < count; i++) {
      const t = (i + .5) / count
      p.box(x + (end - x) * t, top - .31, start + (finish - start) * t, .13, .34, w - .3, '#792821', yaw)
    }
  }
  girder(left, axis, right, axis)
  girder(arm, 249.78, arm, north, armW)
  girder(upperWalk.east, bridgeStairs[1].z, upperWalk.east, north)
  railing(left, 249.8, left, south)
  railing(arm + armHalf, 249.8, arm + armHalf, north)
  railing(arm + armHalf, north, right - span, north)
  railing(right, bridgeStairs[1].z, right, south)
  railing(right - span, bridgeStairs[1].z, right - span, north)
  railing(left, south, upperWalk.west - flight.width / 2, south)
  railing(upperWalk.west + flight.width / 2, south, right, south)
  for (const { x, z: station } of bridgePiers) {
    const along = station === axis
    const inRiver = Math.abs(x - riverX(station)) < halfRiver + 1
    const baseY = inRiver ? -.95 : 0
    const colH = 3.68 - baseY
    p.disk(x, baseY + colH / 2, station, 1.05, colH, 1.05, concrete)
    const cap = along ? 4.38 : x === arm ? 4.0 : 4.38
    p.box(x, 3.86, station, along ? 1.3 : cap, .45, along ? cap : 1.3, concrete)
  }
  const { run, landing, steps, width: stairWidth } = flight, rise = top / 2
  for (const { x, z: start, dir } of bridgeStairs) {
    const centre = start + dir * (run + landing / 2)
    p.box(x, rise - .13, centre, stairWidth, .26, landing, red)
    p.disk(x, (rise - .26) / 2, centre, .78, rise - .26, .78, concrete)
    for (const side of sides) {
      const edge = x + side * stairWidth / 2
      railing(edge, start + dir * run, edge, start + dir * (run + landing), rise)
    }
    for (let part = 0; part < 2; part++) {
      const high = top - part * rise, from = start + dir * part * (run + landing)
      for (let i = 0; i < steps; i++) {
        const t = (i + .5) / steps
        p.box(x, high - rise * t - .045, from + dir * run * t, stairWidth, .09, run / steps + .01, steel)
      }
      for (const side of sides) {
        const edge = x + side * stairWidth / 2
        p.box(edge, high - rise / 2 - .13, from + dir * run / 2, .17, .34, Math.hypot(run, rise), red, 0, 0, dir * Math.atan2(rise, run))
        railing(edge, from, edge, from + dir * run, high, -rise)
      }
    }
  }
}

function waterways(ground:Batch, props:Batch, lights:Batch) {
  const normalMap = texture('waterNormal')
  normalMap?.repeat.set(1, 1)
  const water = new T.MeshStandardMaterial({
    color: '#234E5C', normalMap, normalScale: new T.Vector2(.07, .07),
    roughness: .22, metalness: .16, envMapIntensity: .85
  })
  const waterY = -.85
  const { west, east, halfDepth } = bay

  // 1. Sunken water surface (continuous river [-2400, 2400] + central mirror pool bay).
  const waterVerts:number[] = []
  for (const [z0, z1] of [[river[0][1], -halfDepth], [halfDepth, river[river.length - 1][1]]] as const) {
    const path = reach(z0, z1)
    for (let i = 1; i < path.length; i++) {
      const [a, b] = path[i - 1], [x, z] = path[i]
      waterVerts.push(
        a - halfRiver, waterY, b, x - halfRiver, waterY, z, a + halfRiver, waterY, b,
        a + halfRiver, waterY, b, x - halfRiver, waterY, z, x + halfRiver, waterY, z
      )
    }
  }
  const bayEdge = (z:number) => [west, riverX(z) - halfRiver, riverX(z) + halfRiver, east]
  const bn = bayEdge(-halfDepth), bs = bayEdge(halfDepth)
  for (let i = 0; i < 3; i++) waterVerts.push(
    bn[i], waterY, -halfDepth, bs[i], waterY, halfDepth, bn[i + 1], waterY, -halfDepth,
    bn[i + 1], waterY, -halfDepth, bs[i], waterY, halfDepth, bs[i + 1], waterY, halfDepth
  )
  ground.group.add(groundMesh(waterVerts, water, metres.waterNormal))

  // 2. Vertical stone embankment walls from y=-0.95 to y=+0.09 along river banks & bay perimeter.
  const wallVerts:number[] = []
  function bankWall(ax:number, az:number, bx:number, bz:number, flip:boolean) {
    const y0 = -.95, y1 = .09
    if (!flip) {
      wallVerts.push(ax, y0, az, bx, y0, bz, ax, y1, az, ax, y1, az, bx, y0, bz, bx, y1, bz)
    } else {
      wallVerts.push(ax, y0, az, ax, y1, az, bx, y0, bz, ax, y1, az, bx, y1, bz, bx, y0, bz)
    }
  }
  for (const [z0, z1] of [[-1200, -halfDepth], [halfDepth, 1200]] as const) {
    const path = reach(z0, z1)
    for (let i = 1; i < path.length; i++) {
      const [a, b] = path[i - 1], [x, z] = path[i]
      const swTurf = (b >= 184 && z <= 252) || (b >= 270 && z <= 340)
      if (!swTurf) bankWall(a - halfRiver, b, x - halfRiver, z, true)  // west bank faces +X
      bankWall(a + halfRiver, b, x + halfRiver, z, false)              // east bank faces -X
    }
  }
  // Mirror pool bay vertical retaining walls (4 sides minus river mouths).
  bankWall(west, -halfDepth, west, halfDepth, true)
  bankWall(east, -halfDepth, east, halfDepth, false)
  bankWall(west, -halfDepth, bn[1], -halfDepth, false)
  bankWall(bn[2], -halfDepth, east, -halfDepth, false)
  bankWall(west, halfDepth, bs[1], halfDepth, true)
  bankWall(bs[2], halfDepth, east, halfDepth, true)
  ground.group.add(groundMesh(wallVerts, new T.MeshLambertMaterial({ color: '#9B9890', side: T.DoubleSide })))

  // 3. Campus-only blue rubber promenade (#529CD6, y=+0.085) & stone coping (y=+0.092), cut at ALL bridges & bay!
  function campusRibbon(offsets:number[], width:number, y:number, material:T.Material, skipSWWest:boolean) {
    const vertices:number[] = []
    for (const [z0, z1] of campusBankSpans(-340, 340, true, true)) {
      const path = reach(z0, z1)
      for (let i = 1; i < path.length; i++) {
        const [a, b] = path[i - 1], [x, z] = path[i]
        for (const o of offsets) {
          if (skipSWWest && o < 0 && b >= 184) continue
          const l = o - width / 2, r = o + width / 2
          vertices.push(a + l, y, b, x + l, y, z, a + r, y, b, a + r, y, b, x + l, y, z, x + r, y, z)
        }
      }
    }
    ground.group.add(groundMesh(vertices, material))
  }
  campusRibbon(sides.map(s => s * (halfRiver + 2.1)), 3.0, .085,
    new T.MeshLambertMaterial({ color: blue }), true)
  campusRibbon(sides.map(s => s * (halfRiver + .3)), .6, .092,
    new T.MeshLambertMaterial({ color: stone }), true)

  // Bay stone coping & riverside chain railings (campus-only, skipping bridges & bay mouths).
  for (const s of sides) {
    const edge = s < 0 ? west : east
    ground.box(edge + s * .4, .06, 0, .8, .12, 2 * halfDepth + 1.6, stone)
    for (const t of sides) {
      const z = t * halfDepth, mouth = riverX(z) + s * halfRiver
      ground.box((edge + mouth) / 2, .06, z + t * .4, Math.abs(edge - mouth), .12, .8, stone)
    }
    const bank = (z:number) => riverX(z) + s * (halfRiver + .32)
    let start = true
    for (let z = -332; z < 332; z += 3) {
      if (Math.abs(z + 1.5) < halfDepth + 1.5 || (z <= 270 && z + 3 >= 252) ||
          (s < 0 && z >= 184) ||
          bridges.some(b => Math.abs(b.z - z - 1.5) < b.width / 2 + 1.5)) { start = true; continue }
      const x = bank(z), next = bank(z + 3)
      if (start) props.box(x, .58, z, .16, 1.05, .16, iron)
      start = false
      props.box(next, .58, z + 3, .16, 1.05, .16, iron)
      const span = Math.hypot(next - x, 3), yaw = Math.atan2(-3, next - x)
      props.line(x, z, next, z + 3, .47, .06, .06, iron)
      for (const t of sides) {
        const u = .5 + t * .25
        props.box(x + (next - x) * u, .92, z + 3 * u, Math.hypot(span / 2, .24), .075, .075, iron, yaw, t * Math.atan2(.24, span / 2))
      }
    }
  }

  // 4. Perimeter municipal river bridges (花柏路 z=-352, 玉柏路 z=+352) anchored to sunken riverbed.
  for (const z of [-352, 352]) {
    const x = riverX(z)
    ground.box(x, .04, z, 44, .18, 19, asphalt)
    for (const px of [x - 6, x + 6]) props.box(px, -.45, z, 1.5, 1.0, 17, concrete)
    for (const s of sides) {
      const edge = z + s * 9.35
      ground.box(x, .135, z + s * 8.5, 44, .02, 2.2, brickColor)
      ground.box(x, .135, z + s * 7.1, 44, .012, .14, white)
      for (const y of [.52, 1.18]) props.box(x, y, edge, 44, .13, .17, white)
      for (let i = -6; i <= 6; i++) props.box(x + i * 3.64, .72, edge, .22, 1.12, .24, '#c4c8c9')
    }
    for (const s of sides) ground.box(x, .136, z + s * .18, 44, .01, .12, '#DFB73E')
  }

  // 5. Lotus / lily pads floating on sunken mirror pools (y = -0.82).
  for (const { x, z, w, d } of pools) {
    for (let i = 0; i < 10; i++) {
      const cx = x + Math.sign(x - riverX(0)) * (w / 2 - 3.6 + 1.8 * Math.sin(i * 2.4 + x))
      const cz = z + (d / 2 - 1.6) * Math.cos(i * 1.8)
      for (let j = 0; j < 6 + i % 4; j++) {
        const a = j * 2.4 + i, r = .39 * Math.sqrt(j), size = .24 + .16 * Math.cos(a) ** 2
        ground.add('round', cx + r * Math.cos(a), -.82 + j * .001, cz + r * Math.sin(a), size, .018, size * .81,
          ['#547e49', '#739954', '#85a761'][(i + j) % 3], a)
      }
    }
  }

  // 6. Campus bridges (centered on riverX(z), piers grounded down to -0.95).
  for (const b of bridges) {
    const { west: bw, east: be, z, width, arch } = b
    if (b.id === 'BR_OVERPASS') { overpass(props, lights, b); continue }
    if (b.id === 'BR_S') {
      // Chunky concrete wall piers + pier caps (3-span flat beam bridge per u_17 / v1_t185).
      for (const px of [riverX(z) - 4.8, riverX(z) + 4.8]) {
        props.box(px, -.34, z, 1.4, 1.24, width - 1.5, concrete)
        props.box(px, .34, z, 1.8, .28, width - .4, concrete)
      }
    } else if (!arch) {
      for (const px of [riverX(z) - 5.2, riverX(z) + 5.2]) {
        props.box(px, -.45, z, 1.2, 1.0, width - 1.4, concrete)
      }
    }
    const count = arch ? 24 : Math.ceil((be - bw) / 3)
    if (arch) {
      archRibs(props.group, b, count)
      for (const s of sides) for (let i = 0; i < count; i++) {
        const u = i / count, v = (i + 1) / count, dx = (be - bw - 12) / count
        const y = 6.2 * u * (1 - u), dy = 6.2 * v * (1 - v) - y
        lights.box(bw + 6 + (i + .5) * dx, y + dy / 2 + .05, z + s * (width / 2 + .29),
          Math.hypot(dx, dy) + .01, .09, .055, '#F4C972', 0, Math.atan2(dy, dx))
      }
    }
    const stride = (be - bw) / count
    for (let i = 0; i < count; i++) {
      const a = bw + i * stride, x = a + stride / 2, h = deckHeight(b, a), rise = deckHeight(b, a + stride) - h
      const angle = Math.atan2(rise, stride), len = Math.hypot(stride, rise) + .014
      const mid = h + rise / 2
      ground.box(x, mid - .14, z, len, .28, width, arch ? '#DAD7D0' : '#52575F', 0, angle)
      if (!arch && (b.id === 'BR_S' || b.id === 'BR_N')) {
        if (i % 2 === 0) ground.box(x, mid + .005, z, len * .62, .006, .12, '#D4B44E', 0, angle)
        for (const s of sides) ground.box(x, mid + .005, z + s * (width / 2 - 1.9), len, .006, .11, '#CFAF48', 0, angle)
      }
      for (const s of sides) {
        const edge = z + s * width / 2
        if (!arch) {
          const sw = b.id === 'BR_MID_N' ? 2.0 : 1.6
          ground.box(x, mid + .02, z + s * (width / 2 - sw / 2), len, .06, sw, brickColor, 0, angle)
        }
        props.box(a, h + .54, edge, .19, 1.15, .21, white)
        for (const y of [.18, .65, 1.07]) props.box(x, mid + y, edge, len, .11, .15, white, 0, angle)
      }
    }
    for (const s of sides) props.box(be, deckHeight(b, be) + .54, z + s * width / 2, .19, 1.15, .21, white)
  }
}

function lamp(p:Batch, lights:Batch, x:number, z:number) {
  p.box(x, 1.4, z, .26, 2.8, .26, '#4A4F55')
  p.box(x, .13, z, .36, .26, .36, '#4A4F55')
  for (const s of sides) {
    lights.box(x, 1.96, z + s * .133, .12, 1.36, .012, '#FFD27D')
    lights.box(x + s * .133, 1.96, z, .012, 1.36, .12, '#FFD27D')
  }
}

function stoneBall(p:Batch, x:number, z:number) {
  p.disk(x, .155, z, 1.16, .15, 1.16, '#84827d')
  p.disk(x, .28, z, .88, .12, .88, '#aaa79e')
  p.add('crown', x, .77, z, .98, .98, .98, '#bcb5a8')
}

function pavingDetails(g:Batch, p:Batch, lights:Batch) {
  // 1. A1-A2 muted green pedestrian avenue (6.5m wide + 1m stone edging strips, u_36).
  g.box(-104, .086, 117, 6.5, .008, 96, '#4F6654')
  for (const s of sides) {
    g.box(-104 + s * 3.75, .086, 117, 1.0, .008, 96, plazaColor)
    stoneBall(p, -104 + s * 4.4, 167)
    for (const z of [72, 95, 118, 141, 163]) lamp(p, lights, -104 + s * 5.6, z)
    for (const x of [-32, -18, 18, 32]) lamp(p, lights, x, s * 37)
    for (const x of [-24, -20, -16, 16, 20, 24]) p.disk(x, .38, s * 35, .4, .6, .4, '#B8B6B0')
    for (const z of [195, 206, 232, 242]) p.disk(-97.2 + s * 5.4, .38, z, .38, .6, .38, '#B8B6B0')
  }

  // 2. A0 granite plaza dark rhythm bands (every 4.2m, v2_t035 / u_34) & stepped east shrub terraces.
  for (let z = -34; z <= 34; z += 4.2) g.box(49, .086, z, 24, .006, 1.1, '#888681')
  for (let x = -34; x <= 34; x += 4.2) for (const s of sides) g.box(x, .086, s * 37.5, 1.1, .006, 8.5, '#888681')
  for (const s of sides) for (let k = 0; k < 3; k++) {
    const bx = 53.5 + k * 2.3, bz = s * 19
    p.box(bx, .22 + k * .06, bz, 1.5, .28 + k * .12, 9.6, '#A6A29A')
    p.box(bx, .44 + k * .08, bz, 1.25, .36, 9.1, k % 2 ? '#426636' : '#537741')
  }

  // 3. A6 forecourt alternating 2m wide granite stripes (u_32).
  for (let i = 0; i < 14; i++) g.box(-26 + i * 2, .086, -115, 2, .008, 54, i % 2 ? '#6C6A65' : '#A6A5A0')

  // 4. A0 southwest relief wall on its dedicated lawn.
  g.box(-46, .086, 46, 16, .016, 12, '#61834c')
  p.box(-46, 1.38, 41, 10, 2.6, .6, '#414649')
  p.box(-46, .25, 41, 10.6, .34, 1, '#777875')
  for (let i = 0; i < 24; i++) {
    const h = .76 + .45 * Math.cos(i * .51) + .22 * Math.sin(i * 1.1)
    p.box(-50.6 + i * .4, .60 + h / 2, 41.35, .34, h, .16, i % 3 ? '#777875' : '#92938c')
  }

  // 5. East Ceremonial Promenade: circular motto flowerbed (292,-6) + 4 raised geometric lawn terraces + guardrail.
  p.disk(292, .22, -6, 13.6, .28, 13.6, '#C4BFB6')
  p.disk(292, .38, -6, 12.6, .16, 12.6, '#507A3D')
  p.disk(292, .44, -6, 9.4, .12, 9.4, '#8A2F3A')
  for (const [cx, cz, w, d, yaw] of [
    [196, -3, 18, 15, .18], [220, 1, 18, 15, -.16],
    [244, -3, 18, 15, .16], [268, 1, 18, 15, -.18]
  ] as const) {
    p.box(cx, .15, cz, w, .14, d, '#B8B4AC', yaw)
    p.box(cx, .23, cz, w - .7, .06, d - .7, '#6B8E42', yaw)
  }
  // White pedestrian barrier separating East Ring Road traffic from East Promenade (v2_t020).
  for (let z = -24; z <= 16; z += 2.2) {
    p.box(309.2, .56, z, .1, 1.0, .1, white)
  }
  p.box(309.2, .96, -4, .12, .12, 40, white)
  p.box(309.2, .52, -4, .1, .08, 40, white)

  // 6. B4 west riverside charcoal bike bay (with crisp white stall outline) + A8 terracotta strip & planter wall.
  g.box(160.5, .086, 58, 3.2, .006, 42, '#484D52')
  for (const s of sides) {
    g.box(160.5 + s * 1.48, .09, 58, .08, .004, 41.6, '#DCDFD8')
    g.box(160.5, .09, 58 + s * 20.8, 3.04, .004, .08, '#DCDFD8')
  }
  g.box(106.7, .086, -91.5, 36, .006, 2.5, '#A65246')
  // A8 east riverside continuous angled low planter wall (u_28) aligned smoothly to the diagonal river bank.
  const a8x0 = riverX(-138) - halfRiver - 5.2, a8x1 = riverX(-92) - halfRiver - 5.2
  p.line(a8x0, -138, a8x1, -92, .44, .75, .74, '#C5BCAC')
  p.line(a8x0, -138, a8x1, -92, .83, .92, .08, '#D6D2C9')

  // 7. Smooth mitered coral-terracotta park ribbons (#C46960, zero V-notches, flush endpoints, non-overlapping!).
  const coralVerts:number[] = []
  function parkRibbon(pts:readonly [number, number][], width = 2.8, closed = false) {
    const n = pts.length, hw = width / 2, y = .084
    const lefts:[number, number][] = [], rights:[number, number][] = []
    for (let i = 0; i < n; i++) {
      const [px, pz] = pts[i]
      let nx = 0, nz = 0
      if (!closed && i === 0) {
        const dx = pts[1][0] - px, dz = pts[1][1] - pz, l = Math.hypot(dx, dz) || 1
        nx = dz / l; nz = -dx / l
      } else if (!closed && i === n - 1) {
        const dx = px - pts[n - 2][0], dz = pz - pts[n - 2][1], l = Math.hypot(dx, dz) || 1
        nx = dz / l; nz = -dx / l
      } else {
        const [ax, az] = pts[(i - 1 + n) % n], [bx, bz] = pts[(i + 1) % n]
        const d0x = px - ax, d0z = pz - az, l0 = Math.hypot(d0x, d0z) || 1
        const d1x = bx - px, d1z = bz - pz, l1 = Math.hypot(d1x, d1z) || 1
        const n0x = d0z / l0, n0z = -d0x / l0, n1x = d1z / l1, n1z = -d1x / l1
        const mx = n0x + n1x, mz = n0z + n1z, ml = Math.hypot(mx, mz) || 1
        const ux = mx / ml, uz = mz / ml
        const scale = 1 / Math.max(.55, ux * n0x + uz * n0z)
        nx = ux * scale; nz = uz * scale
      }
      lefts.push([px + nx * hw, pz + nz * hw])
      rights.push([px - nx * hw, pz - nz * hw])
    }
    const segs = closed ? n : n - 1
    for (let i = 0; i < segs; i++) {
      const j = (i + 1) % n
      const [l0x, l0z] = lefts[i], [r0x, r0z] = rights[i]
      const [l1x, l1z] = lefts[j], [r1x, r1z] = rights[j]
      coralVerts.push(l0x, y, l0z, r0x, y, r0z, l1x, y, l1z, r0x, y, r0z, r1x, y, r1z, l1x, y, l1z)
    }
  }
  // SE riverside pocket walk: flush from BR_ARCH east approach (z=93.0) to Shangdian South Ring sidewalk (z=169.8).
  parkRibbon([[134, 93], [143, 110], [146, 130], [139, 150], [128, 169.8]])
  // NE corner smooth 28-segment elliptical park loop (rx=26, rz=16) + flush west & east connectors!
  const neLoop:[number, number][] = []
  for (let i = 0; i < 28; i++) {
    const a = tau * i / 28
    neLoop.push([272 + 26 * Math.cos(a), -148 + 16 * Math.sin(a)])
  }
  parkRibbon(neLoop, 2.8, true)
  parkRibbon([[210.0, -148], [244.6, -148]], 2.8, false)  // Flush to NE diagonal granite walk east edge (210.0)
  parkRibbon([[299.4, -148], [306.9, -148]], 2.8, false)  // Flush to East Ring west sidewalk edge (306.9)
  g.group.add(groundMesh(coralVerts, groundMat({ color: '#C46960', roughness: .92, envMapIntensity: .14 }, 0)))

  // 8. B1/B2 inner fire-lane yellow grids & north/south parking bay lines (sup3 / u_24).
  for (const cz of [-68, 52]) {
    for (const s of sides) {
      g.box(356, .086, cz + s * 10, 22, .005, .22, '#D9B33A')
      g.box(356 + s * 11, .086, cz, .22, .005, 20, '#D9B33A')
    }
    for (let i = -3; i <= 3; i++) g.box(356 + i * 3, .086, cz, .16, .005, 19.6, '#D9B33A', .45)
  }
  for (const pz of [-118, 100]) {
    for (const s of sides) {
      g.box(360, .086, pz + s * 7.5, 58, .005, .14, white)
      for (let x = 332; x <= 388; x += 2.6) g.box(x, .086, pz + s * 10, .1, .005, 5, white)
    }
  }

  // 9. Dormitory south lane furniture beside road.
  for (const s of sides) stoneBall(p, -155, 260 + s * 5.6)
  for (let i = 0; i < 10; i++) lamp(p, lights, -170 + i * 12, 266)
}

function cycleParking(p:Batch, rings:Batch) {
  function bike(x:number, z:number, color:string) {
    for (const s of sides) rings.box(x, .42, z + s * .55, .62, .62, .62, '#222628', Math.PI / 2)
    function tube(a:number, b:number, c:number, d:number) {
      p.box(x, .08 + (b + d) / 2, z - (a + c) / 2, Math.hypot(c - a, d - b), .054, .053, color, Math.PI / 2, Math.atan2(d - b, c - a))
    }
    tube(-.55, .34, -.14, .78)
    tube(-.55, .34, 0, .32)
    tube(0, .32, -.16, .87)
    tube(0, .32, .39, .75)
    tube(.55, .34, .34, 1.02)
    p.box(x, .98, z + .16, .19, .08, .27, '#303337')
    p.box(x, 1.11, z - .34, .53, .06, .06, iron)
    p.box(x, .91, z - .58, .32, .21, .29, '#404749')
  }
  // Every shared-bike row strictly parked on paved hardscape (ZERO bikes on grass!).
  for (const [x, z, count] of [
    [-46, 134, 10],       // A2 south arcade paved apron (clear of columns & central portal)
    [-258, 251, 11],      // D2 unified granite square
    [303, 333, 7]         // G2 gate paved apron
  ]) for (let i = 0; i < count; i++) bike(x + i * .86, z, '#E8B923')
  // Vertical bike rows neatly parked inside C1-C2 flanking brick strips & B4 charcoal bike bay!
  for (const [bx, bzStart, count, col] of [
    [-103.8, 204, 10, '#E8B923'],
    [-90.6, 204, 10, '#E8B923'],
    [160.5, 44, 12, '#E8B923']
  ] as const) for (let i = 0; i < count; i++) bike(bx, bzStart + i * 1.65, col)
  for (let i = 0; i < 14; i++) bike(2.2 + i * .85, 251.7, '#E8B923')
  for (let i = 0; i < 14; i++) bike(14.3 + i * .85, 251.7, ['#42494e', '#cbcec6', '#748998'][i % 3])

  // Each rib follows the same two parabolic arcs as the polycarbonate sheets.
  const ribs = [1, 6.2, 11.4, 16.6, 21.8, 27], silver = '#9EA4A8'
  for (const x of ribs) {
    p.box(x, 1.275, 250.3, .13, 2.55, .13, silver)
    p.box(x, 2.36, 250.95, .1, .1, Math.hypot(1.3, 1.14), silver, 0, 0, -Math.atan2(1.14, 1.3))
  }
  const height = (t:number) => 3.05 - (t < 0 ? .5 : .2) * t * t
  for (let i = -4; i < 4; i++) {
    const a = height(i / 4), b = height((i + 1) / 4)
    const z = 251.7 + (i + .5) * .4, y = (a + b) / 2
    const depth = Math.hypot(.4, b - a), tilt = Math.atan2(a - b, .4)
    p.box(14, y, z, 26, .06, depth, '#ECEEEB', 0, 0, tilt)
    for (const x of ribs) p.box(x, y - .085, z, .1, .115, depth, silver, 0, 0, tilt)
  }
}

function riverside(p:Batch) {
  for (let z = 186; z <= 336; z += 1.5) {
    if (z >= 252 && z <= 270) continue
    p.add('rock', riverX(z) - halfRiver + .15, -.76, z, 1.12, .62, 2, '#86847a', z)
  }
  for (const z of [202, 215, 228, 240, 285, 296, 312]) {
    const x = riverX(z) - halfRiver - 5.2
    p.box(x, 2.2, z, .29, 4.4, .29, '#5A4636')
    p.add('crown', x, 5.45, z, 4.4, 2.5, 4.1, '#436034')
    for (let i = 0; i < 13; i++) {
      const a = tau * i / 13, radius = 1.72 + .26 * Math.sin(i * 2.4)
      p.add('rock', x + radius * Math.cos(a), 4 + .26 * Math.cos(i * 3), z + radius * Math.sin(a),
        .67, 3.3 + .65 * Math.sin(i * 2.2), .59, i % 3 ? '#55723E' : '#436034', a, .12)
    }
  }
}

function farm(g:Batch, p:Batch) {
  // Compacted earth pathways between practice plots.
  g.box(381, .04, 185, 92, .04, 134, '#847B6C')
  const trees = new Batch()
  for (const s of sides) for (let i = 0; i < 18; i++) {
    const x = s < 0 ? 334 + 1.1 * Math.sin(i * 2) : 440 + 1.8 * Math.sin(i * 2)
    const z = 119 + i * 7.7
    const h = 10 + Math.cos(i * 7 + s) * 2.2
    p.box(x, 2, z, .34, 4, .34, '#604738')
    trees.box(x, h * .45 + 1.8, z, 4.2, h * .75, 4.2, '#7E4E34')
    trees.box(x, h * .72 + 1.8, z, 3.1, h * .55, 3.1, '#996240')
  }
  p.group.add(finishBatch(trees, '水杉林', new T.MeshLambertMaterial(), new T.ConeGeometry(.5, 1, 8)))
  for (const [i, name, color] of [[0, '能机学院', '#bf473a'], [1, '数理学院', '#40875b'], [2, '环化学院', '#e9bb44']] as const) {
    const x = 354 + i * 27
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 256
    const c = canvas.getContext('2d')!
    c.fillStyle = color
    for (const [u, v, r] of [[93, 147, 86], [187, 110, 99], [308, 110, 95], [413, 144, 86], [252, 160, 95]]) {
      c.beginPath(); c.arc(u, v, r, 0, tau); c.fill()
    }
    c.fillStyle = i === 2 ? '#493b29' : 'white'
    c.font = 'bold 72px "Microsoft YaHei",sans-serif'
    c.textAlign = 'center'
    c.fillText(name, 256, 152)
    const signs = new Batch()
    for (let j = 0; j < 5; j++) {
      const z = 133 + j * 26
      g.box(x, .08, z, 24, .1, 22, '#4C3F35')
      for (let row = -7; row <= 7; row++) {
        const u = x + row * 1.51
        g.box(u, .16, z, .89, .15, 21, '#635044')
        for (let k = -2; k <= 2; k++)
          g.box(u, .29, z + k * 4, .48, .2, 3.7, (row + j) % 3 ? '#537c38' : '#719049')
      }
      p.box(x, .8, z + 11, .1, 1.6, .1, '#ece6d3')
      signs.box(x, 1.5, z + 11.08, 2.1, 1.05, 1, white)
    }
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    p.group.add(finishBatch(signs, name + '实践田', new T.MeshLambertMaterial({ map, alphaTest: .5, side: T.DoubleSide }),
      new T.PlaneGeometry()))
  }
}

function plaza(p:Batch, lights:Batch, cx:number, flowers:boolean) {
  const z = 152
  // Split semicircular raised stone-walled planter beds leaving a clear N-S walking aisle (|dx| < 2.8m).
  for (let i = 0; i < 48; i++) {
    const a = tau * i / 48
    const dx = 7.4 * Math.cos(a)
    if (Math.abs(dx) < 2.8) continue
    const x = cx + dx, v = z + 7.4 * Math.sin(a)
    p.box(x, .28, v, 2.8, .44, 1.35, '#B2AEA4', -a)
    p.add('crown', x, .58, v, 2.7, .64, 1.65, '#4A733C', -a)
    if (flowers) for (const r of [-.65, 0, .65])
      p.add('rock', x + r * Math.cos(a), .84, v + r * Math.sin(a), .56, .34, .58, i % 3 ? '#7B3D2C' : '#ffcb66')
    if (!flowers && i % 8 === 0) lamp(p, lights, x, v)
  }
  // Framing camphor trees inside left/right planter arcs (u_14 / u_35).
  for (const s of sides) {
    plant(p, cx + s * 7.2, z, 7.2, 4.4, evergreen, s * 1.4)
  }
}

function eastPlaza(g:Batch, p:Batch) {
  const goldLamp = '#be8c3e'
  for (const z of [-21, -15, 9, 15]) g.box(238, .086, z, 114, .005, .36, '#8F918C')
  for (const s of sides) {
    for (const x of [50, 182]) {
      const z = s * 16.5
      p.disk(x, .40, z, .84, .64, .84, goldLamp)
      p.disk(x, 5.68, z, .23, 11, .23, goldLamp)
      p.disk(x, 8.38, z, .44, .44, .44, goldLamp)
      p.add('crown', x, 11.36, z, .36, .78, .36, '#ffdfa0')
      for (let i = 0; i < 6; i++) {
        const a = tau * i / 6
        for (const [r, y, len, angle] of [[.32, 9.04, 1.44, 1.11], [1, 9.93, 1.02, .5]]) {
          p.box(x + r * Math.cos(a), y, z - r * Math.sin(a), len, .12, .13, goldLamp, a, angle)
        }
        p.add('crown', x + 1.47 * Math.cos(a), 10.23, z - 1.47 * Math.sin(a), .63, .27, .27, '#ffdc8b', a, .45)
      }
    }
  }
}

function gateDrive(g:Batch) {
  const { x, z } = buildings.find(b => b.id === 'G1')!
  const west = 320, east = 464
  for (const s of sides) {
    g.box(x + 11, .037, z + s * 9.8, .32, .006, 7.6, white)
    for (let u = west + 4; u < east; u += 6) {
      if (Math.abs(u - x) < 11) continue
      g.box(u, .037, z + s * 9.8, 3, .006, .15, white)
    }
    for (const u of [390, 444]) {
      const v = z + s * 11.7
      g.box(u, .037, v, 3.5, .006, .22, white)
      for (const t of sides) g.line(u + s * 1.75, v, u + s * .36, v + t * .8, .037, .24, .006, white)
    }
    // Refined granite curbs along G1 ceremonial boulevard (instead of garish black-yellow construction curbs).
    g.box((west + east) / 2, .055, z + s * 16.5, east - west, .07, .22, curbColor)
    g.box((west + east) / 2, .037, z + s * 15.9, east - west, .006, .14, white)
  }
}

function airDomeApron() {
  const { x, z, w, d } = buildings.find(b => b.id === 'AIR_DOME')!
  const rx = w / 2 + 3.2, rz = d / 2 + 3.2, n = 40, y = .08
  const verts:number[] = []
  for (let i = 0; i < n; i++) {
    const a0 = tau * i / n, a1 = tau * (i + 1) / n
    verts.push(
      x, y, z,
      x + rx * Math.cos(a1), y, z + rz * Math.sin(a1),
      x + rx * Math.cos(a0), y, z + rz * Math.sin(a0)
    )
  }
  const mesh = groundMesh(verts, groundMat({
    color: plazaColor, map: texture('plazaStone'), roughness: .90, envMapIntensity: .22
  }, 1), metres.plazaStone)
  mesh.name = 'airDomeApron'
  return mesh
}

function perimeterFence(p:Batch) {
  const plinth = '#7D8287', cap = '#4A4E52', black = '#222629'
  function run(horizontal:boolean, fixed:number, from:number, to:number) {
    const len = to - from
    if (len < .5) return
    const mid = (from + to) / 2
    // Brick plinth + dark cap
    if (horizontal) {
      p.box(mid, .19, fixed, len, .38, .42, plinth)
      p.box(mid, .41, fixed, len, .06, .48, cap)
    } else {
      p.box(fixed, .19, mid, .42, .38, len, plinth)
      p.box(fixed, .41, mid, .48, .06, len, cap)
    }
    // Iron rails (bottom, frieze rail, top rail)
    for (const ry of [.50, 2.02, 2.30]) {
      if (horizontal) p.box(mid, ry, fixed, len, .06, .08, black)
      else p.box(fixed, ry, mid, .08, .06, len, black)
    }
    // Piers every ~9m + clean vertical iron pickets
    const spans = Math.max(1, Math.round(len / 9))
    const step = len / spans
    for (let i = 0; i <= spans; i++) {
      const pos = from + i * step
      if (horizontal) {
        p.box(pos, 1.20, fixed, .75, 2.40, .55, plinth)
        p.box(pos, 2.46, fixed, .85, .12, .65, cap)
      } else {
        p.box(fixed, 1.20, pos, .55, 2.40, .75, plinth)
        p.box(fixed, 2.46, pos, .65, .12, .85, cap)
      }
      if (i < spans) {
        const picketCount = Math.max(2, Math.floor((step - .9) / 1.15))
        for (let k = 1; k < picketCount; k++) {
          const u = pos + .42 + (step - .84) * k / picketCount
          if (horizontal) p.box(u, 1.40, fixed, .05, 1.80, .05, black)
          else p.box(fixed, 1.40, u, .05, 1.80, .05, black)
        }
      }
    }
  }
  for (const [a, b] of fenceSegments(fence.west, fence.east, perimeterOpenings.south)) run(true, fence.z, a, b)
  for (const [a, b] of fenceSegments(fence.west, fence.east, perimeterOpenings.north)) run(true, -fence.z, a, b)
  for (const [a, b] of fenceSegments(-fence.z, fence.z, perimeterOpenings.east)) run(false, fence.east, a, b)
  for (const [a, b] of fenceSegments(-fence.z, fence.z, perimeterOpenings.west)) run(false, fence.west, a, b)
  // Stately stone gate-end piers framing the east G1 opening so the east fence terminates crisply.
  for (const ez of [-35, 18]) {
    p.box(fence.east, 1.4, ez, 1.1, 2.8, 1.1, '#9E9B94')
    p.box(fence.east, 2.88, ez, 1.24, .16, 1.24, cap)
  }
}

const sportsBounds:Rect[] = sports.map(({ x, z, w, d }) => bounds(x, z, w, d))
const bayBounds:Rect = [bay.west, bay.east, -bay.halfDepth, bay.halfDepth]

function riverChannelCuts():Rect[] {
  const cuts:Rect[] = []
  for (let z = -368; z < 368; z += 10) {
    const x0 = riverX(z), x1 = riverX(z + 10)
    cuts.push([Math.min(x0, x1) - halfRiver - .6, Math.max(x0, x1) + halfRiver + .6, z, z + 10])
  }
  return cuts
}

function pavingNetwork(g:Batch, p:Batch) {
  const [south, axis, west, north, , drive] = roads
  const left = west.east_m!, right = 314, top = -north.north_m!, bottom = -south.north_m!
  const streets:Rect[] = [], plazaPads:Rect[] = [], brickPads:Rect[] = [], courtAsphalt:Rect[] = []
  const lanes:{ rect:Rect, horizontal:boolean, axis:number, start:number, end:number, width:number, kind:RoadKind }[] = []

  function road(horizontal:boolean, pos:number, start:number, end:number, width:number, name = '', kind:RoadKind = 'branch', walk = 2.4) {
    const rect:Rect = horizontal
      ? [start, end, pos - width / 2, pos + width / 2]
      : [pos - width / 2, pos + width / 2, start, end]
    streets.push(rect)
    lanes.push({ rect, horizontal, axis: pos, start, end, width, kind })
    const [l, r, n, s] = rect
    if (walk > 0) brickPads.push(horizontal ? [l, r, n - walk, s + walk] : [l - walk, r + walk, n, s])
    if (name) {
      const x = horizontal ? start + (end - start) * .78 : l - 1.2
      const z = horizontal ? n - 1.2 : start + (end - start) * .83
      p.box(x, 1.48, z, .09, 2.8, .09, iron)
      p.sign(name, x, 2.68, z + .08, 3.6, .78, horizontal ? 0 : Math.PI / 2)
    }
  }
  const ew = (z:number, l:number, r:number, w:number, name = '', kind:RoadKind = 'branch', walk = 2.4) => road(true, z, l, r, w, name, kind, walk)
  const ns = (x:number, n:number, s:number, w:number, name = '', kind:RoadKind = 'branch', walk = 2.4) => road(false, x, n, s, w, name, kind, walk)

  // 1. Perimeter municipal roads (花柏路, 玉柏路, 水华路, 沪城环路).
  for (const s of sides) {
    ew(s * 352, -480, 480, 15, s < 0 ? '花柏路' : '玉柏路', 'municipal', 3.0)
    ns(s * 472, -360, 360, 16, s < 0 ? '水华路' : '沪城环路', 'municipal', 3.0)
  }

  // 2. Main campus loop roads (straight through G3 & G2, no bends or duplicate parallel lanes!).
  ns(left, -345, 345, west.width_m_est, '尚电环路（西）', 'main', 2.6)
  ns(right, -345, 345, 9, '尚电环路（东）', 'main', 2.6)
  ew(top, -352, right, 8.5, north.name, 'main', 2.4)
  ew(bottom, left, right, south.width_m_est, south.name, 'main', 2.6)
  ew(-drive.north_m!, -352, -58, drive.width_m_est, '动力大道', 'main', 2.6)

  // G1 vehicular approach ONLY east of East Ring Road (x=314..464); west of x=314 is pedestrian promenade!
  const gateZ = buildings.find(b => b.id === 'G1')!.z
  ew(gateZ, right, 464, 33, '', 'gate', 3.0)

  // 3. Clean branch & service roads (no highway stripes, crisp curbs).
  ew(-48.6, -104, 176, 8.5, '', 'branch', 2.0) // Crosses BR_MID_N and T-junctions cleanly into east N-S granite promenade!
  ns(-352, top, -drive.north_m!, 7.5, '', 'branch', 2.0) // West campus branch serving E3/E2
  ew(-148, right, 404, 6.5, '', 'branch', 2.0)
  ns(404, -230, -148, 6.5, '', 'branch', 2.0)
  ew(-230, right, 404, 6.5, '', 'branch', 2.0)
  ew(-245, 255, right, 6, '', 'branch', 2.0)
  ns(280, -345, -245, 6, '', 'branch', 2.0)

  // Dorm south lanes + BR_OVERPASS west bypass (closed corner at z=256.5, passes cleanly under red skybridge!).
  ew(260, left, 32, 7, '', 'branch', 2.2)
  ns(32, 256.5, 307, 6.5, '', 'branch', 2.0)
  ew(307, left, 32, 6, '', 'branch', 2.0)
  ew(260, 87, right, 7, '', 'branch', 2.2)
  ns(103, bottom, 307, 6, '春华路', 'branch', 2.2)
  ew(307, 103, right, 6, '', 'branch', 2.0)
  // D2 east service driveway cleanly terminating at D2 east square edge (u_02).
  ew(245, -240, left, 6.5, '', 'branch', 2.0)
  ns(-240, 245, 278, 6.5, '', 'branch', 2.0)

  // 4. Granite plazas (plazaMesh, #B4AFA6).
  const plazaAdd = (...rect:Rect) => plazaPads.push(rect)
  plazaAdd(-45, 62, -42, 42)                              // A0 surround & dry 20.5m east granite plaza
  plazaAdd(176, 309, -24, 18)                             // East Ceremonial Promenade Plaza (flush with bay.east=176)
  plazaAdd(176, 184, -55, -18)                            // BR_MID_N east N-S granite promenade T-junction -> East Plaza
  plazaAdd(-24, 0, 30, 176.9)                             // A2-A3 central axis
  plazaAdd(-28.5, 1.5, 60, 142)                           // A2-A3 mid court plaza
  plazaAdd(-33.8, -28.5, 83.2, 111.2)                     // A2 east 1F courtyard colonnade paving & piers
  plazaAdd(1.5, 6.8, 83.2, 111.2)                         // A3 west 1F courtyard colonnade paving & piers
  plazaAdd(-52, 25, 122, 135)                             // Wide 72m south arcade & apron plaza
  plazaAdd(-24, 0, 182, 258)                              // C10 west canteen plaza
  plazaAdd(-102, -92.4, 182, 256)                         // C1-C2 central avenue
  plazaAdd(219, 231, 182, 256)                            // C8-C9 central avenue
  plazaAdd(156, 234, 34, 86)                              // B4 sculpted riverside plaza
  plazaAdd(156, 176, 16, 36)                              // B4 north promenade link
  plazaAdd(212, 234, 34, 110)                             // B4-B3 shared plaza
  plazaAdd(66, 97, 87, 93)                                // A3 -> BR_ARCH west riverside approach walk
  plazaAdd(122, 164, 87, 93)                              // BR_ARCH east landing walk
  plazaAdd(158, 164, 82, 93)                              // BR_ARCH -> B4 south link
  plazaAdd(-322, -238, 248, 306)                          // D2 unified square
  plazaAdd(-189, -104, -59, -40)                          // P3_TECH 20m under-bridge forecourt
  plazaAdd(-28, 2, -145, -88)                             // A6 striped forecourt
  plazaAdd(-13.5 - 9, -13.5 + 9, -225, -40)               // North central axis walk
  plazaAdd(-109, -99, -178.2, 171)                        // A1-A2 corridor base
  plazaAdd(-110, -84, 139, 165)                           // P02 plaza square
  plazaAdd(-26, -1, 139, 165)                             // P04 plaza square
  plazaAdd(430, 464, -30, 14)                             // G1 east forecourt
  plazaAdd(302, 326, 330, 346)                            // G2 gate apron
  plazaAdd(-205, -180, 330, 346)                          // G3 gate apron

  // 5. B1 & B2 inner fire-lane asphalt courtyards + north/south ecological parking lots + East Ring driveways!
  courtAsphalt.push([340, 372, -85, -51], [340, 372, 35, 69])
  courtAsphalt.push([328, 392, -132, -104], [328, 392, 86, 114])
  courtAsphalt.push([318, 330, -122, -114], [318, 330, 96, 104])

  // 6. Per-wing brick aprons (frees all 14 courtyard gardens!) + walkways + stair landing pads.
  const brickAdd = (...rect:Rect) => brickPads.push(rect)
  for (const b of buildings) {
    if (b.id === 'D3' || b.id === 'B4' || b.id === 'AIR_DOME' || b.id === 'A8' || b.id === 'C10' || /^G[123]$/.test(b.id)) continue
    for (const w of wings(b)) brickPads.push(bounds(b.x + w.x, b.z + w.z, w.w, w.d, 2.6))
  }
  // A8 riverside apron strictly clipped west of river bank!
  brickAdd(81, 146, -141, -90)
  brickPads.push(bounds(gymAnnex.x, gymAnnex.z, gymAnnex.w, gymAnnex.d, 2.4))
  // Courtyard garden cross-walks (preserving lawn quadrants inside each courtyard!).
  brickAdd(-149, -145, 72, 122); brickAdd(-178, -116, 95.5, 98.5) // A1 garden cross
  brickAdd(-62, -59, 72, 122); brickAdd(-91, -28, 95.5, 98.5)     // A2 garden cross
  brickAdd(32, 35, 72, 122); brickAdd(2, 65, 95.5, 98.5)          // A3 garden cross
  brickAdd(-62, -59, -142, -90); brickAdd(-90, -28, -118, -114)   // A6 garden cross
  brickAdd(33, 37, -142, -90); brickAdd(4, 66, -118, -114)        // A7 garden cross
  brickAdd(-150, -44, 219.5, 223.5)                                // C1-C2 east-west garden link
  brickAdd(174, 274, 217, 221)                                     // C8-C9 east-west garden link
  brickAdd(232, 290, 78, 82)                                       // B3 south courtyard walk
  brickAdd(328, 384, -195, -191)                                   // B5 courtyard walk
  // Flanking bike-parking strips along C1-C2 north entrance.
  brickAdd(-105.5, -102, 182, 252); brickAdd(-92.4, -88.9, 182, 252)
  // BR_OVERPASS west & east staircase paved landing pads (zero stairs on grass!).
  brickAdd(33, 45, 264, 282)
  brickAdd(81, 100, 242, 268)
  // Sports zone walkways (D3 stand rear, basketball/air-dome/tennis connectors).
  brickAdd(-318, -304, 88, 200)
  brickAdd(-316, -294, 86, 92); brickAdd(-316, -294, 198, 204)
  brickAdd(-219, -196, -113, -107)   // AIR_DOME east connector to West Ring
  brickAdd(-251, -245, -72, -54)     // AIR_DOME south connector to Basketball
  brickAdd(-219, -196, -225, -219)   // TENNIS east connector to West Ring
  brickAdd(-248, -242, -197, -178.2) // TENNIS south connector to North Ring
  // Farm west brick sidewalk (u_21) + C10 south bike shelter brick pad + P3_DORM_NORTH linked to north axis + bridge abutment pads.
  brickAdd(322, 326, 114, 256)
  brickAdd(-19, 38.05, 249.5, 256.5)
  brickAdd(-6, 92, -236, -228); brickAdd(46, 54, -236, -178.2)
  brickAdd(-370, -352, 18, 36); brickAdd(-361, -352, -96, -76)
  brickAdd(axis.east_m! - 4, axis.east_m! + 4, -248, -224)
  // Flush bridge abutment pads (matched to deck width so no rectangular "brick ears" jut into riverside grass).
  for (const b of bridges) {
    if (b.id === 'BR_OVERPASS') continue
    const halfW = b.arch ? b.width / 2 + .7 : b.width / 2 - .5
    brickAdd(b.west - 2.5, b.west + .5, b.z - halfW, b.z + halfW)
    brickAdd(b.east - .5, b.east + 2.5, b.z - halfW, b.z + halfW)
  }

  // 7. Compute clean non-overlapping cuts for roads, markings, curbs, and paving layers.
  const buildingCuts = buildings.flatMap(({ id, x, z, w, d }):Rect[] => {
    if (id === 'P3_TECH') return [bounds(x, z - (d / 4 + 5), w, d / 2 - 10), bounds(x, z + (d / 4 + 5), w, d / 2 - 10)]
    return id === 'D3' || /^G[123]$/.test(id) ? [] : [bounds(x, z, w, d)]
  })
  const riverCuts = riverChannelCuts()
  const decks:Rect[] = [
    ...bridges.map(({ west: bw, east: be, z, width }):Rect => [bw, be, z - width / 2 - .5, z + width / 2 + .5]),
    ...([-352, 352].map((z):Rect => [riverX(z) - 22, riverX(z) + 22, z - 10, z + 10]))
  ]
  const roadCuts:Rect[] = [...buildingCuts, ...sportsBounds, ...riverCuts, ...decks, bayBounds]

  // 8. Road markings (municipal / main loops only) & granite curbs along vehicular edges.
  const gateOpenings:Rect[] = [
    [454, 476, -26, 10],         // G1 driveway
    [306, 322, 336, 358],        // G2 driveway
    [-201, -186, 336, 358],      // G3 driveway
  ]
  for (const { horizontal, axis: pos, start, end, width, kind } of lanes) {
    const crossings = lanes.filter(l => l.horizontal !== horizontal).map(l => l.rect)
    const markClear = [...roadCuts, ...crossings].map(([l, r, n, s]):Rect => [l - .2, r + .2, n - .2, s + .2])
    const curbClear = [...roadCuts, ...crossings, ...gateOpenings].map(([l, r, n, s]):Rect => [l - .15, r + .15, n - .15, s + .15])

    function stripe(offset:number, from:number, to:number, size:number, color:string) {
      if (to <= from) return
      const along = (from + to) / 2, length = to - from
      const mark = horizontal ? bounds(along, pos + offset, length, size) : bounds(pos + offset, along, size, length)
      for (const [l, r, n, s] of markClear.reduce(subtract, [mark])) {
        g.box((l + r) / 2, .036, (n + s) / 2, r - l, .004, s - n, color)
      }
    }
    // Granite curbs along both sides of road (0.18m wide, y=0.055 h=0.07 -> top +0.09).
    if (kind !== 'gate') {
      for (const s of sides) {
        const edge = pos + s * (width / 2 + .09)
        const curbRect = horizontal ? bounds((start + end) / 2, edge, end - start, .18) : bounds(edge, (start + end) / 2, .18, end - start)
        for (const [l, r, n, s2] of curbClear.reduce(subtract, [curbRect])) {
          g.box((l + r) / 2, .055, (n + s2) / 2, r - l, .07, s2 - n, curbColor)
        }
      }
    }
    if (kind === 'municipal') {
      for (const s of sides) {
        stripe(s * (width / 2 - .4), start + .2, end - .2, .14, white)
        stripe(s * .18, start + .2, end - .2, .11, '#DFB73E') // Double yellow center
        for (let t = start + 6; t < end - 3; t += 9) stripe(s * (width / 4), t - 2, t + 2, .11, white)
      }
    } else if (kind === 'main') {
      // Campus main loops: muted yellow dashed center + curb-side no-parking yellow line (u_01/u_02/u_08).
      for (const s of sides) stripe(s * (width / 2 - .28), start + .2, end - .2, .11, '#CFAF48')
      for (let t = start + 5; t < end - 2; t += 8) stripe(0, t - 1.8, t + 1.8, .12, '#D4B44E')
    }
  }
  // White pedestrian zebra crosswalks at G1, G2, G3 (shifted cleanly clear of gates onto municipal approach!).
  for (let i = -4; i <= 4; i++) g.box(462.5, .037, gateZ + i * 1.1, 3.2, .005, .45, white)
  for (let i = -4; i <= 4; i++) g.box(314 + i * .95, .037, 345.0, .42, .005, 3.0, white)
  for (let i = -4; i <= 4; i++) g.box(-193.5 + i * .95, .037, 345.0, .42, .005, 3.0, white)

  // 9. Build strictly non-overlapping ground meshes (all mutually subtracted!).
  const reliefLawn:Rect = [-54, -38, 40, 52]
  const streetMesh = pavingMesh(streets, .03, groundMat({
    color: asphalt, map: texture('asphalt'), roughness: .93, metalness: 0, envMapIntensity: .14
  }, 1), metres.asphalt, roadCuts)
  streetMesh.name = 'streets'

  const baseCuts:Rect[] = [...streets, ...sportsBounds, ...riverCuts, ...decks, bayBounds, reliefLawn]
  const plazaMat = groundMat({
    color: plazaColor, map: texture('plazaStone'), roughness: .90, metalness: 0, envMapIntensity: .22
  }, 1)
  const plazaMesh = pavingMesh(plazaPads, .08, plazaMat, metres.plazaStone, baseCuts)
  plazaMesh.name = 'plazas'

  // Continuous diagonal NE east-bank granite promenade linking BR_MID_N T-junction (z=-55) north to North Ring sidewalk (z=-171.55).
  const northBankVerts:number[] = [], northBankClear:Rect[] = []
  const nbOff = 27.8, nbHalfW = 2.5
  for (let z0 = -171.55; z0 < -55; z0 += 6) {
    const z1 = Math.min(-55, z0 + 6)
    const x0 = riverX(z0) + nbOff, x1 = riverX(z1) + nbOff
    northBankVerts.push(
      x0 - nbHalfW, .08, z0, x1 - nbHalfW, .08, z1, x0 + nbHalfW, .08, z0,
      x0 + nbHalfW, .08, z0, x1 - nbHalfW, .08, z1, x1 + nbHalfW, .08, z1
    )
    northBankClear.push([Math.min(x0, x1) - nbHalfW - .6, Math.max(x0, x1) + nbHalfW + .6, z0, z1])
  }
  const northBankWalk = groundMesh(northBankVerts, plazaMat, metres.plazaStone)
  northBankWalk.name = 'northEastBankPromenade'

  const courtMesh = pavingMesh(courtAsphalt, .08, groundMat({
    color: '#585D63', map: texture('asphalt'), roughness: .93, metalness: 0, envMapIntensity: .14
  }, 1), metres.asphalt, [...baseCuts, ...plazaPads])
  courtMesh.name = 'courtyardAsphalt'

  const brickMat = groundMat({
    color: brickColor, map: texture('brickPaver'), roughness: .94, metalness: 0, envMapIntensity: .16
  }, 1)
  const brickMesh = pavingMesh(brickPads, .08, brickMat, metres.brickPaver, [...baseCuts, ...plazaPads, ...northBankClear, ...courtAsphalt])
  brickMesh.name = 'sidewalks'

  // Exact trapezoidal brick apron hugging C10's diagonal east riverside facade (+2.0m uniform margin, zero grass jutting!).
  const c10Apron = groundMesh([
    0, .08, 190.85,  0, .08, 249.5,  54.8, .08, 190.85,
    54.8, .08, 190.85,  0, .08, 249.5,  38.05, .08, 249.5
  ], brickMat, metres.brickPaver)
  c10Apron.name = 'c10DiagonalApron'

  // Keep trees & hedges cleanly off both coral park ribbons too!
  const coralClear:Rect[] = [
    [131, 149, 93, 152], [125, 141, 150, 170],
    [210, 307, -150.5, -145.5], [244, 300, -166, -130]
  ]
  g.group.add(streetMesh, plazaMesh, northBankWalk, courtMesh, brickMesh, c10Apron, airDomeApron())
  return [...streets, ...plazaPads, ...northBankClear, ...coralClear, ...courtAsphalt, ...brickPads]
}

const evergreen = ['#2D4B2B', '#3D5E35', '#4F713F'] as const
const olive = ['#364D33', '#4A6040', '#60744D'] as const
const ginkgo = ['#6A723C', '#C49433', '#DFB247'] as const
const redwood = ['#5F4734', '#84553B', '#A36B46'] as const
type Palette = readonly [string, string, string]
type PlantingClearance = (x:number, z:number, radius:number) => boolean

function plant(p:Batch, x:number, z:number, height:number, width:number, colors:Palette, angle:number) {
  const dx = width * .23 * Math.cos(angle), dz = width * .23 * Math.sin(angle)
  const trunk = .045 * height
  p.box(x, height * .28, z, trunk, height * .56, trunk, '#5A4636')
  p.add('crown', x, height * .79, z, width * .77, height * .42, width * .79, colors[2], angle)
  p.add('crown', x + dx, height * .59, z + dz, width * .66, height * .38, width * .64, colors[0], angle)
  p.add('rock', x - dx, height * .68, z - dz, width * .68, height * .41, width * .66, colors[1], angle + 1)
}

function plantingClearance(pavingAreas:Rect[]):PlantingClearance {
  // Per-wing building exclusion so trees CAN grow naturally inside liberated courtyard gardens!
  const wingRects = buildings.flatMap(b =>
    b.id === 'D3' || b.id === 'AIR_DOME' || b.id === 'B4' || /^G[123]$/.test(b.id)
      ? [bounds(b.x, b.z, b.w, b.d, 3.2)]
      : wings(b).map(w => bounds(b.x + w.x, b.z + w.z, w.w, w.d, 3.0))
  )
  const protectedAreas:Rect[] = [
    bounds(-9.825, 242.25, 16.95, 15, 2.5),
    ...wingRects, ...sportsBounds, ...pavingAreas, bayBounds,
    bounds(gymAnnex.x, gymAnnex.z, gymAnnex.w, gymAnnex.d, 3.5),
    bounds(-301.4, 144.5, 19, 99), bounds(-46, 43, 17, 15),
    [331, 434, 111, 254],
    ...bridges.map(({ west, east, z, width }):Rect => [west - 4, east + 4, z - width / 2 - 2, z + width / 2 + 2]),
    ...[route[1], route[3]].map(({ x }) => bounds(x, 152, 26, 26))
  ]
  return (x, z, radius) => {
    if (x < fence.west + 3 + radius || x > fence.east - 3 - radius || Math.abs(z) > fence.z - 3 - radius) return false
    if (reach(z - radius, z + radius).some(([centre]) => Math.abs(x - centre) < 19 + radius)) return false
    if (protectedAreas.some(rect => contains(rect, x, z, radius))) return false
    return !route.slice(1).some((b, i) => {
      const a = route[i], dx = b.x - a.x, dz = b.z - a.z
      const t = T.MathUtils.clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0, 1)
      return Math.hypot(x - a.x - t * dx, z - a.z - t * dz) < 3 + radius
    })
  }
}

function hedges(p:Batch, clear:PlantingClearance) {
  const random = seededRandom(531)
  function hedge(x:number, z:number, a:number, b:number) {
    const length = Math.hypot(a - x, b - z), count = Math.ceil(length / 1.1)
    const step = length / count, angle = Math.atan2(z - b, a - x)
    const radius = Math.hypot(step / 2, .425)
    for (let i = 0; i < count; i++) {
      const t = (i + .5) / count, u = x + (a - x) * t, v = z + (b - z) * t
      if (!clear(u, v, radius)) continue
      p.add('rock', u, .29, v, step * 1.16, .65, .85, i % 3 ? '#35542F' : '#426337', angle)
      if (random() < .24 && clear(u, v, .85)) p.add('crown', u, .34, v, 1.32, .68, 1.24, '#426337', angle)
    }
  }
  for (const [x, z, a, b] of [
    [-46, -33, -46, 26], [-38, -60, -27, -60], [4, -60, 31, -60], [-36, 44, -27, 44], [46, 31, 46, 57],
    [-82, 129, -54, 129], [27, 129, 56, 129], [-80, 166, -72, 166], [-41, 166, -32, 166],
    [188, -27, 298, -27], [188, 21, 298, 21],
    [166, 94, 207, 94], [228, 30, 272, 30], [298, 45, 298, 98],
    [230, 116, 282, 116], [-177, 167, -117, 167], [-100, 167, -75, 167],
    [117, 167, 125.5, 167], [134.5, 167, 201, 167], [237, 167, 296, 167], [327.5, 118, 327.5, 250]
  ]) hedge(x, z, a, b)
  for (const s of sides) for (const from of [-316, -274, -230, -157, -114, -82, 26, 76, 120, 196, 278, 315]) {
    const to = from + 22
    hedge(riverX(from) + s * 22, from, riverX(to) + s * 22, to)
  }
}

function groves(p:Batch, clear:PlantingClearance, occupied:{ x:number, z:number }[]) {
  const random = seededRandom(2026)
  const zones:Rect[] = [
    [-450, -332, 68, 307], [-350, -305, -263, 245], [-298, -210, -332, -252],
    [-174, -111, -300, -145], [-93, 65, -201, -155],
    [-96, -50, -37, 27], [-89, 64, 129, 169], [222, 302, -168, -132], [282, 304, -132, -34], // NE sunny lawn framed on N & E edges!
    [223, 304, 116, 165], [140, 220, 116, 165],
    [251, 399, -332, -248], [329, 445, -142, -133], [386, 448, 22, 82],
    [117, 301, 185, 249], [120, 300, 267, 334], [-178, 28, 265, 334],
    [158, 253, -322, -169], [396, 450, 173, 332],
    // Courtyard garden groves (C1/C2, C8/C9, A1/A2/A3, B3 south court).
    [-150, -108, 208, 234], [-86, -42, 208, 234], [176, 214, 206, 234], [236, 274, 206, 234],
    [-162, -132, 84, 110], [-74, -46, 84, 110], [20, 48, 84, 110], [236, 274, 82, 98]
  ]
  const bankSites = [-308, -268, -218, -150, -91, 30, 127, 157, 200, 230, 289, 321]
  for (const z of bankSites) for (const s of sides) {
    const x = riverX(z) + s * 28
    zones.push(bounds(x, z, 15, 20))
  }
  let planted = 0
  for (let round = 0; round < 18 && planted < 240; round++) {
    for (const [l, r, n, s] of zones) {
      const remaining = 240 - planted
      if (remaining === 0) return
      const count = remaining <= 6 ? remaining : Math.min(3 + Math.floor(random() * 4), remaining - 3)
      const cx = l + (r - l) * random(), cz = n + (s - n) * random()
      const cluster:{ x:number, z:number, h:number, w:number, angle:number, colors:Palette }[] = []
      for (let attempt = 0; attempt < 35 && cluster.length < count; attempt++) {
        const bearing = random() * tau, distance = 8.5 * Math.sqrt(random())
        const x = cx + distance * Math.cos(bearing), z = cz + distance * Math.sin(bearing)
        const h = 4.5 + random() * 4, w = h * (.45 + random() * .14)
        if (!clear(x, z, w * .6) || occupied.some(t => Math.hypot(t.x - x, t.z - z) < 4.1) ||
            cluster.some(t => Math.hypot(t.x - x, t.z - z) < 3.5)) continue
        const species = random()
        const colors = species < .56 ? evergreen : species < .82 ? olive : species < .94 ? ginkgo : redwood
        cluster.push({ x, z, h, w, angle: random() * tau, colors })
      }
      if (cluster.length !== count) continue
      for (const { x, z, h, w, angle, colors } of cluster) plant(p, x, z, h, w, colors, angle)
      occupied.push(...cluster)
      planted += count
    }
  }
}

function windTurbine() {
  const turbine = new T.Group()
  turbine.position.set(-338, 0, -175)
  turbine.rotation.y = .65
  const paint = new T.MeshLambertMaterial({ color: '#fafcff' })
  const tower = new T.Mesh(new T.CylinderGeometry(.88, 1.85, 58, 12), paint)
  tower.position.y = 29
  const nacelle = new T.Mesh(new T.BoxGeometry(3.2, 3.1, 7), paint)
  nacelle.position.set(0, 58, -.5)
  const rotor = new T.Mesh(new T.SphereGeometry(1.85, 10, 6), paint)
  rotor.name = 'wind_rotor'
  rotor.position.set(0, 58, 3.7)
  const outline = new T.Shape()
  outline.moveTo(-.5, 0)
  outline.lineTo(-1.35, 5)
  outline.lineTo(.25, 23)
  outline.lineTo(.68, 23)
  outline.lineTo(1, 6)
  outline.lineTo(.5, 0)
  const blade = new T.ExtrudeGeometry(outline, { depth: .34, bevelEnabled: false })
  for (let i = 0; i < 3; i++) {
    const wing = new T.Mesh(blade, paint)
    wing.rotation.z = tau * i / 3
    rotor.add(wing)
  }
  turbine.add(tower, nacelle, rotor)
  return turbine
}

export function landscape() {
  const g = new Batch(), p = new Batch(), lights = new Batch()
  const left = roads[2].east_m!, right = 314, top = -roads[3].north_m!, bottom = -roads[0].north_m!
  g.group.add(campusLawn(), urbanSurround())
  p.group.add(windTurbine())
  const clear = plantingClearance(pavingNetwork(g, p))
  gateDrive(g)
  eastPlaza(g, p)
  // Subtle paving border lines along P01-P06 route.
  for (const s of sides) {
    g.box(-97.2 + s * 4.8, .085, 214, .28, .005, 64, '#8A8D87')
    g.box(-13.5 + s * 7.8, .085, 102, .28, .005, 140, '#8A8D87')
  }
  plaza(p, lights, route[1].x, false)
  plaza(p, lights, route[3].x, true)
  for (const s of sides) {
    const { x, z } = route[3]
    for (const offset of [3, 5, 7]) p.disk(x + s * offset, .38, z - 6.4, .4, .6, .4, '#B8B6B0')
    for (const dz of [7, 12]) lamp(p, lights, x + s * 8.5, z - dz)
  }
  waterways(g, p, lights)
  riverside(p)
  pavingDetails(g, p, lights)
  farm(g, p)
  const rings = new Batch()
  sportsGrounds(g, p, rings)
  cycleParking(p, rings)
  perimeterFence(p)
  p.group.add(finishBatch(rings, '轮圈与篮圈', new T.MeshLambertMaterial(), new T.TorusGeometry(.44, .055, 4, 12)))

  const occupied:{ x:number, z:number }[] = []
  let index = 0
  function avenueTree(x:number, z:number, isLamp = false) {
    const size = 4.35 + Math.sin(++index * 1.7) * .55
    if (!clear(x, z, isLamp ? .2 : size * .6)) return
    occupied.push({ x, z })
    if (isLamp) return lamp(p, lights, x, z)
    const colors = Math.abs(z - bottom) < 12 || (x > 180 && Math.abs(z + 6) < 28) ? ginkgo : evergreen
    plant(p, x, z, 6.8 + Math.sin(index * 1.7) * .8, size, colors, index * 2.4)
  }
  for (const s of sides) {
    for (let i = 0; i < 48; i++) {
      const x = left + 8 + i * 10.2
      for (const z of [bottom + s * 10.5, top + s * 10.5]) avenueTree(x, z, i % 5 === 2)
      if (x > 186 && x < 304) avenueTree(x, -3 + s * 22.5, i % 5 === 2)
    }
    for (let i = 0; i < 32; i++) {
      for (const x of [left + s * 10.5, right + s * 10.5]) avenueTree(x, -163 + i * 10.5, i % 5 === 1)
    }
    for (let i = 0; i < 8; i++) avenueTree(-104 + s * 11.5, 76 + i * 9)
  }
  // Tidy single-row tree allee framing the west edge of the NE sunny lawn & east bank promenade (v1_t275 / v2_t080).
  for (const z of [-50, -42.5, -35, -27.5]) avenueTree(187.5, z)
  for (let z = -164; z <= -64; z += 11) avenueTree(riverX(z) + 35.8, z)
  hedges(p, clear)
  groves(p, clear, occupied)
  p.group.add(finishBatch(lights, '灯带', new T.MeshBasicMaterial()))
  return [g.finish('路网与冬涟河', false), p.finish('绿化、灯具与护栏')]
}
