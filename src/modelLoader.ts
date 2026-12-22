import { BufferAttribute, type BufferGeometry, Group, Mesh, MeshStandardMaterial } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { blockModel } from './buildings.ts'
import { buildings } from './layout.ts'
import { texture } from './textures.ts'

const stoneBuildings = new Set(['A0','G1','D2','AIR_DOME'])

// mesh.mjs bakes dimensions into local positions in metres and splits hard edges.
// Project each face onto its dominant plane, keeping vertical courses level.
function projectUV(geometry: BufferGeometry) {
  const position = geometry.getAttribute('position'), normal = geometry.getAttribute('normal')
  const uv = new BufferAttribute(new Float32Array(position.count * 2), 2)
  for (let i = 0; i < position.count; i++) {
    const nx = Math.abs(normal.getX(i)), ny = Math.abs(normal.getY(i)), nz = Math.abs(normal.getZ(i))
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
    if (ny >= nx && ny >= nz) uv.setXY(i, x, z)
    else uv.setXY(i, nx > nz ? z : x, y)
  }
  geometry.setAttribute('uv', uv)
}

// Manifest entries map building IDs to local filenames, e.g. {"A2":"A2.glb"}.
// Each asset uses metres and a local origin at the footprint centre at grade.
export async function loadBuildings(parent: Group) {
  const loader = new GLTFLoader()
  let models: Record<string, string> = {}
  try {
    const response = await fetch('/models/manifest.json')
    if (response.ok) models = (await response.json()).models ?? {}
  } catch (error) {
    console.warn('模型清单读取失败，使用白模', error)
  }
  await Promise.all(buildings.map(async b => {
    let model: Group | undefined
    const file = models[b.id]
    if (file) {
      try {
        model = (await loader.loadAsync(file.startsWith('/') ? file : '/models/'+file)).scene
        model.traverse(node => {
          if (!(node instanceof Mesh)) return
          if (!node.geometry.hasAttribute('normal')) node.geometry.computeVertexNormals()
          node.castShadow = node.receiveShadow = true
          const mat = node.material
          if (!(mat instanceof MeshStandardMaterial) || mat.map || mat.emissive.r || mat.emissive.g || mat.emissive.b) return
          if (mat.roughness < .35 || mat.transparent || /glass|clear/i.test(mat.name)) {
            mat.setValues({ roughness: .14, metalness: .22, envMapIntensity: 1.15 })
          } else {
            if (!node.geometry.hasAttribute('uv')) projectUV(node.geometry)
            mat.setValues({
              map: texture(stoneBuildings.has(b.id) ? 'stoneGrid' : 'brickWall'),
              roughness: b.id === 'AIR_DOME' ? .72 : .86, metalness: .02, envMapIntensity: .45
            })
          }
        })
      } catch (error) {
        console.warn(b.id, '模型加载失败，使用白模', error)
      }
    }
    model ??= blockModel(b)
    model.name = b.id
    model.position.set(b.x, 0, b.z)
    parent.add(model)
  }))
}
