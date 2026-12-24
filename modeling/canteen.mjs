import {solar} from './roof.mjs'

const mainBrick='#5B6066', lightBrick='#7D8389', louver='#B5AEA2', soffit='#E4E2DA'
const frame='#2E3338', glass='#48606E', warm='#C89F68', clear='#94B0B8'
const metal='#C2C8CA', timber='#7A4E3E', roof='#4D5156'

// Facade coordinates: u to the right, y at the bottom, r inward from the face.
function glazing(f,u,y,r,w,h,panes,lit=false) {
  f.box(u,y,r,w,h,.11,frame)
  const pitch=(w-.08)/panes
  for(let i=0;i<panes;i++) {
    const x=u-w/2+.04+pitch*(i+.5), a=x-pitch/2+.04, b=x+pitch/2-.04
    const color=lit && i%3!==1 ? warm : glass
    f.pane(a,b,y+.09,y+h-.09,r-.012,color,color===warm?'warm':'glass')
  }
  if(panes>=3) {
    for(let j=1;j<panes;j++)
      f.box(u-w/2+.04+pitch*j,y,r-.045,.065,h,.055,frame)
  }
  f.box(u,y+h*.77,r-.035,w,.065,.04,frame)
}

function rail(f,u,y,r,w,h=1) {
  f.box(u,y,r,w,h,.055,clear,'clear')
  f.box(u,y+h,r-.018,w,.055,.09,metal)
}

function steps(f,u,r,w) {
  for(let i=0;i<3;i++) f.box(u,0,r-1.2+i*.4,w,.12*(i+1),.4,lightBrick)
}

// Extrude a trapezoid with independent bottom and top elevations at each end.
function slope(m,f,a,b,lo,hi,r,depth,color,mat) {
  const face=t=>[f.pos(a,lo[0],t),f.pos(b,lo[1],t),f.pos(b,hi[1],t),f.pos(a,hi[0],t)]
  const front=face(r), back=face(r+depth)
  m.panel(front,color,mat)
  m.panel([...back].reverse(),color,mat)
  for(let i=0;i<4;i++) {
    const j=(i+1)%4
    m.panel([front[i],back[i],back[j],front[j]],color,mat)
  }
}

function stair(m,f,runs,depth,top,wall=lightBrick) {
  for(const [a,b,start,end,count] of runs) {
    const tread=(b-a)/count, rise=(end-start)/count
    const base0=Math.max(0,start-.32), base1=end-.32
    for(let i=0;i<count;i++) {
      const y=start+rise*(i+1)
      const lo=i===0 && start===0 ? 0 : base0+(base1-base0)*((i+1)/count)
      f.box(a+(i+.5)*tread,lo,.30,tread,Math.max(.02,y-lo),depth-.30,soffit)
    }
    const level=h=>[start+h,end+h]
    if(start>0) slope(m,f,a,b,[base0,base1],[start-.08,end-.08],.30,depth-.30,soffit)
    else slope(m,f,a+tread,b,[base0+(base1-base0)/count,base1],[rise-.01,end-.08],.30,depth-.30,soffit)
    slope(m,f,a,b,[base0,base1],level(.48),.01,.28,wall)
    slope(m,f,a,b,level(.48),level(1.23),.12,.055,clear,'clear')
    slope(m,f,a,b,level(1.23),level(1.30),.1,.095,metal)
    // 2.85 m at the nosing line leaves over 2.6 m above each tread.
    slope(m,f,a,b,level(2.85),level(3),0,depth,soffit)
    slope(m,f,a,b,level(3),[top,top],0,depth,mainBrick)
  }
}

export function canteen(m,{w,d}) {
  const a=w/2,b=d/2,bevel=16.7,diag=z=>a-bevel*(z+b)/d
  const plane=(y,points,color)=>m.panel(points.map(([x,z])=>[x,y,z]),color)
  const face=(angle,x,z)=>{
    const f=m.facade(angle,x,z)
    f.pane=(l,r,low,high,t,color,mat)=>m.panel([
      f.pos(l,low,t),f.pos(r,low,t),f.pos(r,high,t),f.pos(l,high,t)
    ],color,mat)
    return f
  }
  const west=face(-Math.PI/2,-a,0), south=face(0,0,b), north=face(Math.PI,0,-b)
  const east=face(Math.atan2(d,bevel),diag(b),b)
  const length=Math.hypot(d,bevel), along=z=>(b-z)*length/d
  function parapet(f,u,width,y=12.6,h=1.25) {
    f.box(u,y,0,width,h-.065,.38,mainBrick)
    f.box(u,y+h-.065,-.025,width,.065,.43,frame)
  }

  // Northwest stair and uninterrupted return into the covered gallery.
  west.box(-25.925,0,0,4.85,12.6,3.25,mainBrick)
  west.sign('C10',-26.4,5.8,-.025,1.15,4.6,'#1E2228')
  west.box(-17.75,0,2.8,11.5,8.4,.35,mainBrick)
  stair(m,west,[[-23.5,-17.75,0,2.1,12],[-17.75,-12,2.1,4.2,12]],2.8,8.4)
  slope(m,west,-23.5,-17.75,[0,0],[.05,1.82],.26,2.54,lightBrick)
  slope(m,west,-17.75,-15.15,[0,0],[1.82,2.75],.26,2.54,lightBrick)
  glazing(west,-13.575,.25,.29,3.15,2.44,3)
  west.box(-13.575,0,.42,3.15,2.7,2.38,lightBrick)
  west.box(6.75,0,3.14,37.5,8.4,.25,mainBrick)
  for(let i=0;i<3;i++) {
    const z=-5.75+12.5*i
    west.box(z-6.05,0,2.8,.4,8.1,.45,lightBrick)
    glazing(west,z+.2,.36,3,12.1,3.45,8)
    glazing(west,z+.2,4.23,3,12.1,3.8,8,true)
  }
  glazing(west,1,.36,2.87,3.6,2.85,4)
  steps(west,1,2.87,6.8)
  west.box(6.75,4,0,37.5,.2,3.2,soffit)
  west.box(.675,4,-.01,25.35,.95,.32,lightBrick)
  rail(west,.675,4.95,.09,25.35)
  west.box(6.75,8.29,0,37.5,.11,3.2,soffit)
  for(let i=0;i<5;i++) west.box(-11.8+i*6.22,8.1,0,.24,.28,3,soffit)

  // Deep reveals on the third floor. Leave the south cheek open.
  west.box(-18.5,8.4,0,10,4.2,2.9,mainBrick)
  west.box(6.425,8.4,.52,39.85,4.2,.25,mainBrick)
  west.box(6.425,8.4,0,39.85,.55,.56,mainBrick)
  west.box(6.425,11.95,0,39.85,.65,.56,mainBrick)
  let edge=-13.5
  for(let i=0;i<=12;i++) {
    const z=i===12?25:-12+i*33.5/11, width=i===12?2.6:1.15
    const left=z-width/2
    west.box((edge+left)/2,8.95,0,left-edge,3,.55,mainBrick)
    glazing(west,z,8.95,.39,width,3,i===12?3:1)
    west.box(z,8.95,-.025,width,.08,.56,metal)
    edge=z+width/2
  }
  parapet(west,0,d)

  // Recessed south service frontage and the two-storey sun screen.
  south.box(-7.6,0,2.16,35.8,4.2,.3,lightBrick)
  for(let i=0;i<8;i++) {
    const x=-23.2+i*4.25
    south.box(x-1.96,0,2,.34,4.2,.25,lightBrick)
    glazing(south,x+.17,i%4===0?.08:.52,2.03,3.91,i%4===0?3.7:3.26,3)
  }
  south.box(-7.6,4.2,0,35.8,.12,2,soffit)
  south.box(-9.65,4.32,0,31.7,.58,2,mainBrick)
  // Keep the stair throat open beneath the west jamb.
  south.box(-26.2,8.4,0,1.6,4.2,.35,mainBrick)
  for(const y of [7.9,10.7]) south.box(-26.2,y,.35,1.6,.22,1.65,frame)
  south.box(-8.65,4.9,1.95,29.7,7.7,.25,mainBrick)
  for(const [y,h] of [[4.9,3.42],[8.53,4.07]]) {
    const left=y<8?-23.5:-25.2
    glazing(south,(left+6.2)/2,y,1.8,6.2-left,h,18,true)
    for(let i=0;i<35;i++) south.box(-24.8+i*.9,y,.11,.14,h,.36,louver)
  }
  south.box(-9.5,8.32,0,31.4,.21,1.85,frame)
  south.box(-8.35,12.6,0,37.3,.4,2,mainBrick)
  parapet(south,-8.35,37.3,13,.85)
  south.box(8.25,4.32,0,4.1,.33,3.35,lightBrick)
  glazing(south,8.25,4.65,3.25,4.1,3.75,4)
  south.box(8.25,8.4,0,4.1,.14,3.55,soffit)
  south.box(8.25,8.54,0,4.1,4.06,3.55,mainBrick)
  parapet(face(Math.PI/2,10.3,b),1.775,3.55)
  for(const x of [6.27,10.23]) south.box(x,4.65,.06,.14,3.75,3.1,frame)

  // Riverside and north elevations.
  east.box(length/2,0,.42,length,8.4,.24,mainBrick)
  for(const [y,h] of [[0,.6],[3.72,1.3],[7.62,.78]])
    east.box(length/2,y,0,length,h,.45,mainBrick)
  const bay=length/12
  for(let i=0;i<12;i++) {
    const u=bay*(i+.5)
    east.box(u-bay/2+.21,.6,0,.42,3.12,.48,mainBrick)
    glazing(east,u+.21,.6,.22,bay-.42,3.12,3)
    const n=i%2?3:2
    let last=u-bay/2
    for(let j=0;j<n;j++) {
      const x=u+(j-(n-1)/2)*1.32, left=x-.475
      east.box((last+left)/2,5.02,0,left-last,2.6,.45,mainBrick)
      glazing(east,x,5.02,.28,.95,2.6,1)
      east.box(x,5.02,0,.95,.07,.39,metal)
      last=x+.475
    }
    east.box((last+u+bay/2)/2,5.02,0,u+bay/2-last,2.6,.45,mainBrick)
  }
  for(const u of [-24.75,24.75]) north.box(u,0,0,4.5,12.6,.62,mainBrick)
  north.box(0,0,.48,45,12.6,.28,mainBrick)
  for(const [y,h] of [[0,.4],[3.75,1.18],[7.85,1.28],[12.05,.55]])
    north.box(0,y,0,45,h,.52,mainBrick)
  for(let i=0;i<12;i++) {
    const u=(i-5.5)*3.75
    north.box(u-1.6,.4,0,.55,12.2,.5,mainBrick)
    glazing(north,u+.275,.4,.25,3.2,3.35,3)
    for(const y of [4.93,9.13]) {
      north.box(u+.275,y,0,.44,2.92,.5,mainBrick)
      for(const offset of [-.91,.91]) glazing(north,u+.275+offset,y,.32,1.38,2.92,1)
    }
  }
  glazing(north,7.5,.05,-.03,6.6,3.62,6,true)
  north.box(7.5,3.7,-1.25,7,.18,1.5,soffit)
  parapet(north,0,w)

  // L-shaped roof and the open deck, wound upwards in XZ.
  const cut=-12.35, end=diag(cut), join=along(cut), seEnd=diag(24.8)
  plane(13,[[-a,-b],[-a,b],[6.8,b],[6.8,-b]],roof)
  plane(13,[[6.8,-b],[6.8,cut],[end,cut],[a,-b]],roof)
  plane(13,[[6.8,24.8],[6.8,b],[10.3,b],[10.3,24.8]],roof)
  plane(8.4,[[6.8,cut],[6.8,24.8],[seEnd,24.8],[end,cut]],timber)
  plane(8.4,[[10.3,24.8],[10.3,b],[seEnd,24.8]],mainBrick)
  const span=join-along(24.8), center=join-span/2
  east.box(center,8.4,0,span,.25,.32,mainBrick)
  rail(east,center,8.65,.12,span,1.1)
  const capSouth=face(0,(10.3+seEnd)/2,24.8)
  capSouth.box(0,8.4,0,seEnd-10.3,.25,.32,mainBrick)
  rail(capSouth,0,8.65,.12,seEnd-10.3,1.1)
  const bar=face(Math.PI/2,6.8,24.8), width=24.8-cut
  bar.box(width/2,8.4,.18,width,4.2,.3,mainBrick)
  for(let i=0;i<5;i++) glazing(bar,(i+.5)*width/5,8.85,.04,width/5-.55,3.23,5,true)
  bar.box(width/2,12.2,-1.2,width,.16,1.45,soffit)
  parapet(bar,width/2,width)
  const wing=face(0,6.8,cut)
  wing.box((end-6.8)/2,8.4,.15,end-6.8,4.2,.28,mainBrick)
  glazing(wing,(end-6.8)/2,8.87,.01,end-7.6,3.22,8)
  parapet(wing,(end-6.8)/2,end-6.8)
  const wingLength=length-join, mid=(length+join)/2
  east.box(mid,8.4,.5,wingLength,4.2,.23,mainBrick)
  for(const [y,h] of [[8.4,.55],[11.95,.65]]) east.box(mid,y,0,wingLength,h,.55,mainBrick)
  for(let i=0;i<3;i++) {
    const u=join+(i+.5)*wingLength/3, side=(wingLength/3-1.15)/2
    for(const s of [-1,1]) east.box(u+s*(.575+side/2),8.95,0,side,3,.55,mainBrick)
    glazing(east,u,8.95,.37,1.15,3,1)
  }
  parapet(east,mid,wingLength)
  // Terrace stair pavilion tucked cleanly inside diagonal balustrade (x_max = 19.59 < diag(-9) = 21.30).
  glazing(face(0,17.4,-9),0,8.4,0,4.2,2.95,4)
  for(const s of [-1,1]) glazing(face(s*Math.PI/2,17.4+s*2.1,-10.675),0,8.4,0,3.35,2.95,3)
  m.box(17.4,11.425,-10.675,4.38,.15,3.53,soffit)

  // Southwest shops, recessed balcony and service bay.
  const shop=face(Math.PI,-35.475,13.35)
  shop.box(0,0,2.55,16.95,3.85,.22,lightBrick)
  glazing(shop,0,.36,2.4,16.55,3.43,10)
  glazing(shop,0,.36,2.28,3.2,2.72,4)
  shop.box(0,3.12,2.35,16.5,.47,.04,warm,'warm')
  steps(shop,0,2.4,10)
  shop.box(0,3.85,0,16.95,.35,2.8,soffit)
  shop.box(0,4.2,0,16.95,4.2,.48,mainBrick)
  glazing(shop,0,5.1,-.12,15.6,2.44,10)
  const outer=face(-Math.PI/2,-43.95,0)
  outer.box(21.875,0,0,12.25,4.2,.4,lightBrick)
  outer.box(20.85,4.2,0,15,4.2,.42,mainBrick)
  south.box(-39.725,0,.35,8.45,4.2,.48,lightBrick)
  for(const x of [-42.45,-39.58]) {
    south.box(x,2.56,.25,2.44,1,.12,frame)
    for(let i=0;i<6;i++) south.box(x,2.64+i*.15,.21,2.38,.045,.07,lightBrick)
    south.box(x,.48,0,1.18,.77,.38,soffit)
    south.box(x-.15,.57,-.01,.68,.58,.02,lightBrick)
  }
  south.box(-36.87,0,.27,1.45,2.78,.12,soffit)
  south.box(-39.725,4.2,0,8.45,.46,2.6,mainBrick)
  south.box(-39.725,7.95,0,8.45,.45,.35,mainBrick)
  south.box(-39.725,8.38,.35,8.45,.02,2.25,soffit)
  for(const x of [-43.7,-35.75]) south.box(x,4.66,0,.5,3.29,2.6,mainBrick)
  for(const x of [-41.5875,-37.8625]) glazing(south,x,4.66,2.4,3.725,3.72,3)
  rail(south,-39.725,4.66,.12,7.45)
  for(const x of [-42.5,-39.725,-36.95]) south.box(x,8.2,.35,.22,.25,2.05,soffit)
  west.box(19.475,4.2,0,12.25,4.2,.24,mainBrick)
  south.box(-31.25,0,2.8,8.5,8.4,.35,lightBrick)
  stair(m,south,[[-35.5,-31.8,0,2.1,12],[-31.8,-30.5,2.1,2.1,1],
    [-30.5,-27,2.1,4.2,12]],2.75,8.4,mainBrick)
  // Flush 2F landing slab aligned at y=4.20 with the main south soffit (zero overhang past u=-27.0).
  south.box(-25.75,4.2,0,2.5,.12,2.85,soffit)
  glazing(south,-25.75,4.32,2.75,2.5,3.18,2)
  south.box(-25.75,7.5,2.75,2.5,.9,.22,mainBrick)
  plane(8.4,[[-43.95,13.35],[-43.95,b],[-27,b],[-27,13.35]],roof)
  for(const f of [south,shop]) parapet(f,f===shop?0:-35.475,16.95,8.4,.2)
  parapet(outer,20.85,15,8.4,.2)

  // Mechanical plant and a single four-row photovoltaic array.
  solar(m,-2,13,-3,12,12)
  function unit(x,z,y=13) {
    m.box(x,y+.58,z,2,1.16,1.55,soffit)
    m.box(x,y+1.18,z,1.55,.05,1.18,frame)
    for(let i=-3;i<=3;i++) m.box(x+i*.2,y+1.22,z,.05,.04,1.15,metal)
  }
  m.box(-19,13.35,-3,1.2,.7,42,metal)
  for(const z of [-21,-10,2,14]) {
    unit(-21.5,z)
    m.box(-20,13.36,z,1.8,.48,.68,metal)
  }
  for(let i=0;i<6;i++) {
    const x=-13+i*3, z=i%2?22:13
    unit(x,z)
    m.box(x,13.32,(z+17.5)/2,.76,.55,4.5,metal)
  }
  m.box(-5.5,13.32,17.5,15.76,.56,.8,metal)
  for(const x of [12.5,18.5]) {
    unit(x,-22)
    m.box(x,13.31,-19.8,.76,.55,3.4,metal)
    m.box(x+1,13.31,-17.8,2.76,.55,.72,metal)
  }
  unit(-37,20,8.4)
}
