import {solar,sides} from './roof.mjs'

const wall='#9aaeb3', trim='#c8d2d2', frame='#384b57', glass='#446477'
export function teaching(m,{id,w,d,h,x}) {
  const tower=id==='A2'?1:id==='A3'?-1:0
  const innerW=w-24, innerD=d-24
  // Recesses fit inside the 12 m wings. Leave the entire courtyard open to grade.
  for(const s of sides) {
    m.box(0,8,s*(d/2-6),w-2.4,16,9.6,wall)
    const eastLobby=s===1 && id==='A2'
    if(eastLobby) {
      for(const t of sides) m.box(w/2-6,2,t*(innerD/4+2),9.6,4,innerD/2-4,wall)
      m.box(w/2-7.5,2,0,6.6,4,8,'#253947')
      m.box(w/2-6,10,0,9.6,12,innerD,wall)
    } else m.box(s*(w/2-6),8,0,9.6,16,innerD,wall)
    m.box(0,16.15,s*(d/2-6),w,.3,12,'#818d91')
    m.box(s*(w/2-6),16.15,0,12,.3,innerD,'#818d91')
    // Solid corner returns and uninterrupted parapets.
    for(const t of sides) m.box(t*(w/2-2.5),8,s*(d/2-2.5),5,16,5,wall)
    for(const [f,len,entry] of [
      [m.facade(s===1?0:Math.PI,0,s*d/2),w,false],
      [m.facade(s*Math.PI/2,s*w/2,0),d,eastLobby]
    ]) {
      const span=len-10
      f.box(0,16.3,0,len-.04,h-16.3,.22,trim)
      f.box(0,4,.52,span,12,.7,wall)
      // Continuous projecting second-floor bow with narrow mullions and transom.
      f.box(0,4.65,.12,span,2.69,.51,glass,'glass')
      for(const y of [4.48,7.34]) f.box(0,y,0,span,.17,.62,trim)
      f.box(0,6.72,.055,span,.066,.11,frame)
      const count=Math.round(span/1.02)
      for(let i=0;i<=count;i++) f.box((i/count-.5)*(span-.1),4.65,.03,i%6?.067:.14,2.69,.14,trim)
      // Two-storey reveals with the slab edge visible well behind the fins.
      f.box(0,8.6,.43,span,6.63,.13,glass,'glass')
      f.box(0,11.64,.35,span,.58,.14,frame)
      for(const y of [10.64,14.55]) f.box(0,y,.33,span,.075,.13,frame)
      const bays=Math.round(span/1.67)
      for(let i=0;i<=bays;i++) f.box((i/bays-.5)*(span-.45),8.6,.085,.45,6.63,.53,wall)
      for(const y of [7.51,15.23]) f.box(0,y,.08,span,y>10?.77:1.09,.57,wall)
      const ground=(u,width)=>{
        f.box(u,0,.87,width,4,.36,frame)
        f.box(u,.46,.77,width,3.03,.13,glass,'glass')
        const n=Math.round(width/3.2)
        for(let i=0;i<=n;i++) {
          const a=u+(i/n-.5)*(width-.48)
          f.box(a,0,.15,.48,4,.8,wall)
          if(i<n) f.box(a+(width-.48)/n/2,.46,.66,.09,3.03,.18,trim)
        }
        f.box(u,3.5,.15,width,.5,.72,wall)
      }
      if(entry) {
        for(const t of sides) ground(t*(span+8)/4,(span-8)/2)
        f.box(0,.42,2,8,3.58,.09,'#94bccd','clear')
        for(let i=-3;i<=3;i++) f.box(i*1.25,.42,1.93,.09,3.58,.15,trim)
        for(const t of sides) {
          f.box(t*3.96,.42,.88,.08,3.58,1.15,frame)
          f.box(t*.14,1.42,1.86,.05,.81,.08,trim)
        }
        f.box(0,3.21,1.91,8,.09,.14,frame)
        f.box(0,3.65,-3.9,10,.3,5.91,trim)
        f.box(0,3.63,-3.94,8.8,.98,.27,frame)
        f.sign('lobby',0,3.75,-3.96,7.6,.73)
        // floorAt() includes the 2 m recessed landing in the third tread.
        for(const [worldX,width,rise] of [[-25.9,1,.14],[-26.9,1,.28],[-28.9,3,.42]])
          m.box(worldX-x,rise/2,0,width,rise,8,'#c5c6c3')
      } else ground(0,span)
    }
    for(const [f,len] of [
      [m.facade(s===1?Math.PI:0,0,s*innerD/2),innerW],
      [m.facade(-s*Math.PI/2,s*innerW/2,0),innerD]
    ]) {
      f.box(0,0,.42,len,16,.8,wall)
      for(let j=0;j<4;j++) {
        f.box(0,j*4+.6,.31,len-.9,2.67,.15,glass,'glass')
        f.box(0,j*4+.43,.04,len-.6,.17,.46,trim)
      }
      const n=Math.ceil(len/2.45)
      for(let k=0;k<=n;k++) f.box((k/n-.5)*(len-.94),0,.02,.26,16,.44,wall)
      f.box(0,16.3,0,len,.2,.21,trim)
    }
    if(tower) {
      const skip=s===1?6:0
      solar(m,-tower*skip/2,16.3,s*(d/2-6),w-2-skip,10)
      solar(m,s*(w/2-6),16.3,0,10,innerD-1)
    } else solar(m,-6,16.3,s*(d/2-6),32,7)
  }
  const corner=(tower||1)*(w/2-2.5)
  if(tower) {
    m.box(corner,18.1,d/2-2.55,4.96,3.6,5,wall)
    m.box(corner,20,d/2-2.55,5,.2,5.1,trim)
    const end=m.facade(tower*Math.PI/2,tower*w/2,d/2-2.5)
    end.box(0,16.76,.006,2.3,2.38,.09,glass,'glass')
    end.box(0,16.76,0,.1,2.38,.04,trim)
  }
  m.facade(0,corner,d/2).sign(id,0,12.7,-.025,2.16,1.33,'#223f53')
}
