import * as T from 'three'

const shapes = {
  box:new T.BoxGeometry(),
  round:new T.CylinderGeometry(.5,.5,1,32),
  crown:new T.IcosahedronGeometry(.5,1),
  rock:new T.DodecahedronGeometry(.5)
}
type Shape = keyof typeof shapes
const surface = new T.MeshStandardMaterial({roughness:.86,metalness:.03,envMapIntensity:.45})
const dummy = new T.Object3D()

// Batch by geometry within each replaceable building or landscape sector.
export class Batch {
  group = new T.Group()
  parts = new Map<Shape, {matrix:T.Matrix4,color:T.Color}[]>()
  add(shape:Shape,x:number,y:number,z:number,w:number,h:number,d:number,color:string,ry=0,rz=0,rx=0) {
    dummy.position.set(x,y,z)
    dummy.rotation.set(rx,ry,rz,'YXZ')
    dummy.scale.set(w,h,d)
    dummy.updateMatrix()
    if(!this.parts.has(shape)) this.parts.set(shape,[])
    this.parts.get(shape)!.push({matrix:dummy.matrix.clone(),color:new T.Color(color)})
  }
  box(x:number,y:number,z:number,w:number,h:number,d:number,color:string,ry=0,rz=0,rx=0) {
    this.add('box',x,y,z,w,h,d,color,ry,rz,rx)
  }
  disk(x:number,y:number,z:number,w:number,h:number,d:number,color:string) {
    this.add('round',x,y,z,w,h,d,color)
  }
  line(x:number,z:number,a:number,b:number,y:number,w:number,h:number,color:string) {
    this.box((x+a)/2,y,(z+b)/2,Math.hypot(a-x,b-z),h,w,color,Math.atan2(z-b,a-x))
  }
  sign(text:string,x:number,y:number,z:number,w:number,h:number,angle=0,bg='#24535c',ink='#fff8de') {
    const canvas=document.createElement('canvas')
    const vertical=h>w
    canvas.width=vertical?Math.round(1024*w/h):1024
    canvas.height=vertical?1024:Math.round(1024*h/w)
    const ctx=canvas.getContext('2d')!
    ctx.fillStyle=bg
    ctx.fillRect(0,0,canvas.width,canvas.height)
    ctx.fillStyle=ink
    const pitch=vertical?canvas.height/(text.length+1):canvas.height
    ctx.font='bold '+Math.round(pitch*(vertical?.86:.68))+'px "Microsoft YaHei",sans-serif'
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    if(vertical) Array.from(text).forEach((c,i)=>ctx.fillText(c,canvas.width/2,(i+1)*pitch,canvas.width*.86))
    else ctx.fillText(text,512,canvas.height*.54,960)
    const map=new T.CanvasTexture(canvas)
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=4
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
    mesh.position.set(x,y,z)
    mesh.rotation.y=angle
    this.group.add(mesh)
  }
  finish(name:string,cast=true) {
    this.group.name=name
    for(const [kind,items] of this.parts) {
      const mesh=new T.InstancedMesh(shapes[kind],surface,items.length)
      items.forEach(({matrix,color},i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)})
      mesh.castShadow=cast
      mesh.receiveShadow=true
      this.group.add(mesh)
    }
    this.parts.clear()
    return this.group
  }
}
export const stone='#e1dfd4', glass='#486879', dark='#424f59', white='#f5f4e9'
export const east=Math.PI/2
