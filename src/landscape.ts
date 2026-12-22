import * as T from 'three'
import { Batch, stone, white } from './geometry.ts'
import { texture } from './textures.ts'
import { bay, buildings, bridges, courtFences, gymAnnex, sports, deckHeight, halfRiver, pools, river, riverX, roads, route, type Bridge } from './layout.ts'

const asphalt='#505761', paving='#cecfc7', iron='#27393e', blue='#659ab6'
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

function sportsGrounds(g:Batch,p:Batch,rings:Batch) {
  const large=track(), small=large.clone()
  small.name='气膜北侧小足球场'
  small.position.set(-248,.035,-87)
  small.rotation.z=Math.PI/2
  small.scale.set(50/90.5,68/178.2,1)
  g.group.add(large,small,courtSurface(false),courtSurface(true))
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

const steel='#b7bec0', red='#B33A32', concrete='#8E9296', gold='#F2C56D'

function overpass(p:Batch,lights:Batch,b:Bridge) {
  const {west,east,z,width}=b, mid=(west+east)/2,len=east-west
  const floor=deckHeight(b,mid), top=4.8
  p.box(mid,floor-.16,z,len,.32,width,'#4B5742')
  p.box(mid,top-.09,z,len,.18,4.2,'#454a50')
  for(const s of sides) {
    const edge=z+s*width/2, upper=z+s*2
    p.box(mid,floor-.09,edge,len,.25,.12,red)
    for(let i=1;i<=6;i++) p.box(mid,floor+i*.175,edge,len,.043,.05,steel)
    // Flanges and web of each exposed girder.
    for(const y of [top-.23,top-.91]) p.box(mid,y,upper,len,.11,.45,red)
    p.box(mid,top-.57,upper,len,.6,.16,red)
    lights.box(mid,top-.97,upper+s*.17,len,.065,.1,gold)
    for(const y of [.3,.7,1.12]) p.box(mid,top+y,upper,s>0?len-8:len,.07,.07,steel)
    for(let i=0;i<=30;i++) {
      const x=west+len*i/30
      p.box(x,floor+.55,edge,.075,1.1,.08,steel)
      if(s<0 || (i>=2 && i<=28)) p.box(x,top+.56,upper,.08,1.12,.08,steel)
      if(i%2===0) p.box(x,top-.48,z,.17,.51,4,red)
    }
    for(const x of [45,60,76,91,102]) {
      p.disk(x,1.92,edge,.84,3.84,.84,concrete)
      p.disk(x,3.72,edge,1.12,.26,1.12,concrete)
    }
  }
  // The two adjacent flights reverse at a common half-height landing.
  for(const x of [west+2,east-2]) {
    p.box(x,top-.09,z+2.95,3.6,.18,1.7,'#555b61')
    p.box(x,top/2-.1,z+8.8,3.6,.2,1.6,red)
    for(const side of sides) {
      p.box(x+side*1.65,1.1,z+9.35,.15,2.2,.15,red)
      p.box(x+side*1.65,2.3,z+3.55,.15,4.6,.15,red)
      const cx=x+side*.9
      const y=side<0?1.2:3.6
      for(let i=0;i<14;i++)
        p.box(cx,y-side*((i+1)/14-.5)*2.4-.055,z+3.95+i*.3,1.68,.11,.31,steel)
      for(const t of sides) {
        const rail=cx+t*.82,angle=side*Math.atan2(2.4,4.2)
        p.box(rail,y-.12,z+5.9,.12,.22,Math.hypot(4.2,2.4),red,0,0,angle)
        lights.box(rail,y+1,z+5.9,.075,.08,Math.hypot(4.2,2.4),gold,0,0,angle)
        for(let i=0;i<=4;i++)
          p.box(rail,y+.5-side*(i-2)*.6,z+3.8+i*1.05,.06,1.04,.06,steel)
      }
    }
    p.box(x,3.4,z+9.55,3.6,.08,.08,steel)
    for(const t of sides) p.box(x+t*1.72,2.9,z+9.55,.07,1,.07,steel)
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

function waterways(ground:Batch, props:Batch, lights:Batch) {
  const normalMap=texture('waterNormal')
  normalMap?.repeat.set(1,1) // Water UVs already include the nine-metre tile size.
  const water=new T.MeshStandardMaterial({
    color:'#2b6f7e',normalMap,normalScale:new T.Vector2(.35,.35),
    roughness:.14,metalness:.25,envMapIntensity:1.25
  })
  // Stop all longitudinal strips at the bay mouths. Fill the crossing once,
  // at exactly the river level, without overlapping planes or interior curbs.
  const {west,east,halfDepth}=bay
  const reaches=[
    [...river.filter(([,z])=>z<-halfDepth),[riverX(-halfDepth),-halfDepth]],
    [[riverX(halfDepth),halfDepth],...river.filter(([,z])=>z>halfDepth)]
  ]
  function ribbon(offsets:number[],width:number,y:number,material:T.Material) {
    const vertices:number[]=[]
    function quad(a:number,b:number,x:number,z:number,l:number,r:number) {
      vertices.push(a+l,y,b,x+l,y,z,a+r,y,b, a+r,y,b,x+l,y,z,x+r,y,z)
    }
    for(const path of reaches) for(let i=1;i<path.length;i++) {
      const [a,b]=path[i-1], [x,z]=path[i]
      for(const o of offsets) quad(a,b,x,z,o-width/2,o+width/2)
    }
    if(material===water) quad(0,-halfDepth,0,halfDepth,west,east)
    ground.group.add(groundMesh(vertices,material,9))
  }
  ribbon([0],2*halfRiver,.046,water)
  ribbon(sides.map(s=>s*(halfRiver+2.35)),3.5,.047,new T.MeshLambertMaterial({color:blue}))
  ribbon(sides.map(s=>s*(halfRiver+.3)),.65,.052,new T.MeshLambertMaterial({color:stone}))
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
      if(Math.abs(z+1.5)<halfDepth+1.5 || bridges.some(b=>Math.abs(b.z-z-1.5)<b.width/2+1.5)) { start=true; continue }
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
  g.box(-104,.025,115,13,.012,100,'#526654')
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
  // Dormitory lane, flanked by narrow staggered grey pavers.
  g.box(-115,.015,256,120,.02,8,asphalt)
  for(const s of sides) {
    g.box(-115,.032,256+s*2.2,120,.012,.13,white)
    g.box(-115,.015,256+s*5,120,.026,2,'#9c9c99')
    for(let row=0;row<5;row++)
      g.box(-115,.03,256+s*(4+row*.4),120,.005,.025,'#717578')
    for(let i=0;i<20;i++) g.box(-172+i*6,.03,256+s*3,2,.01,.1,white)
    for(let i=0;i<12;i++) g.box(-162,.066,256+s*(i+.5)/3,.44,.11,.32,i%2?'#e9b536':'#252729')
    stoneBall(p,-155,256+s*1.65)
  }
  for(let i=0;i<10;i++) lamp(p,lights,-170+i*12,261.65)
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
    [12,251.7,14],[343,312,11],[-234,310,11]])
    for(let i=0;i<count;i++) bike(x+i*.86,z,'#E8B923')
  for(let i=0;i<38;i++) bike(4.5+i,256,['#42494e','#cbcec6','#748998'][i%3])
  // A shallow segmented barrel roof on one line of cantilever brackets.
  for(let i=0;i<=10;i++) {
    const x=4+i*3.8
    p.box(x,1.36,254.5,.16,2.72,.16,iron)
    p.box(x,2.42,255.28,.12,.12,1.86,iron,0,0,-.52)
    p.box(x,2.87,256,.13,.12,3.32,iron)
  }
  for(let i=-3;i<=3;i++) {
    const a=i*.1
    p.box(23,3.04+5.5*(Math.cos(a)-1),256+5.5*Math.sin(a),38.5,.105,.565,'#f2f3f1',0,0,a)
  }
}

function riverside(p:Batch) {
  for(let z=197;z<=298;z+=1.5) {
    if(Math.abs(z-248)<4) continue
    p.add('rock',riverX(z)-halfRiver+.25,.07,z,1.12,.61,2,'#86847a',z)
  }
  for(const z of [202,215,228,240,265,275,285,296]) {
    const x=riverX(z)-halfRiver-5
    p.box(x,2.1,z,.36,4.2,.36,'#705844')
    p.add('crown',x,5,z,5.2,3.6,5.2,'#658747')
    for(let i=0;i<12;i++) {
      const a=tau*i/12
      p.add('rock',x+2*Math.cos(a),3.86,z+2*Math.sin(a),.86,4.5+Math.sin(3*a),.9,'#79944f',a)
    }
  }
}

function farm(g:Batch,p:Batch) {
  const trees=new Batch()
  for(const s of sides) for(let i=0;i<18;i++) {
    const x=381+s*(44+1.3*Math.sin(i*2)), z=119+i*7.7
    const h=10+Math.cos(i*7+s)*2.2
    p.box(x,2,z,.34,4,.34,'#604738')
    trees.box(x,h/2+1.9,z,4,h,4,i%3?'#9C5230':'#B5673B')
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
  g.box(89.5,.018,0,111,.012,58,'#d3d4d0')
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

function gateDrive(g:Batch) {
  const {x,z}=buildings.find(b=>b.id==='G1')!
  // The central planted islands, guard booths and barriers belong to the gate GLB.
  const west=375, east=464
  g.box((west+east)/2,.019,z,east-west,.01,32,asphalt)
  for(const s of sides) {
    g.box((west+east)/2,.009,z+s*19,east-west,.01,6,paving)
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
  const [south,axis,west,north,power,drive]=roads
  const left=west.east_m!, right=307, top=-north.north_m!, bottom=-south.north_m!
  const lawns:number[]=[],streets:number[]=[]
  groundRect(lawns,0,0,0,960,720)
  groundRect(lawns,0,-.62,0,4800,4800)
  g.group.add(groundMesh(lawns,new T.MeshStandardMaterial({
    color:'#91b574',map:texture('grass'),roughness:.94
  })))
  p.group.add(windTurbine())
  function road(name:string,x:number,z:number,w:number,d:number) {
    const horizontal=w>d
    const length=Math.max(w,d), width=Math.min(w,d)
    const strip=(offset:number,y:number,size:number,color:string,pos=0,len=length)=>{
      if(horizontal) g.box(x+pos,y,z+offset,len,.008,size,color)
      else g.box(x+offset,y,z+pos,size,.008,len,color)
    }
    strip(0,.009,width+4,paving)
    groundRect(streets,x,.022,z,w,d)
    for(const s of sides) strip(s*(width/2-.38),.026,.14,white)
    for(let t=-length/2+5;t<length/2-2;t+=8) strip(0,.027,.13,'#f4e6b3',t,3.6)
    if(name) {
      const signX=horizontal?x+length*.28:x-width/2-1
      const signZ=horizontal?z-width/2-1:z+length*.33
      p.box(signX,1.4,signZ,.09,2.8,.09,iron)
      p.sign(name,signX,2.6,signZ+.08,3.6,.78,horizontal?0:Math.PI/2)
    }
  }
  for(const s of sides) {
    road(s<0?'花柏路':'玉柏路',0,s*352,960,15)
    road(s<0?'水华路':'沪城环路',s*472,0,16,720)
  }
  road('尚电环路（西）',left,0,west.width_m_est,bottom-top)
  road('尚电环路（东）',right,0,10,bottom-top)
  for(const r of [north,south]) road(r.name,(left+right)/2,-r.north_m!,right-left+10,r.width_m_est)
  road('电力大道',260,-power.north_m!,230,power.width_m_est)
  road('动力大道',-101.5,-drive.north_m!,93,drive.width_m_est)
  road('',-240,-drive.north_m!,96,drive.width_m_est)
  road('',-199.8,265,9,174)
  road('',167,-48.6,280,15)
  g.group.add(groundMesh(streets,new T.MeshStandardMaterial({
    color:asphalt,map:texture('asphalt'),roughness:.9
  })))
  gateDrive(g)
  eastPlaza(g,p)
  g.box(0,.006,0,86,.01,82,paving)
  g.box(-97.2,.011,207,15,.011,51,paving)
  g.box(-104,.012,99,18,.01,144,paving)
  g.box(axis.east_m!,.011,102,axis.width_m_est,.012,140,paving)
  g.box(-13.5,.011,101,30,.012,82,paving)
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

  let index=0
  function plant(x:number,z:number,isLamp=false,clearance=2) {
    if(Math.abs(x-riverX(z))<19 || buildings.some(b=>Math.abs(x-b.x)<b.w/2+clearance && Math.abs(z-b.z)<b.d/2+clearance)) return
    if(sports.some(c=>Math.abs(x-c.x)<c.w/2+1 && Math.abs(z-c.z)<c.d/2+1)) return
    if(x>-39 && x<14 && z>30 && z<184) return
    if(route.slice(1).some((b,i)=>{
      const a=route[i]
      return x>=Math.min(a.x,b.x)-3 && x<=Math.max(a.x,b.x)+3 &&
             z>=Math.min(a.z,b.z)-3 && z<=Math.max(a.z,b.z)+3
    })) return
    if(isLamp) return lamp(p,lights,x,z)
    const size=4.6+Math.sin(++index*1.7)*.65
    p.box(x,2,z,.33,4,.33,'#71503b')
    const [shade,lit]=Math.abs(x-riverX(z))<38 ? ['#658747','#79944f'] :
      (Math.abs(z-bottom)<10 || (x>134 && Math.abs(z+8.1)<16)) ?
        ['#d7aa3c','#ecc24b'] : ['#416e3f','#507d44']
    const angle=index*2.4, dx=size*.28*Math.cos(angle), dz=size*.28*Math.sin(angle)
    p.add('crown',x,5.25,z,size*.88,size,size*.91,lit,angle)
    p.add('rock',x+dx,4.22,z+dz,size*.76,size*.73,size*.67,shade,angle)
    p.add('rock',x-dx,4.63,z-dz,size*.69,size*.78,size*.73,index%3?shade:lit,angle+1)
  }
  for(const s of sides) {
    for(let i=0;i<48;i++) {
      const x=left+8+i*10.2
      for(const z of [bottom+s*9,top+s*9]) plant(x,z,i%5===2)
      if(x>134) plant(x,-8.1+s*15,i%5===2)
    }
    for(let i=0;i<32;i++) {
      for(const x of [left+s*9,right+s*9]) plant(x,-163+i*10.5,i%5===1)
    }
    // Only 8.1 m from the centreline to the dorm facades. Keep the trunks clear.
    for(let i=0;i<7;i++) plant(-97.2+s*7.7,188+i*6,i%4===2,.3)
    for(let i=0;i<8;i++) plant(-104+s*7.8,76+i*9)
  }
  p.group.add(finishBatch(lights,'灯带',new T.MeshBasicMaterial()))
  return [g.finish('路网与冬涟河',false),p.finish('绿化、灯具与护栏')]
}
