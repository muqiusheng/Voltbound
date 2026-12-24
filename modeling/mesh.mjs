import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Color, Vector3, Quaternion, Euler, Matrix4 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

// Export once, then reuse the actual indexed Sculta meshes for every building.
const cli = process.env.SCULTA || join(process.env.LOCALAPPDATA, 'sculta/bin/sculta.exe')
const temp = mkdtempSync(join(tmpdir(), 'rockfish-'))
const parts = {}
try {
  const file = join(temp, 'modules.glb')
  execFileSync(cli, ['eval','--scene','--pivot','origin','-o',file,'modeling/modules.sculta'])
  const {scene} = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(file)).buffer, '')
  for (const mesh of scene.children) parts[mesh.name] = mesh.geometry
} finally {
  rmSync(temp, {recursive:true})
}

const signs = new Map()
export function prepareSigns(labels) {
  const defs = Object.entries(labels).map(([key,label]) => {
    if(key==='C10') return {label,vertical:true,family:'STXingkai',bold:false,stroke:3,w:192,h:label.length*172}
    const brush = ['gate','motto','crown'].includes(key)
    return {label, family:brush?'STXingkai':'Microsoft YaHei', w:label.length*172, h:192,
      bold:!brush, stroke:brush?4:0}
  })
  const data = Buffer.from(JSON.stringify(defs)).toString('base64')
  const lines = execFileSync('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-File',
    'modeling/signs.ps1',data],{encoding:'ascii'}).trim().split(/\r?\n/)
  ;[...Object.keys(labels),'seal'].forEach((key,i)=>signs.set(key,Buffer.from(lines[i],'base64')))
}

const paints = new Map()
function paint(hex) {
  if (!paints.has(hex)) paints.set(hex,new Color(hex).toArray())
  return paints.get(hex)
}

export class Model {
  groups = new Map()
  batch(material) {
    if (!this.groups.has(material)) this.groups.set(material,{p:[],n:[],c:[],uv:[],i:[]})
    return this.groups.get(material)
  }
  part(name,x,y,z,color,ry=0,w=1,h=1,d=1,rx=0,rz=0,material='stone') {
    const g = parts[name], group = this.batch(material)
    const start = group.p.length/3
    const rotation = new Quaternion().setFromEuler(new Euler(rx,ry,rz,'YXZ'))
    const m = new Matrix4().compose(new Vector3(x,y,z),rotation,new Vector3(w,h,d))
    const v = new Vector3(), rgb = paint(color)
    for (let j=0;j<g.attributes.position.count;j++) {
      v.fromBufferAttribute(g.attributes.position,j).applyMatrix4(m)
      group.p.push(v.x,v.y,v.z)
      v.fromBufferAttribute(g.attributes.normal,j).applyQuaternion(rotation)
      group.n.push(v.x,v.y,v.z)
      group.c.push(...rgb)
    }
    for (const index of g.index.array) group.i.push(start+index)
  }
  box(x,y,z,w,h,d,color,ry=0,rx=0,rz=0,mat) {
    this.part('unit',x,y,z,color,ry,w,h,d,rx,rz,mat)
  }
  // Convex, counterclockwise from outside. Texture coordinates start at top left.
  panel(points,color,mat='stone') {
    const group=this.batch(mat), start=group.p.length/3
    const [a,b,c]=points.map(p=>new Vector3(...p))
    const normal=b.sub(a).cross(c.sub(a)).normalize().toArray()
    for (const p of points) {
      group.p.push(...p)
      group.n.push(...normal)
      group.c.push(...paint(color))
    }
    for(let j=2;j<points.length;j++) group.i.push(start,start+j-1,start+j)
    if(signs.has(mat)) group.uv.push(0,1,1,1,1,0,0,0)
  }
  // Local u runs to the viewer's right. r measures inwards from the outer edge.
  facade(angle,x,z) {
    const s=Math.sin(angle), c=Math.cos(angle)
    const pos=(u,y,r)=>[x+c*u-s*r,y,z-s*u-c*r]
    const box=(u,y,r,w,h,d,color,mat)=>this.box(...pos(u,y+h/2,r+d/2),w,h,d,color,angle,0,0,mat)
    const part=(name,u,y,r,color,w=1,h=1,d=1,mat)=>
      this.part(name,...pos(u,y,r),color,angle,w,h,d,0,0,mat)
    const sign=(name,u,y,r,w,h,color='#faf8ec')=>this.panel([
      pos(u-w/2,y,r),pos(u+w/2,y,r),pos(u+w/2,y+h,r),pos(u-w/2,y+h,r)
    ],color,name)
    return {box,part,sign,pos}
  }
  glb(id) {
    const primitives=[], chunks=[]
    const json={asset:{version:'2.0',generator:'Sculta + Rockfish'},scene:0,
      scenes:[{nodes:[0]}],nodes:[{mesh:0,name:id}],meshes:[{primitives}],
      materials:[],bufferViews:[],accessors:[],buffers:[]}
    let offset=0
    function view(buf) {
      const pad=(4-buf.length%4)%4
      const i=json.bufferViews.push({buffer:0,byteOffset:offset,byteLength:buf.length})-1
      chunks.push(buf,Buffer.alloc(pad))
      offset+=buf.length+pad
      return i
    }
    function attr(values,type,ArrayType=Float32Array) {
      const a=new ArrayType(values)
      const width=type==='SCALAR'?1:+type.at(-1)
      const item={bufferView:view(Buffer.from(a.buffer)),type,count:a.length/width,
        componentType:ArrayType===Float32Array?5126:ArrayType===Uint32Array?5125:5123}
      if (type==='VEC3') {
        item.min=[Infinity,Infinity,Infinity]
        item.max=[-Infinity,-Infinity,-Infinity]
        a.forEach((v,i)=>{
          item.min[i%3]=Math.min(item.min[i%3],v)
          item.max[i%3]=Math.max(item.max[i%3],v)
        })
      }
      return json.accessors.push(item)-1
    }
    for(const [name,{p,n,c,uv,i}] of this.groups) {
      const attributes={POSITION:attr(p,'VEC3'),NORMAL:attr(n,'VEC3'),COLOR_0:attr(c,'VEC3')}
      const glass=name==='glass'||name==='clear'
      const pbr={metallicFactor:glass?.18:0,roughnessFactor:glass?.24:.84}
      const mat={name,pbrMetallicRoughness:pbr}
      if(name==='clear') {
        pbr.baseColorFactor=[1,1,1,.64]
        mat.alphaMode='BLEND'
      }
      if(name==='seal'||name==='crown') mat.emissiveFactor=[.77,.89,1]
      if(name==='warm') mat.emissiveFactor=[.32,.18,.045]
      if(uv.length) {
        attributes.TEXCOORD_0=attr(uv,'VEC2')
        const source=(json.images??=[]).push({mimeType:'image/png',bufferView:view(signs.get(name))})-1
        pbr.baseColorTexture={index:(json.textures??=[]).push({source})-1}
        mat.alphaMode='MASK'
        mat.alphaCutoff=.32
      }
      primitives.push({attributes,indices:attr(i,'SCALAR',p.length/3>65535?Uint32Array:Uint16Array),
        material:json.materials.push(mat)-1})
    }
    json.buffers.push({byteLength:offset})
    const meta=Buffer.from(JSON.stringify(json))
    const size=Math.ceil(meta.length/4)*4
    const words=(...n)=>Buffer.from(new Uint32Array(n).buffer)
    return Buffer.concat([words(0x46546c67,2,28+size+offset,size,0x4e4f534a),meta,
      Buffer.alloc(size-meta.length,32),words(offset,0x004e4942),...chunks])
  }
}
