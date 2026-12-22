import * as T from 'three'
import { Batch, stone, white } from './geometry.ts'
import { buildings, bridges, deckHeight, halfRiver, pools, river, riverX, roads, route } from './layout.ts'

const asphalt='#505761', paving='#cecfc7', iron='#27393e', blue='#179be2'
const sides=[-1,1]
const tau=Math.PI*2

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
  c.fillStyle='#bb5343'
  c.fill()
  oval(36.5)
  c.fillStyle='#659850'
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
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  const field=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshLambertMaterial({map,alphaTest:.5}))
  field.rotation.x=-Math.PI/2
  field.position.set(x,.035,z)
  field.receiveShadow=true
  return field
}

function waterways(ground:Batch, props:Batch) {
  // Horizontal offsets match the riverX collision test, even at bends.
  function ribbon(offset:number,width:number,y:number,color:string) {
    const vertices:number[]=[]
    for(let i=1;i<river.length;i++) {
      const [a,b]=river[i-1], [x,z]=river[i]
      const l=offset-width/2,r=offset+width/2
      vertices.push(a+l,y,b,x+l,y,z,a+r,y,b, a+r,y,b,x+l,y,z,x+r,y,z)
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    geo.computeVertexNormals()
    const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({color}))
    mesh.receiveShadow=true
    ground.group.add(mesh)
  }
  ribbon(0,2*halfRiver,.046,'#55a8b4')
  for(const s of sides) {
    ribbon(s*(halfRiver+2.35),3.5,.047,blue)
    ribbon(s*(halfRiver+.3),.65,.052,stone)
    for(let z=-326;z<325;z+=3) {
      if(bridges.some(b=>Math.abs(b.z-z-1.5)<b.width/2+1.5)) continue
      const x=riverX(z)+s*(halfRiver+.32)
      props.box(x,.54,z,.13,1.05,.13,iron)
      for(const y of [.46,.98]) props.line(x,z,riverX(z+3)+s*(halfRiver+.32),z+3,y,.055,.055,iron)
    }
  }
  for(const {x,z,w,d} of pools) {
    ground.box(x,.023,z,w+1.6,.06,d+1.6,stone)
    ground.box(x,.05,z,w,.02,d,'#4f98a5')
    for(let i=0;i<92;i++) {
      const u=x+Math.sin(i*7.3)*9.5, v=z+Math.cos(i*2.8)*11.5
      ground.disk(u,.068+i*.0001,v,.55+i%4*.26,.015,.75,i%3?'#548d55':'#8eb557')
      if(i%9===0) ground.add('rock',u,.15,v,.29,.21,.3,'#ffd2c9')
    }
  }
  for(const b of bridges) {
    const {west,east,z,width,arch}=b
    const count=arch?24:Math.ceil((east-west)/3)
    const stride=(east-west)/count
    for(let i=0;i<count;i++) {
      const a=west+i*stride,x=a+stride/2,h=deckHeight(b,a),rise=deckHeight(b,a+stride)-h
      const angle=Math.atan2(rise,stride),len=Math.hypot(stride,rise)+.014
      const mid=h+rise/2
      ground.box(x,mid-.12,z,len,.24,width,arch?stone:asphalt,0,angle)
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

function plaza(g:Batch,p:Batch,cx:number,flowers:boolean) {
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
    if(!flowers && i%4===0) {
      p.box(x,.57,v,.38,1.14,.38,iron)
      p.box(x,1.01,v,.41,.34,.41,'#ffda82')
    }
  }
}

export function landscape() {
  const g=new Batch(),p=new Batch()
  const [south,axis,west,north,power,drive]=roads
  const left=west.east_m!, right=307, top=-north.north_m!, bottom=-south.north_m!
  g.box(0,-.55,0,960,1.1,720,'#91b574')
  function road(name:string,x:number,z:number,w:number,d:number) {
    const horizontal=w>d
    const length=Math.max(w,d), width=Math.min(w,d)
    const strip=(offset:number,y:number,size:number,color:string,pos=0,len=length)=>{
      if(horizontal) g.box(x+pos,y,z+offset,len,.008,size,color)
      else g.box(x+offset,y,z+pos,size,.008,len,color)
    }
    strip(0,.009,width+4,paving)
    strip(0,.018,width,asphalt)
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
  road('电力大道',299,-power.north_m!,346,power.width_m_est)
  road('动力大道',-74,-drive.north_m!,148,drive.width_m_est)
  road('',-199.8,265,9,174)
  road('',167,-48.6,280,15)
  g.box(420,.014,-8.1,90,.006,54,paving)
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
  plaza(g,p,route[1].x,false)
  plaza(g,p,route[3].x,true)
  waterways(g,p)
  g.group.add(track())

  let index=0
  function plant(x:number,z:number,lamp=false) {
    if(Math.abs(x-riverX(z))<19 || buildings.some(b=>Math.abs(x-b.x)<b.w/2+2 && Math.abs(z-b.z)<b.d/2+2)) return
    if(x>-39 && x<14 && z>30 && z<184) return
    if(route.slice(1).some((b,i)=>{
      const a=route[i]
      return x>=Math.min(a.x,b.x)-3 && x<=Math.max(a.x,b.x)+3 &&
             z>=Math.min(a.z,b.z)-3 && z<=Math.max(a.z,b.z)+3
    })) return
    if(lamp) {
      p.box(x,2.67,z,.15,5.34,.15,iron)
      p.box(x,.42,z,.34,.84,.34,iron)
      p.box(x,5.12,z,2.24,.11,.13,iron)
      for(const s of sides) {
        p.box(x+s*.91,4.85,z,.38,.52,.38,'#ffdf9e')
        p.box(x+s*.91,5.13,z,.54,.12,.54,iron)
        p.box(x+s*.91,4.57,z,.43,.09,.43,iron)
      }
      return
    }
    const size=4.6+Math.sin(++index*1.7)*.65
    p.box(x,2,z,.33,4,.33,'#71503b')
    p.add('crown',x,4.8,z,size,size*1.1,size,['#527f44','#649048','#42764d','#d9ad3d','#699d50'][index%5])
    p.add('rock',x+.6,5.6,z-.34,size*.74,size*.74,size*.8,index%5===3?'#f3ca4c':'#80aa54')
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
    for(let i=0;i<7;i++) plant(-97.2+s*6.5,188+i*6,i%4===2)
    for(let i=0;i<9;i++) plant(-104+s*7,65+i*9,i%4===0)
  }
  return [g.finish('路网与冬涟河',false),p.finish('绿化、灯具与护栏')]
}
