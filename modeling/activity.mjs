// B4 Student Activity Center: 3 interlocking warm terracotta-red ceramic-panel volumes
// (Evidence: sup15, sup16, v2_t065, v1_t110/140/185/260, u_25-27):
//   A. North single-slope metal-roof bar (north 11.5m -> ridge 17.0m, 3 E-W skylights,
//      2F angled parallelogram windows, 3F deeply recessed warm-wood 3-bay window)
//   B. Central-South 17.5m terracotta theatre fly-tower (sunken roof well, 100% blind east wall,
//      south upper warm beige-tan inclined louver screen)
//   C. Southwest 2F step-down annex (8.8m, sunken roof well + vent, SW right-triangle corner window)
//   + Folded ship-prow river-facing West entrance facade with cantilevered inverted-triangle
//     terracotta fascia, recessed black-mullioned triangular glass curtain wall & 4 granite steps!
const tiles=['#A83B2A','#B2412F','#9E3626','#AC3E2D','#B54230','#993425']
const redDark='#7E2B1E', black='#22252A', wood='#C47E3E', silver='#C6C9C9'
const louverTan='#C2A66E', roofGrey='#8E9296', stone='#C5C4C0', glass='#36515D'

export function activity(m) {
  const zN=-23, zRidge=-4, zC=5, zS=21, xE=23, xMid=-5, xW_N=-21.5, xW_Prow=-24, xW_S=-22
  const roofA=z=>11.5+((z-zN)/(zRidge-zN))*5.5 // 11.5m at north (-23) -> 17.0m at ridge (-4)

  // Helper: textured vertical terracotta fluted wall panel along segment (x0,z0)->(x1,z1)
  // (viewer's left to right so outward normal follows right-hand rule!).
  function flutedWall(x0,z0,x1,z1,yBotFn,yTopFn,step=.42) {
    const len=Math.hypot(x1-x0,z1-z0), angle=Math.atan2(z0-z1,x1-x0)
    const f=m.facade(angle,x0,z0)
    const n=Math.max(1,Math.ceil(len/step))
    for(let i=0;i<n;i++) {
      const u=i*len/n, v=(i+1)*len/n
      const t0=i/n, t1=(i+1)/n
      const yb0=yBotFn(t0), yb1=yBotFn(t1), yt0=yTopFn(t0), yt1=yTopFn(t1)
      if(yt0<=yb0+.01 && yt1<=yb1+.01) continue
      const col=tiles[(i*5+Math.floor(i/3))%tiles.length]
      const r=i%4===0?.025:0
      m.panel([f.pos(u,yb0,r),f.pos(v,yb1,r),f.pos(v,yt1,r),f.pos(u,yt0,r)],col)
    }
  }

  // =========================================================================
  // 1. VOLUME A: North single-slope main bar (x: -21.5..-24 -> +23, z: -23..-4)
  // =========================================================================
  // Structural inner backing behind north windows & recessed west curtain wall.
  m.box(2,5.6,-13.5,41.5,11.2,17.2,redDark)
  // Silver standing-seam single-slope metal roof (tucked 0.35m below terracotta parapets).
  const rDrop=.35
  m.panel([
    [xW_N+.35,11.5-rDrop,zN+.35],
    [xW_Prow+.35,17.0-rDrop,zRidge],
    [xE-.35,17.0-rDrop,zRidge],
    [xE-.35,11.5-rDrop,zN+.35],
  ],silver)
  // Standing seam roof ribs running N-S & 3 EAST-WEST skylights (v1_t185, v2_t065).
  const slopeAngle=Math.atan2(5.5,zRidge-zN)
  for(let x=-20;x<=21.5;x+=1.8) {
    const zMid=(zN+zRidge)/2, yMid=roofA(zMid)-rDrop+.04
    m.box(x,yMid,zMid,.055,.06,18.4,'#AEB3B5',0,-slopeAngle,0)
  }
  for(const sx of [-11.5,0,11.5]) {
    const sz=-14.2, sy=roofA(sz)-rDrop+.24
    m.box(sx,sy,sz,6.6,.42,3.4,'#A5ACAD',0,-slopeAngle,0)
    m.box(sx,sy+.24,sz,6.1,.1,3.0,'#4B6775',0,-slopeAngle,0,'glass')
    for(let k=-2;k<=2;k++) m.box(sx+k*1.2,sy+.31,sz,.08,.08,3.0,silver,0,-slopeAngle,0)
  }

  // NORTH FACADE (z = -23, facing -Z: viewer's left is +X, right is -X -> trace xE -> xW_N).
  {
    const fN=m.facade(Math.PI,xE,zN)
    const nLen=xE-xW_N // 44.5m
    // Solid upper spandrel (10.2..11.5m), mid spandrel (6.2..7.2m), 1F-2F spandrel (3.4..4.0m)
    flutedWall(xE,zN,xW_N,zN,()=>10.2,()=>11.5)
    flutedWall(xE,zN,xW_N,zN,()=>6.2,()=>7.2)
    flutedWall(xE,zN,xW_N,zN,()=>3.4,()=>4.0)
    // End terracotta piers flanking 2F/3F
    flutedWall(xE,zN,xE-3.2,zN,()=>0,()=>11.5)
    flutedWall(xW_N+3.2,zN,xW_N,zN,()=>3.4,()=>11.5)
    // 1F (0..3.4m): recessed dark-framed glass gallery + square terracotta piers
    fN.box(nLen/2,0,1.6,nLen-3.4,3.4,.16,glass,'glass')
    for(let u=3.2;u<=nLen-1;u+=3.6) {
      fN.box(u,0,1.45,.12,3.4,.22,black)
      if(u<nLen-4) fN.box(u,0,0,.72,3.4,.72,'#A63A29')
    }
    // 2F (4.0..6.2m): 4 angled parallelogram/trapezoid slit windows (sup15, v1_t185, u_27)
    const bays2=[[4.5,11.5],[14.2,21.2],[23.8,30.8],[33.5,40.2]]
    let prev=3.2
    for(const [u0,u1] of bays2) {
      // Terracotta pier between angled windows
      m.panel([fN.pos(prev,4.0,0),fN.pos(u0,4.0,0),fN.pos(u0+.9,6.2,0),fN.pos(prev+.9,6.2,0)],tiles[0])
      // Slanted dark glass opening recessed 0.85m
      fN.box((u0+u1)/2+.45,4.0,.85,u1-u0,2.2,.14,glass,'glass')
      for(let k=1;k<4;k++) fN.box(u0+.45+(u1-u0)*k/4,4.0,.72,.1,2.2,.2,black)
      // Slanted reveals
      m.panel([fN.pos(u0,4.0,0),fN.pos(u0,4.0,.9),fN.pos(u0+.9,6.2,.9),fN.pos(u0+.9,6.2,0)],redDark)
      m.panel([fN.pos(u1,4.0,.9),fN.pos(u1,4.0,0),fN.pos(u1+.9,6.2,0),fN.pos(u1+.9,6.2,.9)],redDark)
      prev=u1
    }
    m.panel([fN.pos(prev,4.0,0),fN.pos(nLen-3.2,4.0,0),fN.pos(nLen-3.2,6.2,0),fN.pos(prev+.9,6.2,0)],tiles[1])

    // 3F (7.2..10.2m): Deeply recessed 3-bay ribbon window with warm ochre-wood reveals & 2 stout wood piers!
    const wStart=3.2, wEnd=nLen-3.2, wSpan=wEnd-wStart
    fN.box((wStart+wEnd)/2,7.2,1.25,wSpan,3.0,.14,glass,'glass')
    // Warm wood top/bottom/side deep reveals & 2 stout warm-wood piers splitting into 3 bays
    fN.box((wStart+wEnd)/2,7.2,0,wSpan,.22,1.3,wood)
    fN.box((wStart+wEnd)/2,9.98,0,wSpan,.22,1.3,wood)
    fN.box(wStart,7.2,0,.28,3.0,1.3,wood)
    fN.box(wEnd,7.2,0,.28,3.0,1.3,wood)
    for(const t of [1/3,2/3]) fN.box(wStart+wSpan*t,7.2,0,.95,3.0,1.3,wood)
    for(let i=1;i<18;i++) fN.box(wStart+wSpan*i/18,7.2,1.08,.09,2.8,.2,black)
    // Silver coping on north parapet
    fN.box(nLen/2,11.46,-.02,nLen,.12,.38,silver)
  }

  // =========================================================================
  // 2. VOLUME B: Central-South High Theatre Fly-Tower (x: -5..+23, z: -4..+21, h=17.5m)
  // =========================================================================
  m.box((xMid+xE)/2,7.8,(zRidge+zS)/2,xE-xMid-.8,15.6,zS-zRidge-.8,redDark)
  // Sunken grey waterproof roof well (y=15.6m) behind 1.9m terracotta parapet walls (NO black cube!).
  m.box((xMid+xE)/2,15.62,(zRidge+zS)/2,xE-xMid-1.0,.12,zS-zRidge-1.0,roofGrey)
  // Concealed silver HVAC units & ducts inside the sunken roof well.
  for(const [hx,hz,hw,hd] of [[5,3,6.5,3.8],[14,5,5.5,3.4],[8,12,7.5,2.8]]) {
    m.box(hx,16.15,hz,hw,1.0,hd,'#B6BCBE')
  }
  // Parapet walls around Volume B sunken roof well (15.6..17.5m)
  for(const s of [-1,1]) {
    m.box((xMid+xE)/2,16.55,s>0?zS-.3:zRidge+.3,xE-xMid,1.9,.6,tiles[0])
    m.box(s>0?xE-.3:xMid+.3,16.55,(zRidge+zS)/2,.6,1.9,zS-zRidge,tiles[1])
  }
  // West face of Volume B exposed above the sloped prow & Volume C (x = xMid = -5, z: -4..+21)
  flutedWall(xMid,zRidge,xMid,zS,()=>8.5,()=>17.5)
  // North face of Volume B parapet lip (17.0..17.5) along ridge z = -4
  flutedWall(xE,zRidge,xMid,zRidge,()=>16.6,()=>17.5)

  // EAST FACADE (x = +23, facing +X: viewer's left is +Z, right is -Z -> trace zS -> zN)
  // 100% WINDOWLESS sculpted terracotta-red wall with right-trapezoid top profile (v1_t260)!
  flutedWall(xE,zS,xE,zRidge,()=>0,()=>17.5)
  flutedWall(xE,zRidge,xE,zN,()=>0,t=>17.0-5.5*t)
  // Subtle silver coping along east top edge
  m.box(xE,17.52,(zRidge+zS)/2,.45,.12,zS-zRidge,silver)
  m.box(xE,14.28,(zN+zRidge)/2,.45,.12,Math.hypot(zRidge-zN,5.5),silver,0,-slopeAngle,0)

  // SOUTH FACADE of Volume B (z = +21, facing +Z: trace xMid -> xE)
  flutedWall(xMid,zS,xE,zS,()=>0,()=>8.8)
  flutedWall(xMid,zS,xE,zS,()=>16.3,()=>17.5)
  flutedWall(xMid,zS,xMid+2.5,zS,()=>8.8,()=>16.3)
  flutedWall(xE-2.5,zS,xE,zS,()=>8.8,()=>16.3)
  // Upper recessed dark structural ribs + distinctive warm beige-tan inclined louver screen (v1_t140/t185)!
  const fSB=m.facade(0,xMid,zS)
  const sbSpan=xE-xMid-5
  fSB.box((xE-xMid)/2,8.8,1.1,sbSpan,7.5,.2,'#34393E')
  for(let y=9.1;y<=16.0;y+=.45) {
    fSB.box((xE-xMid)/2,y,.42-(y-8.8)*.03,sbSpan,.16,.48,louverTan)
  }
  for(let i=0;i<=8;i++) fSB.box(2.5+sbSpan*i/8,8.8,.55,.16,7.5,.55,'#8B7349')

  // =========================================================================
  // 3. VOLUME C: Southwest 2F Step-Down Low Annex (x: -22..-5, z: +5..+21, h=8.8m)
  // =========================================================================
  // Inner structural core receded 1.1m inside xW_S so the recessed SW corner triangle glass is 100% visible!
  m.box((xW_S+1.1+xMid)/2,3.9,(zC+zS)/2,xMid-(xW_S+1.1)-.2,7.8,zS-zC-.9,redDark)
  // Sunken grey flat roof (y=7.8m) + SOLID 4-sided 0.55m terracotta parapet walls (zero back-face holes!)
  m.box((xW_S+xMid)/2,7.82,(zC+zS)/2,xMid-xW_S-.9,.16,zS-zC-.9,roofGrey)
  // Solid 3D parapet walls around Volume C roof (y=7.8..8.8m) + continuous silver coping
  m.box((xW_S+xMid)/2,8.32,zS-.28,xMid-xW_S,1.02,.56,tiles[0])
  m.box((xW_S+xMid)/2,8.32,zC+.28,xMid-xW_S,1.02,.56,tiles[1])
  m.box(xW_S+.28,8.32,(zC+zS)/2,.56,1.02,zS-zC,tiles[2])
  m.box((xW_S+xMid)/2,8.85,zS-.28,xMid-xW_S,.1,.62,silver)
  m.box(xW_S+.28,8.85,(zC+zS)/2,.62,.1,zS-zC,silver)
  m.box(-11.5,8.55,12.5,3.6,1.45,3.6,'#DFE1DF')
  for(const ax of [-16.5,-14.8,-13.1]) m.box(ax,8.18,16.5,1.1,.72,.8,'#E2E4E2')
  // Volume C south wall (z = +21, x: -22..-5)
  flutedWall(xW_S,zS,xMid,zS,()=>0,()=>8.8)
  // Volume C west wall (x = -22, z: +5..+21) with iconic SW south-end right-triangle window (low N -> high S, sup15)!
  flutedWall(xW_S,zC,xW_S,12.2,()=>0,()=>8.8)
  flutedWall(xW_S,12.2,xW_S,18.4,t=>3.6*t,()=>8.8)
  flutedWall(xW_S,18.4,xW_S,zS,()=>3.2,()=>8.8)
  {
    const fCW=m.facade(-Math.PI/2,xW_S,zC)
    // Right-triangle diagonal glass window at south corner (u=7.2..13.4, height 0 -> 3.6m matching sup15!)
    const p=(u,y)=>fCW.pos(u,y,.42)
    m.panel([p(7.2,0),p(13.4,0),p(13.4,3.6)],glass,'glass')
    for(let u=8.8;u<13.3;u+=1.5) fCW.box(u,0,.26,.1,3.6*((u-7.2)/6.2),.22,black)
    m.box(...fCW.pos(10.3,1.8,.26),Math.hypot(6.2,3.6),.14,.28,black,-Math.PI/2,0,Math.atan2(3.6,6.2))
    // Adjacent small rectangular glazed side door/window (u=13.4..15.6)
    fCW.box(14.5,0,.38,2.1,3.1,.14,glass,'glass')
    fCW.box(14.5,3.1,.24,2.3,.12,.3,black)
  }

  // =========================================================================
  // 4. FOLDED RIVER-FACING WEST ORIGAMI ENTRANCE FACADE + SEALED MID-ROOF SLOPE
  // =========================================================================
  // Seal the sloped roof over the south plunging prow (x: prow..xMid, z: -4..+5, dropping 17.0m -> 8.8m)!
  m.panel([
    [xW_Prow+.2,16.85,zRidge],
    [xW_S+.2,8.75,zC],
    [xMid,8.75,zC],
    [xMid,16.85,zRidge]
  ],silver)
  // Thick terracotta roof parapet edge along both west origami roofline slopes (no paper-thin edge!)
  {
    const d1=Math.hypot(xW_Prow-xW_N,zRidge-zN), a1=Math.atan2(zN-zRidge,xW_Prow-xW_N)
    const p1=Math.atan2(5.5,d1)
    m.box((xW_N+xW_Prow)/2+.3,14.25,(zN+zRidge)/2,.65,.45,Math.hypot(d1,5.5),tiles[0],a1+Math.PI/2,-p1,0)
    const d2=Math.hypot(xW_S-xW_Prow,zC-zRidge), a2=Math.atan2(zRidge-zC,xW_S-xW_Prow)
    const p2=Math.atan2(-8.2,d2)
    m.box((xW_Prow+xW_S)/2+.3,12.9,(zRidge+zC)/2,.65,.45,Math.hypot(d2,8.2),tiles[0],a2+Math.PI/2,-p2,0)
  }
  // Segment 1 (North half): (-21.5, -23) -> (-24.0, -4)
  //   Top: 11.5m -> 17.0m; Bottom overhang: 3.5m -> 7.8m
  flutedWall(xW_N,zN,xW_Prow,zRidge,t=>3.5+4.3*t,t=>11.5+5.5*t)
  // Segment 2 (South plunging prow): (-24.0, -4) -> (-22.0, +5)
  //   Top: 17.0m -> 8.8m (~38° plunge!); Bottom overhang: 7.8m -> 0.0m (lands at grade!)
  flutedWall(xW_Prow,zRidge,xW_S,zC,t=>7.8*(1-t),t=>17.0-8.2*t)

  // Deeply recessed (~3.2m inward) black-mullioned triangular glass curtain wall + terracotta soffit hood!
  const inset=3.2
  const wSegs=[
    {a:[xW_N,zN], b:[xW_Prow,zRidge], yb0:3.5, yb1:7.8},
    {a:[xW_Prow,zRidge], b:[xW_S,zC], yb0:7.8, yb1:0.0}
  ]
  for(const {a,b,yb0,yb1} of wSegs) {
    const len=Math.hypot(b[0]-a[0],b[1]-a[1]), angle=Math.atan2(a[1]-b[1],b[0]-a[0])
    const f=m.facade(angle,a[0],a[1])
    // Terracotta soffit underside connecting overhanging fascia back to recessed glass plane
    m.panel([f.pos(0,yb0,0),f.pos(0,yb0,inset),f.pos(len,yb1,inset),f.pos(len,yb1,0)],redDark)
    // Recessed full-height glass curtain wall
    const gPts=[f.pos(0,0,inset),f.pos(len,0,inset)]
    if(yb1>.05) gPts.push(f.pos(len,yb1,inset))
    if(yb0>.05) gPts.push(f.pos(0,yb0,inset))
    m.panel(gPts,glass,'glass')
    // Vertical & horizontal black mullions
    for(let u=1.4;u<len-.6;u+=1.6) {
      const hCur=yb0+(yb1-yb0)*(u/len)
      if(hCur>.2) f.box(u,0,inset-.14,.11,hCur,.22,black)
    }
    for(let y=1.6;y<7.5;y+=1.6) {
      const u0=yb0>=y?0:len*(y-yb0)/(yb1-yb0)
      const u1=yb1>=y?len:len*(y-yb0)/(yb1-yb0)
      if(u1-u0>.5) f.box((u0+u1)/2,y,inset-.14,u1-u0,.1,.22,black)
    }
    // Central entrance glass doors near the prow apex
    const doorU=yb1>yb0?len-3.2:2.6
    f.part('doors',doorU,0,inset-.12,'#5c7781',1.55,1.15,1,'glass')
    f.part('jambs',doorU,0,inset-.2,black,1.55,1.15)
    f.box(doorU,3.15,inset-.22,4.1,.14,.3,black)
  }

  // 4 broad light-grey granite entrance steps following the folded west threshold!
  function outNorm([x0,z0],[x1,z1]) {
    const l=Math.hypot(x1-x0,z1-z0)
    return [(z0-z1)/l,(x1-x0)/l] // points west (-X) for N->S trace
  }
  const n1=outNorm([xW_N,zN],[xW_Prow,zRidge]), n2=outNorm([xW_Prow,zRidge],[xW_S,zC])
  const sc=1+n1[0]*n2[0]+n1[1]*n2[1]
  const mitre=[(n1[0]+n2[0])/sc,(n1[1]+n2[1])/sc]
  const start=[xW_N+(xW_Prow-xW_N)*.22, zN+(zRidge-zN)*.22]
  const fold=[xW_Prow,zRidge], end=[xW_S,zC]
  const stepEdge=(r,y)=>[start,fold,end].map(([x,z],i)=>{
    const [dx,dz]=[n1,mitre,n2][i]
    return [x+r*dx,y,z+r*dz]
  })
  for(let j=0;j<4;j++) {
    const r=2.0-j*.5, next=j===3?-inset:r-.5, y=.15*(j+1)
    const low=stepEdge(r,y-.15), front=stepEdge(r,y), back=stepEdge(next,y)
    for(let k=0;k<2;k++) {
      m.panel([low[k],low[k+1],front[k+1],front[k]],stone)
      m.panel([front[k],front[k+1],back[k+1],back[k]],stone)
    }
  }
}
