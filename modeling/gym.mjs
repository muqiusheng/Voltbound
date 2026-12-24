import {sides} from './roof.mjs'

// D2 Comprehensive Gymnasium: inverted-trapezoid outward-cantilevering stone frame
// (top 76x47m, base 67x44m, h=17.5m), thick pale stone roof cornice enclosing
// 3 sunken rooftop outdoor tennis courts, asymmetric folded north stone frame (v1_t290, u_02, u_05).
export function gym(m,{w,d,h}) {
  const stone='#B2B0AA', stoneShade='#9A9892', dark='#42464B', louver='#555A60'
  const glass='#364C58', frame='#2B2F34', roofDeck='#4E8A64', courtBlue='#6FA8B5'
  const white='#E6E8E5', fenceGreen='#2F593D'
  const topW=w, topD=d, baseW=w-9, baseD=d-3
  const hw=y=>(baseW+(topW-baseW)*(y/h))/2
  const hd=y=>(baseD+(topD-baseD)*(y/h))/2
  const corniceBot=15.2, deckY=15.6

  // Helper: CCW panel from viewer's outside on North (-Z), South (+Z), East (+X), West (-X).
  const northWall=(xL,xR,y0,y1,zOff=0,col=stone,mat)=>{
    const z0=-hd(y0)+zOff, z1=-hd(y1)+zOff
    m.panel([[xR,y0,z0],[xL,y0,z0],[xL,y1,z1],[xR,y1,z1]],col,mat)
  }
  const southWall=(xL,xR,y0,y1,zOff=0,col=stone,mat)=>{
    const z0=hd(y0)-zOff, z1=hd(y1)-zOff
    m.panel([[xL,y0,z0],[xR,y0,z0],[xR,y1,z1],[xL,y1,z1]],col,mat)
  }
  const eastWall=(zN,zS,y0,y1,xOff=0,col=stone,mat)=>{
    const x0=hw(y0)-xOff, x1=hw(y1)-xOff
    m.panel([[x0,y0,zS],[x0,y0,zN],[x1,y1,zN],[x1,y1,zS]],col,mat)
  }
  const westWall=(zN,zS,y0,y1,xOff=0,col=stone,mat)=>{
    const x0=-hw(y0)+xOff, x1=-hw(y1)+xOff
    m.panel([[x0,y0,zN],[x0,y0,zS],[x1,y1,zS],[x1,y1,zN]],col,mat)
  }

  // 1. Recessed inner structural core & upper horizontal charcoal ribbon glazing on all 4 sides.
  m.box(0,7.7,0,baseW-3.2,15.4,baseD-3.2,dark)
  // Upper cantilevered dark glazing shell (y=9.2..15.25) tucked 0.55m inside outer stone cornice.
  northWall(-hw(15.2)+3.2,hw(15.2)-3.2,4.4,corniceBot+.05,.72,glass,'glass')
  southWall(-hw(15.2)+3.2,hw(15.2)-3.2,4.4,corniceBot+.05,.72,glass,'glass')
  eastWall(-hd(15.2)+2.4,hd(15.2)-2.4,9.0,corniceBot+.05,.72,glass,'glass')
  westWall(-hd(15.2)+2.4,hd(15.2)-2.4,4.4,corniceBot+.05,.72,glass,'glass')

  // Tight horizontal charcoal metal louvers across upper & mid glazed bands (all 4 faces).
  for(let y=9.6;y<=15.0;y+=.46) {
    const rw=hw(y)*2-3.4, rd=hd(y)*2-3.4
    m.box(0,y,-hd(y)+.42,rw,.12,.38,louver)
    m.box(0,y,hd(y)-.42,rw,.12,.38,louver)
    m.box(hw(y)-.42,y,0,.38,.12,rd,louver)
    m.box(-hw(y)+.42,y,0,.38,.12,rd,louver)
  }
  for(let y=4.8;y<=8.8;y+=.52) {
    const rw=hw(y)*2-6.5, rd=hd(y)*2-5.5
    m.box(0,y,-hd(y)+.55,rw,.11,.34,dark)
    m.box(0,y,hd(y)-.55,rw,.11,.34,dark)
    m.box(-hw(y)+.55,y,0,.34,.11,rd,dark)
  }

  // 2. Thick pale warm-grey stone perimeter roof cornice box-frame (y=15.2..17.5m, 4.5m wide ring).
  const frameW=4.5
  northWall(-hw(h),hw(h),corniceBot,h,0,stone)
  southWall(-hw(h),hw(h),corniceBot,h,0,stone)
  eastWall(-hd(h),hd(h),corniceBot,h,0,stone)
  westWall(-hd(h),hd(h),corniceBot,h,0,stone)
  // Top flat stone cornice ring (4 rectangles leaving sunken interior well).
  const inW=topW-2*frameW, inD=topD-2*frameW
  for(const s of sides) {
    m.box(0,h-.15,s*(topD-frameW)/2,topW,.3,frameW,stone)
    m.box(s*(topW-frameW)/2,h-.15,0,frameW,.3,inD,stone)
    // Inner parapet walls descending from h (17.5) down to sunken roof deck (15.6).
    m.box(0,(h+deckY)/2,s*inD/2,inW,h-deckY,.35,stoneShade)
    m.box(s*inW/2,(h+deckY)/2,0,.35,h-deckY,inD,stoneShade)
  }
  // Underside soffit of cantilevered roof cornice.
  for(const s of sides) {
    m.box(0,corniceBot+.15,s*(hd(corniceBot)-.4),topW-1,.3,1.2,stoneShade)
    m.box(s*(hw(corniceBot)-.4),corniceBot+.15,0,1.2,.3,topD-1,stoneShade)
  }

  // 3. Sunken rooftop 3 side-by-side N-S outdoor tennis courts (v1_t290/t305, v2_t095)!
  m.box(0,deckY-.12,0,inW,0.24,inD,roofDeck)
  for(let i=-1;i<=1;i++) {
    const cx=i*18.5
    m.box(cx,deckY+.03,0,11.2,.05,24.2,courtBlue)
    // White court lines & net.
    for(const s of sides) {
      m.box(cx,deckY+.065,s*12.0,11.2,.02,.12,white)
      m.box(cx+s*5.55,deckY+.065,0,.12,.02,24.2,white)
      m.box(cx+s*4.1,deckY+.065,0,.1,.02,24.2,white)
      m.box(cx,deckY+.065,s*6.4,8.2,.02,.1,white)
    }
    m.box(cx,deckY+.065,0,.1,.02,12.8,white)
    m.box(cx,deckY+.48,0,12.0,.76,.03,'#7A8688')
    m.box(cx,deckY+.90,0,12.0,.05,.05,white)
  }
  // 3m dark-green rooftop tennis perimeter fence frame (y=15.6..18.6m).
  const fw=inW-1.2, fd=inD-1.2
  for(const s of sides) {
    for(const fy of [deckY+1.5,deckY+2.95]) {
      m.box(0,fy,s*fd/2,fw,.08,.08,fenceGreen)
      m.box(s*fw/2,fy,0,.08,.08,fd,fenceGreen)
    }
    for(let x=-fw/2;x<=fw/2+.1;x+=6.5) m.box(x,deckY+1.5,s*fd/2,.1,3.0,.1,fenceGreen)
    for(let z=-fd/2;z<=fd/2+.1;z+=6.5) m.box(s*fw/2,deckY+1.5,z,.1,3.0,.1,fenceGreen)
  }

  // 4. NORTH FACADE (z = -hd(y), facing D3): Iconic asymmetric folded pale-stone frame (v1_t290, u_05)!
  // 4a. Northeast corner (+X): Outer edge tracks hw(y) seamlessly with East facade (ZERO corner tear!);
  //     inner edge folds inward to meet the bold horizontal mid-waist stone beam!
  const neBotOut=hw(0), neBotIn=hw(0)-7.6
  const neMidOut=hw(9.5), neMidIn=hw(9.5)-11.8
  const neTopOut=hw(corniceBot), neTopIn=hw(corniceBot)-6.8
  const zN=(y,off=0)=>-hd(y)+off
  // Lower NE slanted leg (outer edge stitched seamlessly to East corner pier)
  m.panel([[neBotOut,0,zN(0)],[neBotIn,0,zN(0)],[neMidIn,9.5,zN(9.5)],[neMidOut,9.5,zN(9.5)]],stone)
  // Inner side return bevels on lower NE leg
  m.panel([[neBotIn,0,zN(0)],[neBotIn,0,zN(0,1.6)],[neMidIn,9.5,zN(9.5,1.6)],[neMidIn,9.5,zN(9.5)]],stoneShade)
  // 5 signature horizontal dark reveal grooves on the NE lower leg (u_02 / u_05)
  for(let k=1;k<=5;k++) {
    const gy=k*1.65, t=gy/9.5
    const xL=neBotIn+(neMidIn-neBotIn)*t, xR=neBotOut+(neMidOut-neBotOut)*t
    m.panel([[xR-.04,gy,zN(gy,-.03)],[xL,gy,zN(gy,-.03)],[xL,gy+.16,zN(gy+.16,-.03)],[xR-.04,gy+.16,zN(gy+.16,-.03)]],dark)
  }
  // Upper NE outward-cantilevering leg y=9.5..15.2 seamlessly meeting roof cornice!
  m.panel([[neMidOut,9.5,zN(9.5)],[neMidIn,9.5,zN(9.5)],[neTopIn,corniceBot,zN(corniceBot)],[neTopOut,corniceBot,zN(corniceBot)]],stone)
  m.panel([[neMidIn,9.5,zN(9.5)],[neMidIn,9.5,zN(9.5,1.6)],[neTopIn,corniceBot,zN(corniceBot,1.6)],[neTopIn,corniceBot,zN(corniceBot)]],stoneShade)

  // 4b. Bold horizontal mid-waist stone beam running westward across ~72% of north facade (y=9.0..10.6m)
  const beamWest=-hw(9.8)+14.5
  m.box((neMidOut+beamWest)/2,9.8,zN(9.8,.6),neMidOut-beamWest,1.55,1.4,stone)

  // 4c. Northwest corner (-X): Full-height continuous outward-leaning leg (\) y=0..15.2 + inner shadow groove
  const nwBotOut=-hw(0), nwBotIn=-hw(0)+6.8
  const nwTopOut=-hw(corniceBot), nwTopIn=-hw(corniceBot)+6.2
  m.panel([[nwBotIn,0,zN(0)],[nwBotOut,0,zN(0)],[nwTopOut,corniceBot,zN(corniceBot)],[nwTopIn,corniceBot,zN(corniceBot)]],stone)
  m.panel([[nwBotIn,0,zN(0,1.6)],[nwBotIn,0,zN(0)],[nwTopIn,corniceBot,zN(corniceBot)],[nwTopIn,corniceBot,zN(corniceBot,1.6)]],stoneShade)
  // Vertical narrow dark reveal groove inside NW leg
  m.panel([[nwBotIn-1.1,0,zN(0,-.03)],[nwBotIn-1.38,0,zN(0,-.03)],[nwTopIn-1.38,corniceBot,zN(corniceBot,-.03)],[nwTopIn-1.1,corniceBot,zN(corniceBot,-.03)]],dark)

  // 4d. Ground-floor central projecting north entrance porch frame (y=0..4.5m, width ~42m, u_05)
  const pz=zN(0,-1.45)
  m.box(-2,4.15,pz+.75,42,.72,2.1,stone)
  for(const s of sides) m.box(-2+s*20.4,2.1,pz+.75,1.3,4.2,2.1,stone)
  // Recessed dark glass entrance & 3 pairs of doors
  m.box(-2,2.1,zN(0,.95),38,4.0,.24,glass,'glass')
  for(let u=-19;u<=19;u+=2.4) m.box(-2+u,2.1,zN(0,.82),.12,4.0,.26,frame)
  for(const i of [-1,0,1]) {
    const f=m.facade(Math.PI,-2,zN(0,.6))
    f.part('doors',i*2.6,0,.2,'#68828a',1,1.05,1,'glass')
    f.part('jambs',i*2.6,0,.12,'#c5cac8',1,1.05)
  }

  // 5. EAST FACADE (+X, facing West Ring Road, u_02 / v2_t095): Inverted trapezoid + NE/SE lower legs + recessed colonnade!
  for(const s of sides) {
    const zOut=s*hd(0), zIn=s*(hd(0)-6.5), zTopOut=s*hd(corniceBot), zTopIn=s*(hd(corniceBot)-5.2)
    // Lower slanted leg on east face (y=0..9.2)
    const p1=[hw(0),0,zOut], p2=[hw(0),0,zIn], p3=[hw(9.2),9.2,zIn], p4=[hw(9.2),9.2,zOut]
    m.panel(s>0?[p1,p2,p3,p4]:[p2,p1,p4,p3],stone)
    // Upper corner tie (y=9.2..15.2)
    const q1=[hw(9.2),9.2,zOut], q2=[hw(9.2),9.2,zIn], q3=[hw(corniceBot),corniceBot,zTopIn], q4=[hw(corniceBot),corniceBot,zTopOut]
    m.panel(s>0?[q1,q2,q3,q4]:[q2,q1,q4,q3],stone)
  }
  // Shaded recessed east ground entrance lobby (y=0..8.8, set back 3m)
  m.box(hw(0)-2.8,4.4,0,.26,8.8,baseD-14,glass,'glass')
  for(let z=-(baseD/2-8);z<=baseD/2-8;z+=3.2) m.box(hw(0)-2.65,4.4,z,.24,8.8,.14,frame)
  m.box(hw(9.0)-1.4,9.0,0,3.2,.55,baseD-11,stoneShade)

  // 6. WEST & SOUTH FACADES: Matching cantilevered pale-stone end legs + low south green-roofed service annex.
  for(const s of sides) {
    // West corner slanted piers
    const zOut=s*hd(0), zIn=s*(hd(0)-5.8), zTopOut=s*hd(corniceBot), zTopIn=s*(hd(corniceBot)-5.2)
    const w1=[-hw(0),0,zOut], w2=[-hw(0),0,zIn], w3=[-hw(corniceBot),corniceBot,zTopIn], w4=[-hw(corniceBot),corniceBot,zTopOut]
    m.panel(s>0?[w2,w1,w4,w3]:[w1,w2,w3,w4],stone)
    // South corner slanted piers
    const xOut=s*hw(0), xIn=s*(hw(0)-6.5), xTopOut=s*hw(corniceBot), xTopIn=s*(hw(corniceBot)-5.8)
    const s1=[xOut,0,hd(0)], s2=[xIn,0,hd(0)], s3=[xTopIn,corniceBot,hd(corniceBot)], s4=[xTopOut,corniceBot,hd(corniceBot)]
    m.panel(s>0?[s2,s1,s4,s3]:[s1,s2,s3,s4],stone)
  }
  // South mid-waist stone band & low green-roofed service annex (v1_t290).
  m.box(0,9.5,hd(9.5)-.6,hw(9.5)*2-4,1.3,1.3,stone)
  m.box(0,2.0,baseD/2+2.6,34,4.0,5.2,stoneShade)
  m.box(0,4.08,baseD/2+2.6,33.2,.16,4.5,'#577B4A')
}
