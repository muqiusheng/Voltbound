import {sides} from './roof.mjs'

const stone='#d4cec4', joint='#928c84', black='#25282c', white='#e5e6e2'
const east=Math.PI/2

function garden(m) {
  const grade=x=>1.09-.15*(x-3)
  function bed(width,depth,lift,color) {
    const pts=[]
    for(let j=0;j<=40;j++) {
      const a=Math.PI*j/40,x=3+depth*Math.sin(a)
      pts.push([x,grade(x)+lift,-width*Math.cos(a)])
    }
    m.panel([...pts].reverse(),color)
    for(let i=1;i<pts.length;i++) {
      const a=pts[i-1],b=pts[i]
      m.panel([[b[0],0,b[2]],[a[0],0,a[2]],a,b],color)
    }
  }
  bed(5.5,6.5,0,'#618440')
  bed(4.96,4.62,.048,'#8a2634')
  const letters=[
    ['11111','10000','10000','11111','00001','00001','11111'],
    ['10001','10001','10001','10001','10001','10001','01110'],
    ['11111','10000','10000','11110','10000','10000','11111'],
    ['11110','10001','10001','11110','10000','10000','10000']
  ]
  letters.forEach((rows,k)=>rows.forEach((line,j)=>{
    for(let i=0;i<5;i++) if(line[i]==='1') {
      const x=3.32+j*.342,z=(11.5-k*6-i)*.315
      m.box(x,grade(x)+.105,z,.35,.16,.317,(i+j)%3?'#b2cf47':'#c6d854',0,0,-Math.atan(.15))
    }
  }))
  function island(halfX,halfZ,r,y,color) {
    const pts=[]
    for(let k=0;k<4;k++) for(let j=0;j<=6;j++) {
      const a=-(k+j/6)*Math.PI/2
      pts.push([-18+(k===0||k===3?1:-1)*(halfX-r)+r*Math.cos(a),
        y,(k<2?-1:1)*(halfZ-r)+r*Math.sin(a)])
    }
    m.panel(pts,color)
    pts.forEach((a,i)=>{
      const b=pts[(i+1)%pts.length]
      m.panel([[a[0],0,a[2]],[b[0],0,b[2]],b,a],color)
    })
  }
  island(13.5,5.25,2.1,.24,'#b7b4a7')
  island(13.28,5.03,1.93,.48,'#3c632f')
  island(12.6,4.37,1.5,.51,'#9fae58')
  for(const t of sides) for(let j=0;j<36;j++) {
    const x=-29.6+j*.65
    const curve=u=>t*(2.52+.98*Math.sin(.37*u))
    for(const [w,y,c] of [[.84,.62,'#763a37'],[.48,.69,'#537b36']]) {
      const a=curve(x),b=curve(x+.65)
      m.panel([[x,y,a+w],[x+.65,y,b+w],[x+.65,y,b-w],[x,y,a-w]],c)
    }
  }
}

function motto(m,x,z) {
  const f=m.facade(east,x+2,z)
  const rim=[[-5.5,.12],[5.5,.12],[5.32,1.82],[4.4,2.75],[1.1,3.18],[-3.86,2.96],[-5.19,2.33]]
  const face=rim.map(([u,y])=>f.pos(.94*u,y*.9+.35,0))
  const back=rim.map(([u,y])=>f.pos(u,y+.28,3.9))
  m.panel(face,'#c9b49a')
  m.panel([...back].reverse(),'#a38d74')
  for(let i=0;i<rim.length;i++) {
    const j=(i+1)%rim.length
    const edge=k=>f.pos(rim[k][0],rim[k][1]+.28,.66)
    m.panel([face[i],edge(i),edge(j),face[j]],i%2?'#b9a189':'#b59b7f')
    m.panel([edge(i),back[i],back[j],edge(j)],'#9e876e')
  }
  f.sign('motto',0,1.22,-.026,8.77,1.16,'#a4251d')
}

export function gate(m,{x,z:gz}) {
  // Straight 90m x 10m 2-story stone colonnades running continuously from B1/B2 west walls
  // (world x=328 -> local -88) straight to 6-ribbed gate endwalls (world x=418 -> local +2).
  // Symmetric at local z = ±21.5 (33m clear boulevard between them, 4.1m daylight slot to B1/B2).
  for(const s of sides) {
    const cz=21.5*s
    const colStart=-88, colEnd=2, colLen=colEnd-colStart, colMid=(colStart+colEnd)/2
    // Flat 2F roof fascia & parapet slab (10m wide N-S, h=7.35..8.50m)
    m.box(colMid,7.925,cz,colLen,1.15,10,stone)
    m.box(colMid,7.44,cz,colLen-.12,.18,10.04,joint)
    m.box(colMid,8.56,cz,colLen,.12,10.08,'#b5afa5')
    // 14 evenly spaced pairs of stately 2-story square stone piers
    for(let i=0;i<14;i++) {
      const px=-86+i*6.5
      for(const t of sides) m.box(px,3.675,cz+t*4.1,1.15,7.35,1.15,stone)
      m.box(px,7.18,cz,1.1,.34,9.4,stone)
    }
    // Subtle tie beams bridging the 4.1m light slot to B1/B2 at x=328 (-88) and x=384 (-32)
    for(const tx of [-86,-34]) {
      m.box(tx,7.925,cz+s*7.1,4.2,1.1,4.4,stone)
      m.box(tx,3.675,cz+s*7.1,1.15,7.35,1.15,stone)
    }
    // Full 10m-wide open 6-ribbed stone gate endwall facing east (world x=418 -> local +2, sup5)
    const end=m.facade(east,colEnd,cz)
    end.box(0,0,0,10,.74,3.8,'#aaa599')
    for(let r=0;r<6;r++) end.box(-4.25+r*1.7,.74,.42,.54,6.62,1.18,stone)
    for(const t of sides) end.box(4.74*t,.74,1.1,.52,6.62,2.7,stone)
    end.box(0,7.06,.42,9.8,.32,1.25,stone)

    const booth=m.facade(east,9.2,s*14.8)
    booth.box(0,0,0,2.47,1,3.04,'#a4aaac')
    booth.box(0,1,.095,2.28,1.56,2.85,'#486373','glass')
    booth.box(0,2.56,-.17,2.81,.31,3.38,white)
    booth.box(0,2.87,-.21,2.89,.12,3.46,'#55595a')
    for(const t of sides) for(const r of [.015,2.86]) booth.box(t*1.14,1,r,.17,1.56,.17,white)
    for(const r of [.04,1.42,2.91]) booth.box(0,1,r,.078,1.56,.091,white)
    for(let j=0;j<12;j++) {
      const u=s*(5.68+j*.32)
      for(const t of sides) m.box(2.06+t*.04,.72,u,.065,1.23,.064,black,0,t*.32)
      m.box(2.06,.69,u,.17,1.29,.067,black)
      m.box(2.06,.13,u,.29,.24,.16,black)
    }
    m.box(2.06,.73,9.56*s,.47,1.46,.38,black)
    m.box(2.31,1.12,9.56*s,.04,.12,.29,'#dd493b')
    m.box(5.4,.56,13.4*s,.42,1.12,.42,'#d44b32')
    for(let j=0;j<12;j++) m.box(5.4,1.03,(13.4-.37*j)*s,.12,.16,.37,j%2?white:'#c72827')
  }
  for(const t of sides) m.box(6.8,1.62,-7.72+t*1.19,.084,3.24,.084,white)
  m.box(6.8,3.27,-7.72,2.71,.17,2.82,'#2962a7',0,0,-.087)
  const wall=m.facade(east,3,0)
  wall.box(0,0,0,11,.34,1.24,'#4b5157')
  wall.box(0,.34,.072,10.9,2.42,1.08,joint)
  for(let i=-2;i<=2;i++) wall.box(i*2.2,.34,0,2.177,2.46,1.2,i%2?'#c2c5c6':'#cccece')
  wall.sign('gate',0,1.19,-.022,9.58,1.31,'#162956')
  garden(m)
  // Motto stone relocated to East Ceremonial Plaza head at world (292, -6) west of East Ring Road!
  motto(m,292-x,-6-gz)
}
