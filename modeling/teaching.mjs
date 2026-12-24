import {solar,sides} from './roof.mjs'

const trim='#bcc2c2', frame='#2e353d', glass='#415763'
export function teaching(m,{id,w,d}) {
  const opening=id==='A2'?1:id==='A3'?-1:0
  const wall=opening?'#82888C':'#7E868A'
  function elevation(f,len,tower=0) {
    const span=len-1.4
    f.box(0,0,.54,len,16,.68,wall)
    for(const y of [.6,8.6,12.6]) {
      f.box(0,y,.42,span,2.85,.15,glass,'glass')
      f.box(0,y+1.97,.34,span,.085,.12,frame)
      f.box(0,y-.18,.05,span,.18,.52,trim)
    }
    const n=Math.ceil(span/1.7)
    for(let j=0;j<=n;j++) {
      const u=(j/n-.5)*span
      f.box(u,8.3,.04,.49,7.6,.54,wall)
      f.box(u,0,.12,j%2?.12:.5,4.3,.46,j%2?frame:wall)
      f.box(u,4.54,-.22,.09,2.89,.16,trim)
    }
    f.box(0,4.57,-.12,span,2.82,.69,glass,'glass')
    const stop=tower?8.05:0
    for(const y of [4.4,7.39]) f.box(-tower*stop/2,y,-.25,len-stop,.17,.82,trim)
    f.box(0,6.74,-.17,span,.08,.09,frame)
    f.box(0,16,0,len,.5,.36,wall)
    for(const s of sides) f.box(s*(len/2-.37),0,0,.74,16,1.21,wall)
  }
  for(const s of sides) {
    const z=s*(d/2-6)
    m.box(0,8,z,w-2,16,10,wall)
    m.box(0,16.1,z,w,.2,12,trim)
    elevation(m.facade(s===1?0:Math.PI,0,s*d/2),w,s===1?opening:0)
    elevation(m.facade(s===1?Math.PI:0,opening*6,s*(d/2-12)),w-(opening?12:24))
    for(const t of sides) {
      const end=m.facade(t*Math.PI/2,t*w/2,z)
      end.box(0,0,0,12,16.5,1.1,wall)
      for(let j=0;j<4;j++) end.box(0,j*4+.6,-.06,3.5,2.7,.08,glass,'glass')
    }
    const skip=opening && s===1?9:0
    solar(m,-opening*skip/2,16.2,z,opening?w-skip-2:34,9.6)
    if(s===opening) continue
    m.box(s*(w/2-6),8,0,10,16,d-22,wall)
    m.box(s*(w/2-6),16.1,0,12,.2,d-24,trim)
    const outer=m.facade(s*Math.PI/2,s*w/2,0)
    elevation(outer,d-24)
    elevation(m.facade(-s*Math.PI/2,s*(w/2-12),0),d-24)
    if(opening) solar(m,s*(w/2-6),16.2,0,10,d-25)
    else {
      outer.box(0,3.62,-2.4,8,.18,3,trim)
      outer.part('doors',0,0,.04,glass,1.7,1.25,1,'glass')
      outer.part('jambs',0,0,-.05,frame,1.7,1.25)
    }
  }
  if(!opening) {
    for(const angle of [0,Math.PI/2]) {
      const f=m.facade(angle,w/2,d/2)
      f.box(-1.58,13.3,-.08,3.16,3.2,.35,wall)
      f.sign('A1',-1.58,13.65,-.1,2.5,2.5,'#f8f7eb')
    }
    return
  }
  const x=opening*(w/2-4),z=d/2-5
  m.box(x,10,z,8,20,10,wall)
  for(const f of [m.facade(0,x,d/2),m.facade(opening*Math.PI/2,opening*w/2,z)]) {
    f.box(0,0,-.33,8,19.9,.38,wall)
    for(let j=0;j<4;j++) {
      const y=.5+4.38*j
      f.box(0,y,-.4,5.6,3.78,.1,'#26343e','glass')
      for(let i=-2;i<=2;i++) f.box(i*1.32,y,-.51,.11,3.78,.14,frame)
      for(const v of [1.22,2.5]) f.box(0,y+v,-.53,5.6,.1,.15,frame)
    }
    for(const t of sides) f.box(t*3.45,0,-.65,1.1,19.9,.38,wall)
    for(let i=0;i<10;i++) f.box(0,17.8+i*.24,-.62,6.1,.17,.45,'#464A4E')
  }
  m.box(x,20.3,z,8.05,.4,10.1,'#464A4E')
}
