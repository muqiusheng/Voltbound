import {solar,sides} from './roof.mjs'

const dark='#38424b', metal='#c4cccc', white='#e7e9e2'
export function canteen(m,{w,d,h}) {
  // A setback core and floor plates leave a lit perimeter behind the curtain wall.
  m.box(0,6.3,0,w-9,12.6,d-9,'#3e5059')
  for(let j=0;j<=3;j++) m.box(0,j*4.2+.16,0,w-1,.32,d-1,'#626d73')
  for(const s of sides) for(const [f,len,nw] of [
    [m.facade(s===1?0:Math.PI,0,s*d/2),w,1],
    [m.facade(s*Math.PI/2,s*w/2,0),d,-1]
  ]) {
    f.box(0,12.75,0,len,h-12.75,.58,dark)
    for(let j=0;j<3;j++) {
      const y=j*4.2
      f.box(0,y,.05,len-.16,.43,.67,dark)
      f.box(0,y+.43,.46,len-1,3.77,.085,j===1?'#e5b463':'#6492a6',j===1?'warm':'clear')
      f.box(0,y+3.21,.32,len-.72,.093,.18,dark)
      if(j!==1) f.box(0,y+.47,4.28,len-8.9,3.62,.28,'#415f70','glass')
    }
    const n=Math.round(len/1.63)
    for(let i=0;i<=n;i++) {
      const heavy=i%4===0 || i===n
      f.box((i/n-.5)*(len-.54),0,heavy?0:.28,heavy?.46:.093,12.75,heavy?.68:.24,dark)
    }
    if(s===-1) {
      const u=nw*(len/2-7.9)
      f.box(u,3.55,0,14.4,1.95,.54,'#23313c')
      f.sign('C10',u,3.73,-.026,12.86,1.59,'#ffefce')
      for(const t of sides) {
        f.part('doors',u+t*1.33,.32,.24,'#58798d',1,1.1,1,'glass')
        f.part('jambs',u+t*1.33,.32,.17,metal,1,1.1)
      }
    }
  }
  solar(m,w/4,12.92,0,w/2-2.4,d-3)
  // Two exhaust trunks with elbow outlets and pairs of packaged condenser units.
  for(const x of [-18.9,-6.8]) {
    m.box(x,13.46,0,1.35,1.06,48,metal)
    m.box(x,14.1,-23.6,1.58,2.36,1.62,white)
    m.box(x,15.31,-23.6,1.26,.09,1.31,dark)
    for(let j=0;j<6;j++) {
      const z=j*8-19.5
      m.box(x,13.68,z,7.93,.78,1.19,'#adb9bd')
      for(const t of sides) {
        const a=x+t*3.34
        m.box(a,13.8,z,3.34,1.76,4.62,white)
        for(const k of sides) {
          m.box(a,14.72,z+k*1.08,2.55,.09,1.78,dark)
          for(let i=-2;i<=2;i++) m.box(a+i*.46,14.8,z+k*1.08,.102,.08,1.8,metal)
        }
        m.box(a+t*1.69,13.79,z,.06,1.13,3.81,'#76858b')
      }
    }
  }
}
