import * as T from 'three'
import { Batch, stone, white } from './geometry.ts'
import { metres, texture } from './textures.ts'
import { collegeLink } from './footprints.ts'
import { bay, buildings, bridges, courtFences, gymAnnex, sports, deckHeight, halfRiver, pools, river, riverX, roads, route, upperWalk, bridgePiers, bridgeStairs, flight, type Bridge } from './layout.ts'

const asphalt='#484F58', paving='#cecfc7', iron='#27393e', blue='#4B7085'
const sides=[-1,1]
const tau=Math.PI*2

// Dedicated batches share one material (and optionally a lower-poly shape).
function finishBatch(batch:Batch,name:string,material:T.Material,shape?:T.BufferGeometry) {
  const group=batch.finish(name,false)
  for(const mesh of group.children) if(mesh instanceof T.InstancedMesh) {
    mesh.material=material
    if(shape) mesh.geometry=shape
  }
  return group
}

function track() {
  const {x,z,w,d}=buildings.find(b=>b.id==='D3')!
  // Surveyed envelope, 84.39 m straights and a 36.80 m measurement radius.
  const canvas=document.createElement('canvas')
  canvas.width=1024
  canvas.height=2048
  const c=canvas.getContext('2d')!
  c.translate(512,1024)
  c.scale(1024/w,2048/d)
  function oval(r:number) {
    c.beginPath()
    c.arc(0,-42.195,r,Math.PI,tau)
    c.arc(0,42.195,r,0,Math.PI)
    c.closePath()
  }
  oval(w/2)
  c.fillStyle='#9A4E40'
  c.fill()
  oval(36.5)
  c.fillStyle='#4D7A44'
  c.fill()
  c.strokeStyle=white
  c.lineWidth=.12
  for(let i=0;i<=7;i++) { oval(36.5+i*1.22); c.stroke() }
  c.strokeRect(-32,-50,64,100)
  c.strokeRect(-32,0,64,.02)
  c.beginPath()
  c.arc(0,0,9.15,0,tau)
  c.stroke()
  for (const s of sides) {
    c.strokeRect(-20,s*50,40,-s*16.5)
    c.strokeRect(-9,s*50,18,-s*5.5)
    c.strokeRect(s*36.5,42,s*8.54,.06)
  }
  return surface(canvas,x,z,w,d)
}

function surface(canvas:HTMLCanvasElement,x:number,z:number,w:number,d:number) {
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  const field=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshLambertMaterial({map,alphaTest:.5}))
  field.rotation.x=-Math.PI/2
  field.position.set(x,.035,z)
  field.receiveShadow=true
  return field
}

function courtSurface(tennis:boolean) {
  const {id,x,z,w,d}=sports[tennis?2:1]
  const canvas=document.createElement('canvas')
  canvas.width=2048
  canvas.height=1024
  const c=canvas.getContext('2d')!
  c.scale(canvas.width/w,canvas.height/d)
  c.fillStyle='#5A7D68'
  c.fillRect(0,0,w,d)
  c.strokeStyle='#ffffff'
  c.lineWidth=.085
  const courts=tennis?3:4
  for(let i=0;i<courts;i++) {
    c.save()
    c.translate((i+.5)*w/courts,d/2)
    const width=tennis?10.97:15, length=tennis?23.77:28
    c.fillStyle=tennis?'#436e89':'#58707D'
    c.fillRect(-width/2,-length/2,width,length)
    c.strokeRect(-width/2,-length/2,width,length)
    c.beginPath()
    c.moveTo(-width/2,0)
    c.lineTo(width/2,0)
    c.stroke()
    if(tennis) {
      c.strokeRect(-4.115,-length/2,8.23,length)
      c.strokeRect(-4.115,-6.4,8.23,12.8)
      c.strokeRect(0,-6.4,.01,12.8)
    } else {
      c.beginPath()
      c.arc(0,0,1.8,0,tau)
      c.stroke()
      for(const s of sides) {
        c.save()
        c.scale(1,s)
        c.fillStyle='#5A7D68'
        c.fillRect(-2.45,8.2,4.9,5.8)
        c.strokeRect(-2.45,8.2,4.9,5.8)
        c.beginPath()
        c.arc(0,8.2,1.8,0,tau)
        c.stroke()
        c.beginPath()
        c.moveTo(-6.6,14)
        c.lineTo(-6.6,11.01)
        c.arc(0,12.425,6.75,Math.PI+.211,tau-.211)
        c.lineTo(6.6,14)
        c.stroke()
        c.restore()
      }
    }
    c.restore()
  }
  const field=surface(canvas,x,z,w,d)
  field.name=id
  return field
}

function smallPitch() {
  const canvas=document.createElement('canvas')
  canvas.width=1024
  canvas.height=704
  const c=canvas.getContext('2d')!
  c.translate(512,352)
  c.scale(16,16)
  function oval(r:number) {
    c.beginPath()
    c.arc(10,0,r,-Math.PI/2,Math.PI/2)
    c.arc(-10,0,r,Math.PI/2,1.5*Math.PI)
    c.closePath()
  }
  oval(22)
  c.fillStyle='#9A4E40'
  c.fill()
  oval(17.6)
  c.fillStyle='#4D7A44'
  c.fill()
  c.strokeStyle=white
  c.lineWidth=.11
  for(let i=0;i<=4;i++) { oval(17.6+i*1.08); c.stroke() }
  c.strokeRect(-21,-12.5,42,25)
  c.strokeRect(0,-12.5,.01,25)
  c.beginPath()
  c.arc(0,0,4,0,tau)
  c.stroke()
  for(const s of sides) c.strokeRect(s*21,-6,-s*6,12)
  const small=surface(canvas,-248,-104,64,44)
  small.name='气膜北侧小足球场'
  return small
}

function sportsGrounds(g:Batch,p:Batch,rings:Batch) {
  g.group.add(track(),smallPitch(),courtSurface(false),courtSurface(true))
  const nets=new Batch(), black='#202b2c'
  for(const {x1,z1,x2,z2} of courtFences) {
    for(const y of [.12,2.76]) p.line(x1,z1,x2,z2,y,.075,.08,black)
    const count=Math.ceil(Math.hypot(x2-x1,z2-z1)/3.6)
    const dx=(x2-x1)/count,dz=(z2-z1)/count
    for(let i=0;i<=count;i++) {
      const x=x1+i*dx,z=z1+i*dz
      p.box(x,1.4,z,.085,2.8,.085,black)
      if(i<count) nets.line(x,z,x+dx,z+dz,1.43,.014,2.62,black)
    }
  }
  const basket=sports[1], tennis=sports[2]
  for(let i=0;i<4;i++) for(const s of sides) {
    const x=basket.x+(i-1.5)*20, z=basket.z+s*15
    p.box(x,1.68,z,.22,3.36,.22,iron)
    p.box(x,3.32,z-s*.98,.16,.17,2.05,iron)
    p.box(x,3.45,z-s*2.2,1.8,1.05,.09,white)
    p.box(x,3.32,z-s*2.26,.6,.45,.04,red)
    p.box(x,3.32,z-s*2.29,.52,.37,.03,white)
    rings.box(x,3.05,z-s*2.54,.48,.48,.25,red,0,0,Math.PI/2)
  }
  for(let i=-1;i<=1;i++) {
    const x=tennis.x+i*tennis.w/3,z=tennis.z
    for(const s of sides) p.box(x+s*6.4,.57,z,.09,1.14,.09,iron)
    for(let j=-2;j<2;j++) nets.box(x+(j+.5)*3.2,.52,z,3.2,.94,.018,iron)
    p.box(x,1,z,12.8,.06,.055,white)
  }
  // One repeating wire texture for every fence panel and tennis net.
  const tile=document.createElement('canvas')
  tile.width=tile.height=64
  const ctx=tile.getContext('2d')!
  ctx.strokeStyle='white'
  ctx.lineWidth=3
  ctx.moveTo(0,0); ctx.lineTo(64,64)
  ctx.moveTo(0,64); ctx.lineTo(64,0)
  ctx.stroke()
  const map=new T.CanvasTexture(tile)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.repeat.set(24,18)
  const wire=new T.MeshBasicMaterial({map,transparent:true,opacity:.72,depthWrite:false})
  p.group.add(finishBatch(nets,'运动场围网',wire))
  const {x,z,w,d,h}=gymAnnex
  p.box(x,h/2,z,w,h,d,'#aaa69d')
  p.box(x,h,z,w+.6,.32,d+.6,'#555c61')
  for(const s of sides) for(let i=-4;i<=4;i++) {
    p.box(x+s*w/2,2.25,z+i*3.6,.1,1.7,2.8,'#455967')
    p.box(x+s*(w/2+.05),2.25,z+i*3.6,.14,1.7,.09,steel)
  }
  p.box(x,1.62,z+d/2,4,3.24,.14,'#465861')
  p.box(x,3.45,z+d/2+.7,5,.2,1.6,white)
}

function archRibs(group:T.Group,b:Bridge,count:number) {
  // Follow the walkable deck on top, with a single narrower opening underneath.
  const profile=new T.Shape()
  profile.moveTo(b.west,0)
  for(let i=0;i<=count;i++) {
    const x=b.west+(b.east-b.west)*i/count
    profile.lineTo(x,deckHeight(b,x)-.03)
  }
  profile.lineTo(b.east,0)
  profile.lineTo(b.east-6,0)
  profile.quadraticCurveTo((b.west+b.east)/2,3.1,b.west+6,0)
  profile.closePath()
  const geometry=new T.ExtrudeGeometry(profile,{depth:.56,bevelEnabled:false,curveSegments:24})
  const material=new T.MeshLambertMaterial({color:white})
  for(const s of sides) {
    const rib=new T.Mesh(geometry,material)
    rib.position.z=b.z+s*b.width/2-.28
    rib.castShadow=rib.receiveShadow=true
    group.add(rib)
  }
}

const steel='#b7bec0', red='#B33A32', concrete='#9A9D9E', gold='#FFD67A'

function overpass(p:Batch,lights:Batch,b:Bridge) {
  const {west,east,z,width}=b, mid=(west+east)/2,len=east-west
  const floor=deckHeight(b,mid), {y:top,z:axis,width:span,arm,ramp}=upperWalk
  const half=span/2, left=arm-half, right=upperWalk.east+half
  const north=axis-half, south=axis+half
  function railing(x:number,start:number,end:number,finish:number,y=top,rise=0,lit=true) {
    const dx=end-x,dz=finish-start,run=Math.hypot(dx,dz),count=Math.ceil(run/1.85)
    const yaw=Math.atan2(-dz,dx),tilt=Math.atan2(rise,run),length=Math.hypot(run,rise)
    for(let i=0;i<=count;i++) {
      const t=i/count
      p.box(x+t*dx,y+t*rise+.56,start+t*dz,.076,1.12,.076,steel)
    }
    for(let i=1;i<=6;i++) p.box(x+dx/2,y+rise/2+i*.15,start+dz/2,length,.035,.035,steel,yaw,tilt)
    ;(lit?lights:p).box(x+dx/2,y+rise/2+1.1,start+dz/2,length,.082,.082,lit?gold:steel,yaw,tilt)
  }
  p.box(mid,floor-.24,z,len,.48,width,'#4B5742')
  for(let x=west+3;x<east;x+=3) p.box(x,floor+.002,z,.022,.006,width-.2,'#333d32')
  for(const side of sides) {
    const edge=z+side*width/2
    p.box(mid,floor-.076,edge,len,.24,.17,red)
    railing(west,edge,east,edge,floor,0,false)
    const tilt=-side*Math.atan2(floor,ramp)
    p.box(mid+side*(len+ramp)/2,floor/2-.06,z,Math.hypot(ramp,floor),.12,width,'#4B5742',0,tilt)
  }
  function girder(x:number,start:number,end:number,finish:number) {
    const length=Math.hypot(end-x,finish-start),yaw=Math.atan2(start-finish,end-x)
    const cx=(x+end)/2,cz=(start+finish)/2
    p.box(cx,top-.07,cz,length,.14,span,'#66504a',yaw)
    for(const side of sides) {
      const a=cx+side*(half-.13)*Math.sin(yaw),v=cz+side*(half-.13)*Math.cos(yaw)
      p.box(a,top-.33,v,length,.41,.14,red,yaw)
      for(const y of [top-.15,top-.53]) p.box(a,y,v,length,.075,.36,red,yaw)
      lights.box(a,top+.016,v,length,.036,.065,gold,yaw)
    }
    const count=Math.ceil(length/1.45)
    for(let i=0;i<count;i++) {
      const t=(i+.5)/count
      p.box(x+(end-x)*t,top-.31,start+(finish-start)*t,.13,.34,span-.3,'#792821',yaw)
    }
  }
  girder(left,axis,right,axis)
  girder(arm,249,arm,north)
  girder(upperWalk.east,bridgeStairs[1].z,upperWalk.east,north)
  p.box(32.8,top-.12,250.7,1.8,.24,2.1,red)
  railing(left,251.75,left,south)
  railing(arm+half,249,arm+half,north)
  railing(arm+half,north,right-span,north)
  railing(right,bridgeStairs[1].z,right,south)
  railing(right-span,bridgeStairs[1].z,right-span,north)
  railing(left,south,upperWalk.west-flight.width/2,south)
  railing(upperWalk.west+flight.width/2,south,right,south)
  for(const {x,z:station} of bridgePiers) {
    const along=station===axis
    p.disk(x,1.84,station,1.05,3.68,1.05,concrete)
    p.box(x,3.86,station,along?1.3:4.38,.45,along?4.38:1.3,concrete)
  }
  const {run,landing,steps,width:stairWidth}=flight, rise=top/2
  for(const {x,z:start,dir} of bridgeStairs) {
    const centre=start+dir*(run+landing/2)
    p.box(x,rise-.13,centre,stairWidth,.26,landing,red)
    p.disk(x,(rise-.26)/2,centre,.78,rise-.26,.78,concrete)
    for(const side of sides) {
      const edge=x+side*stairWidth/2
      railing(edge,start+dir*run,edge,start+dir*(run+landing),rise)
    }
    for(let part=0;part<2;part++) {
      const high=top-part*rise,from=start+dir*part*(run+landing)
      for(let i=0;i<steps;i++) {
        const t=(i+.5)/steps
        p.box(x,high-rise*t-.045,from+dir*run*t,stairWidth,.09,run/steps+.01,steel)
      }
      for(const side of sides) {
        const edge=x+side*stairWidth/2
        p.box(edge,high-rise/2-.13,from+dir*run/2,.17,.34,Math.hypot(run,rise),red,0,0,dir*Math.atan2(rise,run))
        railing(edge,from,edge,from+dir*run,high,-rise)
      }
    }
  }
}

// One mesh per surface. World XZ coordinates keep tiles continuous across joins.
function groundMesh(vertices:number[],material:T.Material,tileSize=1) {
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  if(material instanceof T.MeshStandardMaterial) {
    const uv=[]
    for(let i=0;i<vertices.length;i+=3) uv.push(vertices[i]/tileSize,vertices[i+2]/tileSize)
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  }
  geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,material)
  mesh.receiveShadow=true
  return mesh
}

function groundRect(vertices:number[],x:number,y:number,z:number,w:number,d:number) {
  const l=x-w/2,r=x+w/2,a=z-d/2,b=z+d/2
  vertices.push(l,y,a,l,y,b,r,y,a, r,y,a,l,y,b,r,y,b)
}

type Rect = readonly [left:number,right:number,north:number,south:number]

function bounds(x:number,z:number,w:number,d:number,margin=0):Rect {
  return [x-w/2-margin,x+w/2+margin,z-d/2-margin,z+d/2+margin]
}

function contains([l,r,n,s]:Rect,x:number,z:number,margin=0) {
  return x>l-margin && x<r+margin && z>n-margin && z<s+margin
}

function subtract(rects:Rect[],[l,r,n,s]:Rect):Rect[] {
  return rects.flatMap((rect):Rect[]=>{
    const [a,b,c,d]=rect
    const left=Math.max(a,l),right=Math.min(b,r),north=Math.max(c,n),south=Math.min(d,s)
    if(left>=right || north>=south) return [rect]
    const pieces:Rect[]=[[a,b,c,north],[a,b,south,d],[a,left,north,south],[right,b,north,south]]
    return pieces.filter(([x,u,z,v])=>u-x>1e-7 && v-z>1e-7)
  })
}

function pavingMesh(rects:Rect[],y:number,material:T.Material,tileSize:number,cut:Rect[]=[]) {
  const vertices:number[]=[], drawn:Rect[]=[]
  for(const rect of rects) {
    const pieces=[...cut,...drawn].reduce(subtract,[rect])
    for(const [l,r,n,s] of pieces) groundRect(vertices,(l+r)/2,y,(n+s)/2,r-l,s-n)
    drawn.push(rect)
  }
  return groundMesh(vertices,material,tileSize)
}

function seededRandom(seed:number) {
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}

function reach(from:number,to:number) {
  return [[riverX(from),from],...river.filter(([,z])=>z>from && z<to),[riverX(to),to]]
}

function campusLawn() {
  const vertices:number[]=[],colors:number[]=[],random=seededRandom(902)
  // Shared corner tints break up the repeating 36 m texture at aerial distances.
  const tints=Array.from({length:41*31},()=>.78+.31*random())
  for(let j=0;j<30;j++) for(let i=0;i<40;i++) {
    groundRect(vertices,i*24-468,0,j*24-348,24,24)
    const k=j*41+i
    for(const v of [k,k+41,k+1,k+1,k+41,k+42]) {
      const t=tints[v]
      colors.push(t,t,.3+.7*t)
    }
  }
  // On the west bank the grass falls from the wall to the water (u_17).
  for(const path of [reach(180,252),reach(270,342.5)]) for(let i=1;i<path.length;i++) {
    const [a,b]=path[i-1], [x,z]=path[i]
    const l=a-halfRiver,r=x-halfRiver
    vertices.push(l-4,.32,b,r-4,.32,z,l,.05,b, l,.05,b,r-4,.32,z,r,.05,z)
    for(let k=0;k<6;k++) colors.push(.46,.62,.48)
  }
  const lawn=groundMesh(vertices,new T.MeshStandardMaterial({
    color:'#ffffff',map:texture('grass'),vertexColors:true,roughness:.98,metalness:0,envMapIntensity:.12
  }))
  lawn.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return lawn
}

function waterways(ground:Batch, props:Batch, lights:Batch) {
  const normalMap=texture('waterNormal')
  normalMap?.repeat.set(1,1) // groundMesh already scales the world coordinates.
  const water=new T.MeshStandardMaterial({
    color:'#234E5C',normalMap,normalScale:new T.Vector2(.07,.07),
    roughness:.22,metalness:.16,envMapIntensity:.85
  })
  // Stop all longitudinal strips at the bay mouths. Fill the crossing once,
  // at exactly the river level, without overlapping planes or interior curbs.
  const {west,east,halfDepth}=bay
  function ribbon(offsets:number[],width:number,y:number,material:T.Material) {
    const vertices:number[]=[]
    const end=material===water?halfDepth:halfDepth+.8
    // Omit the hidden strips under the two perimeter decks, even at far LOD.
    const reaches=[reach(river[0][1],-361.5),reach(-342.5,-end),
      reach(end,180),reach(180,342.5),reach(361.5,river[river.length-1][1])]
    function quad(a:number,b:number,x:number,z:number,l:number,r:number) {
      vertices.push(a+l,y,b,x+l,y,z,a+r,y,b, a+r,y,b,x+l,y,z,x+r,y,z)
    }
    for(const path of reaches) for(let i=1;i<path.length;i++) {
      const [a,b]=path[i-1], [x,z]=path[i]
      for(const o of offsets) {
        if(o<0 && b>=180) continue // Turf and rubble replace the south-west promenade.
        quad(a,b,x,z,o-width/2,o+width/2)
      }
    }
    if(material===water) {
      // Split both bay edges at the exact channel vertices (no T-junctions).
      const edge=(z:number)=>[west,riverX(z)-halfRiver,riverX(z)+halfRiver,east]
      const n=edge(-halfDepth),s=edge(halfDepth)
      for(let i=0;i<3;i++) vertices.push(
        n[i],y,-halfDepth,s[i],y,halfDepth,n[i+1],y,-halfDepth,
        n[i+1],y,-halfDepth,s[i],y,halfDepth,s[i+1],y,halfDepth)
    }
    ground.group.add(groundMesh(vertices,material,metres.waterNormal))
  }
  ribbon([0],2*halfRiver,.046,water)
  ribbon(sides.map(s=>s*(halfRiver+2.35)),3.5,.047,new T.MeshLambertMaterial({color:blue}))
  ribbon(sides.map(s=>s*(halfRiver+.3)),.6,.052,new T.MeshLambertMaterial({color:stone}))
  for(const s of sides) {
    const edge=s<0?west:east
    ground.box(edge+s*.4,.06,0,.8,.12,2*halfDepth+1.6,stone)
    for(const t of sides) {
      const z=t*halfDepth, mouth=riverX(z)+s*halfRiver
      ground.box((edge+mouth)/2,.06,z+t*.4,Math.abs(edge-mouth),.12,.8,stone)
    }
    const bank=(z:number)=>riverX(z)+s*(halfRiver+.32)
    let start=true
    for(let z=-326;z<325;z+=3) {
      if(Math.abs(z+1.5)<halfDepth+1.5 || (z<=270 && z+3>=252) ||
         bridges.some(b=>Math.abs(b.z-z-1.5)<b.width/2+1.5)) { start=true; continue }
      const x=bank(z), next=bank(z+3)
      if(start) props.box(x,.54,z,.16,1.05,.16,iron)
      start=false
      props.box(next,.54,z+3,.16,1.05,.16,iron)
      const span=Math.hypot(next-x,3), yaw=Math.atan2(-3,next-x)
      props.line(x,z,next,z+3,.43,.06,.06,iron)
      // Two sloping links meet at the low point of each hanging chain.
      for(const t of sides) {
        const u=.5+t*.25
        props.box(x+(next-x)*u,.88,z+3*u,Math.hypot(span/2,.24),.075,.075,iron,yaw,t*Math.atan2(.24,span/2))
      }
    }
  }
  for(const z of [-352,352]) {
    const x=riverX(z)
    ground.box(x,.08,z,44,.16,19,asphalt)
    for(const s of sides) {
      const edge=z+s*9.35
      ground.box(x,.165,z+s*8.5,44,.01,2,paving)
      ground.box(x,.17,z+s*7.12,44,.012,.14,white)
      for(const y of [.52,1.18]) props.box(x,y,edge,44,.13,.17,white)
      for(let i=-6;i<=6;i++) props.box(x+i*3.64,.72,edge,.22,1.12,.24,'#c4c8c9')
    }
    for(let i=-2;i<=2;i++) ground.box(x+i*8,.17,z,3.6,.012,.13,'#f4e6b3')
  }
  for(const {x,z,w,d} of pools) {
    for(let i=0;i<10;i++) {
      const cx=x+Math.sign(x-riverX(0))*(w/2-3.6+1.8*Math.sin(i*2.4+x)), cz=z+(d/2-1.6)*Math.cos(i*1.8)
      for(let j=0;j<6+i%4;j++) {
        const a=j*2.4+i, r=.39*Math.sqrt(j), size=.24+.16*Math.cos(a)**2
        ground.add('round',cx+r*Math.cos(a),.08+j*.001,cz+r*Math.sin(a),size,.018,size*.81,
          ['#547e49','#739954','#85a761'][(i+j)%3],a)
      }
    }
  }
  for(const b of bridges) {
    const {west,east,z,width,arch}=b
    if(b.id==='BR_OVERPASS') { overpass(props,lights,b); continue }
    if(b.id==='BR_S') {
      for(const x of [riverX(z)-5,riverX(z)+5]) {
        for(const offset of [-4,0,4]) props.disk(x,.44,z+offset,1.18,.88,1.18,concrete)
        props.box(x,.86,z,1.6,.26,width-.3,concrete)
      }
    }
    const count=arch?24:Math.ceil((east-west)/3)
    if(arch) {
      archRibs(props.group,b,count)
      for(const s of sides) for(let i=0;i<count;i++) {
        const u=i/count,v=(i+1)/count,dx=(east-west-12)/count
        const y=6.2*u*(1-u),dy=6.2*v*(1-v)-y
        lights.box(west+6+(i+.5)*dx,y+dy/2+.05,z+s*(width/2+.29),
          Math.hypot(dx,dy)+.01,.09,.055,'#F4C972',0,Math.atan2(dy,dx))
      }
    }
    const stride=(east-west)/count
    for(let i=0;i<count;i++) {
      const a=west+i*stride,x=a+stride/2,h=deckHeight(b,a),rise=deckHeight(b,a+stride)-h
      const angle=Math.atan2(rise,stride),len=Math.hypot(stride,rise)+.014
      const mid=h+rise/2
      ground.box(x,mid-.12,z,len,.24,width,arch?white:asphalt,0,angle)
      for(const s of sides) {
        const edge=z+s*width/2
        props.box(a,h+.54,edge,.19,1.15,.21,white)
        for(const y of [.18,.65,1.07]) props.box(x,mid+y,edge,len,.11,.15,white,0,angle)
        if(!arch) ground.box(x,mid+.01,z+s*4.6,len,.015,.16,white)
      }
    }
    for(const s of sides) props.box(east,.63,z+s*width/2,.19,1.15,.21,white)
  }
}

function lamp(p:Batch,lights:Batch,x:number,z:number) {
  p.box(x,1.4,z,.26,2.8,.26,'#4A4F55')
  p.box(x,.13,z,.36,.26,.36,'#4A4F55')
  for(const s of sides) {
    lights.box(x,1.96,z+s*.133,.12,1.36,.012,'#FFD27D')
    lights.box(x+s*.133,1.96,z,.012,1.36,.12,'#FFD27D')
  }
}

function stoneBall(p:Batch,x:number,z:number) {
  p.disk(x,.075,z,1.16,.15,1.16,'#84827d')
  p.disk(x,.2,z,.88,.12,.88,'#aaa79e')
  p.add('crown',x,.69,z,.98,.98,.98,'#bcb5a8')
}

function pavingDetails(g:Batch,p:Batch,lights:Batch) {
  g.box(-104,.025,116,13,.012,98,'#526654')
  for(const s of sides) {
    stoneBall(p,-104+s*4.8,167)
    for(const z of [70,93,116,140,163]) lamp(p,lights,-104+s*6.2,z)
    for(const x of [-32,-18,18,32]) lamp(p,lights,x,s*37)
    for(const x of [-24,-20,-16,16,20,24]) p.disk(x,.3,s*35,.4,.6,.4,'#B8B6B0')
    for(const z of [195,206,232,242]) p.disk(-97.2+s*5.9,.3,z,.38,.6,.38,'#B8B6B0')
  }
  for(let i=0;i<14;i++) g.box(-25+i*2,.021,-115,2,.024,54,i%2?'#585652':'#94979A')
  // A0 relief on its own lawn. Keep clear of the carriageway to the south.
  g.box(-46,.034,46,16,.016,12,'#61834c')
  p.box(-46,1.3,41,10,2.6,.6,'#414649')
  p.box(-46,.17,41,10.6,.34,1,'#777875')
  for(let i=0;i<24;i++) {
    const h=.76+.45*Math.cos(i*.51)+.22*Math.sin(i*1.1)
    p.box(-50.6+i*.4,.52+h/2,41.35,.34,h,.16,i%3?'#777875':'#92938c')
  }
  // Keep the dormitory lane furniture beside the widened road.
  for(const s of sides) {
    stoneBall(p,-155,260+s*5.6)
  }
  for(let i=0;i<10;i++) lamp(p,lights,-170+i*12,266)
}

function cycleParking(p:Batch,rings:Batch) {
  // All bikes face along z. Local coordinates are measured from the crank.
  function bike(x:number,z:number,color:string) {
    for(const s of sides) rings.box(x,.34,z+s*.55,.62,.62,.62,'#222628',Math.PI/2)
    function tube(a:number,b:number,c:number,d:number) {
      p.box(x,(b+d)/2,z-(a+c)/2,Math.hypot(c-a,d-b),.054,.053,color,Math.PI/2,Math.atan2(d-b,c-a))
    }
    tube(-.55,.34,-.14,.78)
    tube(-.55,.34,0,.32)
    tube(0,.32,-.16,.87)
    tube(0,.32,.39,.75)
    tube(.55,.34,.34,1.02)
    p.box(x,.9,z+.16,.19,.08,.27,'#303337')
    p.box(x,1.03,z-.34,.53,.06,.06,iron)
    p.box(x,.83,z-.58,.32,.21,.29,'#404749')
  }
  for(const [x,z,count] of [[-156,252,12],[-51,252,12],[-84,128,14],
    [12,252.5,14],[343,312,11],[-234,310,11]])
    for(let i=0;i<count;i++) bike(x+i*.86,z,'#E8B923')
  // Keep the southwest fire stairs clear under the high end of the canopy.
  for(let i=0;i<19;i++) bike(11+i,254.4,['#42494e','#cbcec6','#748998'][i%3])
  // A shallow segmented barrel roof on one line of cantilever brackets.
  for(const x of [10.8,15.4,20,24.6,29.2]) {
    p.box(x,1.61,252,.16,3.22,.16,iron)
    p.box(x,2.92,252.78,.12,.12,1.86,iron,0,0,-.52)
    p.box(x,3.37,253.5,.13,.12,3.32,iron)
  }
  for(let i=-3;i<=3;i++) {
    const a=i*.1
    p.box(16,3.54+5.5*(Math.cos(a)-1),253.5+5.5*Math.sin(a),28,.105,.565,'#f2f3f1',0,0,a)
  }
}

function riverside(p:Batch) {
  for(let z=197;z<=298;z+=1.5) {
    if(z>=252 && z<=270) continue
    p.add('rock',riverX(z)-halfRiver+.25,.07,z,1.12,.61,2,'#86847a',z)
  }
  for(const z of [202,215,228,240,285,296]) {
    const x=riverX(z)-halfRiver-5
    p.box(x,2.2,z,.29,4.4,.29,'#5A4636')
    p.add('crown',x,5.45,z,4.4,2.5,4.1,'#436034')
    for(let i=0;i<13;i++) {
      const a=tau*i/13, radius=1.72+.26*Math.sin(i*2.4)
      p.add('rock',x+radius*Math.cos(a),4+.26*Math.cos(i*3),z+radius*Math.sin(a),
        .67,3.3+.65*Math.sin(i*2.2),.59,i%3?'#55723E':'#436034',a,.12)
    }
  }
}

function farm(g:Batch,p:Batch) {
  const trees=new Batch()
  for(const s of sides) for(let i=0;i<18;i++) {
    const x=381+s*(44+1.3*Math.sin(i*2)), z=119+i*7.7
    if(s<0 && Math.abs(z-172)<4) continue
    const h=10+Math.cos(i*7+s)*2.2
    p.box(x,2,z,.34,4,.34,'#604738')
    trees.box(x,h/2+1.9,z,4,h,4,i%3?'#8C472A':'#A85E36')
  }
  p.group.add(finishBatch(trees,'水杉林',new T.MeshLambertMaterial(),new T.ConeGeometry(.5,1,8)))
  // One instanced sign per college column, with a scalloped cloud silhouette.
  for(const [i,name,color] of [[0,'能机学院','#bf473a'],[1,'数理学院','#40875b'],[2,'环化学院','#e9bb44']] as const) {
    const x=354+i*27
    const canvas=document.createElement('canvas')
    canvas.width=512
    canvas.height=256
    const c=canvas.getContext('2d')!
    c.fillStyle=color
    for(const [u,v,r] of [[93,147,86],[187,110,99],[308,110,95],[413,144,86],[252,160,95]]) {
      c.beginPath()
      c.arc(u,v,r,0,tau)
      c.fill()
    }
    c.fillStyle=i===2?'#493b29':'white'
    c.font='bold 72px "Microsoft YaHei",sans-serif'
    c.textAlign='center'
    c.fillText(name,256,152)
    const signs=new Batch()
    for(let j=0;j<5;j++) {
      const z=133+j*26
      g.box(x,.05,z,24,.1,22,'#4C3F35')
      for(let row=-7;row<=7;row++) {
        const u=x+row*1.51
        g.box(u,.13,z,.89,.15,21,'#635044')
        for(let k=-2;k<=2;k++)
          g.box(u,.26,z+k*4,.48,.2,3.7,(row+j)%3?'#537c38':'#719049')
      }
      p.box(x,.8,z+11,.1,1.6,.1,'#ece6d3')
      signs.box(x,1.5,z+11.08,2.1,1.05,1,white)
    }
    const map=new T.CanvasTexture(canvas)
    map.colorSpace=T.SRGBColorSpace
    p.group.add(finishBatch(signs,name+'实践田',new T.MeshLambertMaterial({map,alphaTest:.5,side:T.DoubleSide}),
      new T.PlaneGeometry()))
  }
}

function plaza(g:Batch,p:Batch,lights:Batch,cx:number,flowers:boolean) {
  const z=152
  g.disk(cx,.018,z,31,.022,31,stone)
  g.disk(cx,.03,z,27,.014,27,paving)
  // A straight clear aisle through the two halves of the planted circle.
  for(let i=0;i<48;i++) {
    const a=tau*i/48
    const dx=8*Math.cos(a)
    if(Math.abs(dx)<2.6) continue
    const x=cx+dx,v=z+8*Math.sin(a)
    p.box(x,.15,v,3,.3,1.15,'#adafa3',-a)
    p.add('crown',x,.34,v,2.9,.6,1.55,'#588747',-a)
    if(flowers) for(const r of [-.7,0,.7])
      p.add('rock',x+r*Math.cos(a),.61,v+r*Math.sin(a),.6,.38,.62,i%3?'#dd6353':'#ffcb66')
    if(!flowers && i%8===0) lamp(p,lights,x,v)
  }
}

function eastPlaza(g:Batch,p:Batch) {
  const gold='#be8c3e'
  for(const s of sides) {
    for(const offset of [15,23]) g.box(89.5,.028,s*offset,111,.005,.36,'#acaea9')
    for(const x of [43,121]) {
      const z=s*18
      p.disk(x,.32,z,.84,.64,.84,gold)
      p.disk(x,5.6,z,.23,11,.23,gold)
      p.disk(x,8.3,z,.44,.44,.44,gold)
      p.add('crown',x,11.28,z,.36,.78,.36,'#ffdfa0')
      for(let i=0;i<6;i++) {
        const a=tau*i/6
        for(const [r,y,len,angle] of [[.32,8.96,1.44,1.11],[1,9.85,1.02,.5]]) {
          p.box(x+r*Math.cos(a),y,z-r*Math.sin(a),len,.12,.13,gold,a,angle)
        }
        p.add('crown',x+1.47*Math.cos(a),10.15,z-1.47*Math.sin(a),.63,.27,.27,'#ffdc8b',a,.45)
      }
    }
  }
}

function entrances(pads:Rect[],axis:number,axisWidth:number) {
  const pave=(...rect:Rect)=>pads.push(rect)
  for(const {id,x,z,w,d} of buildings) {
    if(id==='D3' || /^G[123]$/.test(id)) continue
    pads.push(bounds(x,z,w,d,3))
  }
  pads.push(bounds(gymAnnex.x,gymAnnex.z,gymAnnex.w,gymAnnex.d,3))

  // A0 apron and north axes. The dorm forecourt meets the north ring.
  pave(-43,43,-41,41)
  pave(-43,40,-48.6,-38)
  pave(-48,-34,34,44)
  pave(-104,-39,30,36)
  pave(-109,-99,-178.2,171)
  pave(-113,-95,33,171)
  pave(axis-axisWidth/2,axis+axisWidth/2,-225,-31)
  pave(-31,66,-222.5,-205)
  pave(-28,2,-178.2,-145)
  pave(72.5,79.5,-178.2,-48.6)
  pave(79,131,-101,-92)
  pave(123,133,-136,-93)
  pave(34,145,-29,29)
  pave(-24,0,30,176.9)
  pave(-28.5,1.5,60,142)
  pave(-104.7,-89.7,176.9,232.5)

  // B4 circuit, bridge landings, and links through the college courtyards.
  pave(145,225,26,37)
  pave(145,164,33,85)
  pave(145,220,82,93)
  pave(212,226,33,107)
  pave(140,151,-8.1,37)
  pave(102,152,104,112)
  pave(103,110,62,109)
  pave(108,151,62,69)
  pave(147,155,93,108)
  pave(212,220,106,176.9)
  pave(217,271,61,80)
  pave(219,293,102,111)
  pave(282,293,24,111)
  pave(282,309,24,30)
  pave(319,329,-132,176.9)
  pave(307,329,-83,-70)
  pave(307,329,48,61)
  pave(378,393,-102,-52)
  pave(378,393,28,82)
  pave(316,342,-206,-195)
  pave(283,322,-197,-185)

  // Dorm routes and the paths between the outdoor pitches and sports venues.
  pave(-17,-10,176.9,316)
  pave(218.9,223.9,176.9,260)
  pave(152,160,260,316)
  pave(225,233,260,316)
  pave(-172,-163,181,193.1)
  pave(-91,-82,181,205)
  pave(124,150,208,217)
  pave(-302,-294,-236,92)
  pave(-319,-313,89,201)
  pave(-316,-298,86,92)
  pave(-316,-298,198,204)
  pave(-302,-294,201,248)
  pave(-326,-298,242,250)
  pave(-328,-322,245,309)
  pave(-326,-230,306,312)
  pave(-298,-191.7,-242,-236)
  pave(-298,-191.7,-76,-70)
  pave(-298,-191.7,-13,-8)
  pave(-298,-191.7,32,37)
  pave(-298,-199,236,242)
  pave(-215,-208,-238,238)
  // West ring approach, gym forecourts and the A6 colonnade.
  pave(-195.3,-168,206,236)
  pave(-306,-257,238,258)
  pave(-247,-230,264,295)
  pave(-244,-230,248,264)
  pave(-38,-24,-132,-100)
  // B4 steps to the east bank and arch landing.
  pave(151,170,37,77)
  pave(101,151,50,58)
  pave(101,109,58,112)
  pave(109,151,104,112)
  pave(143,151,58,104)
  pave(217,271,61,80)
  for(const b of buildings) if(b.id==='B1'||b.id==='B2') {
    const [arm,turn]=collegeLink(b).beams
    const x=b.x+turn.x,z=b.z+arm.z
    pave(b.x+b.w/2,x+3,z-3,z+3)
    if(b.id==='B1') pave(x-3,x+3,z+3,-30.1)
    else pave(x-3,x+3,13.9,z-3)
  }
  pave(311,317,309,323)
  pave(331,355,308,323)
}

function gateDrive(g:Batch) {
  const {x,z}=buildings.find(b=>b.id==='G1')!
  // The central planted islands, guard booths and barriers belong to the gate GLB.
  const west=375, east=464
  for(const s of sides) {
    g.box(x+11,.032,z+s*9.8,.32,.012,7.6,white)
    for(let u=west+4;u<east;u+=6) {
      if(Math.abs(u-x)<11) continue
      g.box(u,.032,z+s*9.8,3,.012,.15,white)
    }
    // Outbound traffic keeps to the south, inbound to the north.
    for(const u of [402,452]) {
      const v=z+s*11.7
      g.box(u,.032,v,3.5,.01,.22,white)
      for(const t of sides) g.line(u+s*1.75,v,u+s*.36,v+t*.8,.032,.24,.01,white)
    }
    for(let u=west;u<east;u++) {
      g.box(u+.5,.095,z+s*16,1,.19,.28,u%2?'#edb839':'#282d31')
    }
    g.box((west+east)/2,.032,z+s*15.55,east-west,.01,.14,white)
  }
}

const smallPitchBounds=bounds(-248,-104,64,44)
const sportsBounds=[...sports.map(({x,z,w,d})=>bounds(x,z,w,d)),smallPitchBounds]
const bayBounds:Rect=[bay.west,bay.east,-bay.halfDepth,bay.halfDepth]

function pavingNetwork(g:Batch,p:Batch) {
  const [south,axis,west,north,power,drive]=roads
  const left=west.east_m!, right=307, top=-north.north_m!, bottom=-south.north_m!
  const pads:Rect[]=[], streets:Rect[]=[]
  const lanes:{rect:Rect,horizontal:boolean,axis:number,start:number,end:number,width:number}[]=[]
  function road(horizontal:boolean,axis:number,start:number,end:number,width:number,name='',walk=2) {
    const rect:Rect=horizontal
      ? [start,end,axis-width/2,axis+width/2]
      : [axis-width/2,axis+width/2,start,end]
    streets.push(rect)
    lanes.push({rect,horizontal,axis,start,end,width})
    const [l,r,n,s]=rect
    pads.push(horizontal?[l,r,n-walk,s+walk]:[l-walk,r+walk,n,s])
    if(name) {
      const x=horizontal?start+(end-start)*.78:l-1
      const z=horizontal?n-1:start+(end-start)*.83
      p.box(x,1.4,z,.09,2.8,.09,iron)
      p.sign(name,x,2.6,z+.08,3.6,.78,horizontal?0:Math.PI/2)
    }
  }
  const ew=(z:number,l:number,r:number,w:number,name='',walk=2)=>road(true,z,l,r,w,name,walk)
  const ns=(x:number,n:number,s:number,w:number,name='',walk=2)=>road(false,x,n,s,w,name,walk)

  // Perimeter road centers match the existing river decks. The inner roads reach their edges.
  for(const s of sides) {
    ew(s*352,-480,480,15,s<0?'花柏路':'玉柏路')
    ns(s*472,-360,360,16,s<0?'水华路':'沪城环路')
  }
  ns(left,-345,316,west.width_m_est,'尚电环路（西）')
  ew(308,-199.8,left,6)
  ns(-199.8,305,345,9)
  ns(right,-345,345,10,'尚电环路（东）')
  ew(top,-296,322,north.width_m_est,north.name)
  ns(322,-256,-154,7)
  ew(-154,322,398,8)
  ns(398,top,-132,7)
  ew(-132,307,398,7)
  ew(-245,280,322,6)
  ns(280,-345,-241,6)
  ew(bottom,left,331,south.width_m_est,south.name)
  // The gap between the demonstration plots carries the last stretch.
  ns(331,172,bottom,6)
  ew(172,329,385,3.5,'',.2)
  ew(-power.north_m!,145,377,power.width_m_est,'电力大道')
  const gateZ=buildings.find(b=>b.id==='G1')!.z
  streets.push(bounds(419.5,gateZ,89,32))
  pads.push(bounds(419.5,gateZ,89,44))

  // Skirt E2 and the south end of the science building before reaching A0.
  const driveZ=-drive.north_m!, driveWidth=drive.width_m_est
  ew(driveZ,-464,-430,driveWidth)
  ns(-430,-17,driveZ,driveWidth)
  ew(-17,-430,-355,driveWidth)
  ns(-355,-17,driveZ,driveWidth)
  ew(driveZ,-355,left,driveWidth,'动力大道')
  ew(58.5,left,-40,driveWidth)
  ns(-40,driveZ,58.5,6)
  // The lower wings leave a 20 m opening below the science building.
  ew(-48.6,-104,307,15)
  ns(-104,-48.6,-32.4,9)
  ew(-32.4,left,-104,10)

  const bridge=bridges.find(b=>b.id==='BR_OVERPASS')!
  ew(bridge.z,left,bridge.west,bridge.width)
  ew(bridge.z,bridge.east,324,bridge.width)
  ns(324,bridge.z,345,10)
  ns(106,bottom,269,6,'春华路')
  ew(269,102,109,6)
  ns(102,269,307,6)
  ew(307,102,106,6)
  ns(106,307,345,6)
  ew(316,-199.8,36,6)
  ew(316,106,324,6)

  entrances(pads,axis.east_m!,axis.width_m_est)
  const buildingCuts=buildings.flatMap(({id,x,z,w,d}):Rect[]=>{
    if(id==='P3_TECH') return [bounds(x,z-(d/4+5),w,d/2-10),bounds(x,z+(d/4+5),w,d/2-10)]
    return id==='D3' || /^G[123]$/.test(id)?[]:[bounds(x,z,w,d)]
  })
  const roadCuts=[...buildingCuts,...sportsBounds]
  const decks=bridges.map(({west,east,z,width}):Rect=>[west,east,z-width/2,z+width/2])
  for(const {horizontal,axis,start,end,width} of lanes) {
    const crossings=lanes.filter(l=>l.horizontal!==horizontal).map(l=>l.rect)
    const clearance=[...roadCuts,...decks,...crossings].map(([l,r,n,s]):Rect=>[l-.18,r+.18,n-.18,s+.18])
    function stripe(offset:number,from:number,to:number,size:number,color:string) {
      if(to<=from) return
      const along=(from+to)/2, length=to-from
      const mark=horizontal?bounds(along,axis+offset,length,size):bounds(axis+offset,along,size,length)
      for(const [l,r,n,s] of clearance.reduce(subtract,[mark])) {
        g.box((l+r)/2,.027,(n+s)/2,r-l,.006,s-n,color)
      }
    }
    for(const s of sides) stripe(s*(width/2-.38),start+.18,end-.18,.14,white)
    for(let t=start+5;t<end-2;t+=8) stripe(0,t-1.8,t+1.8,.13,'#f4e6b3')
  }
  const streetMesh=pavingMesh(streets,.022,new T.MeshStandardMaterial({
    color:asphalt,map:texture('asphalt'),roughness:.92,envMapIntensity:.18
  }),metres.asphalt,roadCuts)
  streetMesh.name='streets'
  const padMesh=pavingMesh(pads,.016,new T.MeshStandardMaterial({
    color:paving,map:texture('stoneGrid')
  }),1,[...streets,...sportsBounds,bayBounds])
  padMesh.name='pads'
  g.group.add(streetMesh,padMesh)
  return [...streets,...pads]
}

const evergreen=['#2D4B2B','#3D5E35','#4F713F'] as const
const olive=['#364D33','#4A6040','#60744D'] as const
const ginkgo=['#6A723C','#C49433','#DFB247'] as const
const redwood=['#5F4734','#84553B','#A36B46'] as const
type Palette = readonly [string,string,string]
type PlantingClearance = (x:number,z:number,radius:number)=>boolean

function plant(p:Batch,x:number,z:number,height:number,width:number,colors:Palette,angle:number) {
  const dx=width*.23*Math.cos(angle), dz=width*.23*Math.sin(angle)
  const trunk=.045*height
  p.box(x,height*.28,z,trunk,height*.56,trunk,'#5A4636')
  p.add('crown',x,height*.79,z,width*.77,height*.42,width*.79,colors[2],angle)
  p.add('crown',x+dx,height*.59,z+dz,width*.66,height*.38,width*.64,colors[0],angle)
  p.add('rock',x-dx,height*.68,z-dz,width*.68,height*.41,width*.66,colors[1],angle+1)
}

function plantingClearance(pavingAreas:Rect[]):PlantingClearance {
  const buildingsWithMargin=buildings.map(({x,z,w,d})=>bounds(x,z,w,d,3.5))
  const protectedAreas:Rect[]=[
    ...buildingsWithMargin,...sportsBounds,...pavingAreas,bayBounds,
    bounds(gymAnnex.x,gymAnnex.z,gymAnnex.w,gymAnnex.d,3.5),
    bounds(-301.4,144.5,19,99),bounds(-46,43,17,15),
    [331,431,111,252],
    ...bridges.map(({west,east,z,width}):Rect=>[west-4,east+4,z-width/2-2,z+width/2+2]),
    ...[route[1],route[3]].map(({x})=>bounds(x,152,31,31))
  ]
  return (x,z,radius)=>{
    if(Math.abs(x)>461-radius || Math.abs(z)>342-radius) return false
    if(reach(z-radius,z+radius).some(([centre])=>Math.abs(x-centre)<19+radius)) return false
    if(protectedAreas.some(rect=>contains(rect,x,z,radius))) return false
    return !route.slice(1).some((b,i)=>{
      const a=route[i], dx=b.x-a.x, dz=b.z-a.z
      const t=T.MathUtils.clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz),0,1)
      return Math.hypot(x-a.x-t*dx,z-a.z-t*dz)<3+radius
    })
  }
}

function hedges(p:Batch,clear:PlantingClearance) {
  const random=seededRandom(531)
  function hedge(x:number,z:number,a:number,b:number) {
    const length=Math.hypot(a-x,b-z), count=Math.ceil(length/1.1)
    const step=length/count, angle=Math.atan2(z-b,a-x)
    const radius=Math.hypot(step/2,.425)
    for(let i=0;i<count;i++) {
      const t=(i+.5)/count, u=x+(a-x)*t, v=z+(b-z)*t
      if(!clear(u,v,radius)) continue
      p.add('rock',u,.29,v,step*1.16,.65,.85,i%3?'#35542F':'#426337',angle)
      if(random()<.24 && clear(u,v,.85)) {
        p.add('crown',u,.34,v,1.32,.68,1.24,'#426337',angle)
      }
    }
  }
  for(const [x,z,a,b] of [
    [-46,-33,-46,26],[-38,-60,-27,-60],[4,-60,31,-60],[-36,44,-27,44],[46,31,46,57],
    [-82,128,-35,128],[6,129,56,129],[-80,166,-72,166],[-41,166,-32,166],
    [151,23,211,23],[166,96,207,96],[228,32,272,32],[296,45,296,98],
    [152,-23,267,-23],[159,7,270,7],[230,116,282,116],
    [-177,167,-117,167],[-100,167,-75,167],[117,167,201,167],[237,167,296,167]
  ]) hedge(x,z,a,b)
  for(const s of sides) for(const from of [-316,-274,-230,-157,-114,-71,26,76,120,196,278,315]) {
    const to=from+22
    hedge(riverX(from)+s*22,from,riverX(to)+s*22,to)
  }
}

function groves(p:Batch,clear:PlantingClearance,occupied:{x:number,z:number}[]) {
  const random=seededRandom(2026)
  const zones:Rect[]=[
    [-458,-332,68,307],[-358,-305,-263,245],[-298,-210,-332,-238],
    [-289,-223,-166,-133],[-174,-111,-300,-126],[-93,65,-201,-155],
    [-96,-50,-37,27],[-89,64,129,169],[149,286,15,32],[223,306,116,165],
    [251,399,-332,-240],[329,413,-147,-23],[386,456,22,110],
    [117,301,185,249],[120,300,267,339],[-178,34,265,339],
    [268,322,-137,-26],[158,253,-322,-169],[396,459,173,334]
  ]
  const bankSites=[-308,-268,-218,-150,-91,30,127,157,200,230,289,321]
  for(const z of bankSites) for(const s of sides) {
    const x=riverX(z)+s*29
    zones.push(bounds(x,z,16,22))
  }
  let planted=0
  for(let round=0;round<18 && planted<220;round++) {
    for(const [l,r,n,s] of zones) {
      const remaining=220-planted
      if(remaining===0) return
      const count=remaining<=6?remaining:Math.min(3+Math.floor(random()*4),remaining-3)
      const cx=l+(r-l)*random(),cz=n+(s-n)*random()
      const cluster:{x:number,z:number,h:number,w:number,angle:number,colors:Palette}[]=[]
      for(let attempt=0;attempt<35 && cluster.length<count;attempt++) {
        const bearing=random()*tau, distance=9*Math.sqrt(random())
        const x=cx+distance*Math.cos(bearing),z=cz+distance*Math.sin(bearing)
        const h=4.5+random()*4, w=h*(.45+random()*.14)
        if(!clear(x,z,w*.6) || occupied.some(t=>Math.hypot(t.x-x,t.z-z)<4.1) ||
          cluster.some(t=>Math.hypot(t.x-x,t.z-z)<3.5)) continue
        const species=random()
        const colors=species<.56?evergreen:species<.82?olive:species<.94?ginkgo:redwood
        cluster.push({x,z,h,w,angle:random()*tau,colors})
      }
      if(cluster.length!==count) continue
      for(const {x,z,h,w,angle,colors} of cluster) plant(p,x,z,h,w,colors,angle)
      occupied.push(...cluster)
      planted+=count
    }
  }
}

function windTurbine() {
  const turbine=new T.Group()
  turbine.position.set(-320,0,-165)
  turbine.rotation.y=.65
  const paint=new T.MeshLambertMaterial({color:'#fafcff'})
  const tower=new T.Mesh(new T.CylinderGeometry(.88,1.85,58,12),paint)
  tower.position.y=29
  const nacelle=new T.Mesh(new T.BoxGeometry(3.2,3.1,7),paint)
  nacelle.position.set(0,58,-.5)
  const rotor=new T.Mesh(new T.SphereGeometry(1.85,10,6),paint)
  rotor.name='wind_rotor'
  rotor.position.set(0,58,3.7)
  const outline=new T.Shape()
  outline.moveTo(-.5,0)
  outline.lineTo(-1.35,5)
  outline.lineTo(.25,23)
  outline.lineTo(.68,23)
  outline.lineTo(1,6)
  outline.lineTo(.5,0)
  const blade=new T.ExtrudeGeometry(outline,{depth:.34,bevelEnabled:false})
  for(let i=0;i<3;i++) {
    const wing=new T.Mesh(blade,paint)
    wing.rotation.z=tau*i/3
    rotor.add(wing)
  }
  turbine.add(tower,nacelle,rotor)
  return turbine
}

export function landscape() {
  const g=new Batch(),p=new Batch(),lights=new Batch()
  const left=roads[2].east_m!,right=307,top=-roads[3].north_m!,bottom=-roads[0].north_m!
  const urban:number[]=[]
  groundRect(urban,0,-.62,0,4800,4800)
  g.group.add(campusLawn(),groundMesh(urban,new T.MeshStandardMaterial({
    map:texture('urbanGround'),roughness:.98,envMapIntensity:.1
  })))
  p.group.add(windTurbine())
  const clear=plantingClearance(pavingNetwork(g,p))
  gateDrive(g)
  eastPlaza(g,p)
  for(const s of sides) {
    g.box(-97.2+s*5.45,.02,207,.36,.005,51,'#939992')
    g.box(-13.5+s*7.8,.02,102,.36,.005,140,'#969d99')
  }
  for(let z=184;z<=232;z+=2) g.box(-97.2,.019,z,15,.004,.035,'#a1a49d')
  plaza(g,p,lights,route[1].x,false)
  plaza(g,p,lights,route[3].x,true)
  for(const s of sides) {
    const {x,z}=route[3]
    for(const offset of [3,5,7]) p.disk(x+s*offset,.3,z-6.4,.4,.6,.4,'#B8B6B0')
    for(const dz of [7,12]) lamp(p,lights,x+s*8.5,z-dz)
  }
  waterways(g,p,lights)
  riverside(p)
  pavingDetails(g,p,lights)
  farm(g,p)
  const rings=new Batch()
  sportsGrounds(g,p,rings)
  cycleParking(p,rings)
  p.group.add(finishBatch(rings,'轮圈与篮圈',new T.MeshLambertMaterial(),new T.TorusGeometry(.44,.055,4,12)))

  const occupied:{x:number,z:number}[]=[]
  let index=0
  function avenueTree(x:number,z:number,isLamp=false) {
    const size=4.35+Math.sin(++index*1.7)*.55
    if(!clear(x,z,isLamp ? .2 : size*.6)) return
    occupied.push({x,z})
    if(isLamp) return lamp(p,lights,x,z)
    const colors=Math.abs(z-bottom)<12 || (x>134 && Math.abs(z+8.1)<18)?ginkgo:evergreen
    plant(p,x,z,6.8+Math.sin(index*1.7)*.8,size,colors,index*2.4)
  }
  for(const s of sides) {
    for(let i=0;i<48;i++) {
      const x=left+8+i*10.2
      for(const z of [bottom+s*10.5,top+s*10.5]) avenueTree(x,z,i%5===2)
      if(x>134) avenueTree(x,-8.1+s*16.5,i%5===2)
    }
    for(let i=0;i<32;i++) {
      for(const x of [left+s*10.5,right+s*10.5]) avenueTree(x,-163+i*10.5,i%5===1)
    }
    for(let i=0;i<8;i++) avenueTree(-104+s*11.5,76+i*9)
  }
  hedges(p,clear)
  groves(p,clear,occupied)
  p.group.add(finishBatch(lights,'灯带',new T.MeshBasicMaterial()))
  return [g.finish('路网与冬涟河',false),p.finish('绿化、灯具与护栏')]
}
