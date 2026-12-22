import { Group, Mesh } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { blockModel } from './buildings.ts'
import { buildings } from './layout.ts'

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
          // Keep the authored PBR materials, embedded maps and hard edges.
          if (!node.geometry.hasAttribute('normal')) node.geometry.computeVertexNormals()
          node.castShadow = node.receiveShadow = true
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
