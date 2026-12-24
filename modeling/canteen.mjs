import {solar,sides} from './roof.mjs'

const dark='#464B52', metal='#c4cccc', white='#E4E2DA'
export function canteen(m,{w,d}) {
  const a=w/2,b=d/2
  const outline=[[-a,-b],[-a,b],[a-16,b],[a,-b]]
  m.panel(outline.map(([x,z])=>[x,12.92,z]),'#686a6c')
  for(let i=0;i<4;i++) {
    const [x,z]=outline[i], [X,Z]=outline[(i+1)%4]
    const len=Math.hypot(X-x,Z-z),f=m.facade(Math.atan2(z-Z,X-x),(x+X)/2,(z+Z)/2)
    f.box(0,0,.42,len,12.9,.25,dark)
    f.box(0,12.67,0,len,.83,.63,dark)
    for(let j=0;j<3;j++) {
      const y=j*4.2
      f.box(0,y,0,len,.47,.68,dark)
      if(i!==0) {
        // Deep masonry returns, with a solid stair core at the southwest corner.
        const left=i===1?8:2.25, right=2.25, span=len-left-right
        const n=Math.round(span/4.8), pitch=span/n
        const sill=j===2?1.05:.7, height=j===2?2.16:2.8
        const opening=pitch-(j===2?1.75:1.28)
        f.box((left-len)/2,y+.47,0,left,3.73,.68,dark)
        f.box((len-right)/2,y+.47,0,right,3.73,.68,dark)
        for(let k=0;k<n;k++) {
          const u=-len/2+left+(k+.5)*pitch
          f.box(u,y+.47,0,pitch,sill-.47,.68,dark)
          f.box(u,y+sill+height,0,pitch,4.2-sill-height,.68,dark)
          for(const t of sides)
            f.box(u+t*(pitch+opening)/4,y+sill,0,(pitch-opening)/2,height,.68,dark)
          f.box(u,y+sill,.24,opening,height,.12,j===1?'#c9a26d':'#4b6471',j===1?'warm':'glass')
          f.box(u,y+sill,.16,.09,height,.12,dark)
          f.box(u,y+sill+height*.74,.15,opening,.08,.12,dark)
          f.box(u,y+sill-.09,-.06,opening+.16,.09,.34,metal)
        }
        continue
      }
      if(i===0 && j===2) {
        f.box(-len/3,y,0,len/3,4.27,.58,'#696b6d')
        for(let k=0;k<9;k++) {
          const u=-len/6+(k+.5)*len/13.5
          f.box(u,y+.74,.34,1.62,2.8,.12,'#212e36','glass')
          f.box(u,y+.61,0,1.84,.13,.52,metal)
          for(const t of sides) f.box(u+t*1.43,y,.02,1.23,4.28,.45,dark)
        }
        f.sign('C10',-len/3,9.4,-.08,13.8,2.44,'#202328')
        continue
      }
      const r=j===1?-2.94:.3
      f.box(0,y+.47,r,len-.6,3.73,.15,j===1?'#c9a26d':'#4b6471',j===1?'warm':'glass')
      f.box(0,y+3.15,r-.12,len-.6,.09,.17,dark)
      const n=Math.ceil(len/1.65)
      for(let k=0;k<=n;k++) f.box((k/n-.5)*(len-.4),y,r-.18,k%5?.09:.36,4.2,.36,dark)
    }
  }
  const west=m.facade(-Math.PI/2,-a,0)
  for(const y of [4,8.18]) west.box(0,y,-3.32,d,.25,3.55,white)
  west.box(18,0,-4,18,8.45,4.3,dark)
  west.box(18,4.39,-4.07,15.7,3.35,.11,'#536872','glass')
  west.box(18,4.13,-5.7,16,.26,1.7,white)
  west.box(18,4.39,-5.65,16,1.03,.1,'#96b2b8','clear')
  for(let i=0;i<=8;i++) west.box(10+2*i,4.4,-5.7,.07,1.1,.14,metal)
  west.box(18,5.45,-5.7,16,.07,.15,metal)
  function stairs(f,u,r,y,n,dir) {
    const run=.48*n, rise=.175*n
    for(let j=0;j<n;j++) {
      const p=u+dir*(j+.5)*.48
      f.box(p,y+j*.175-.07,r,.49,.245,2.6,metal)
      if(j%3===0) for(const t of [.05,2.55]) f.box(p,y+j*.175,r+t,.07,1.1,.07,dark)
    }
    for(const t of [.08,2.58]) m.box(...f.pos(u+dir*run/2,y+rise/2+1,r+t),
      Math.hypot(run,rise),.09,.09,dark,f===west?-Math.PI/2:0,0,dir*Math.atan2(rise,run))
  }
  stairs(west,-26,-3.1,0,24,1)
  const south=m.facade(0,0,b)
  stairs(south,-a+3,-5.4,0,12,1)
  south.box(-a+10,1.86,-5.4,3,.24,5.4,metal)
  stairs(south,-a+8.76,-2.7,2.1,12,-1)
  south.box(-a+1,3.98,-2.7,4,.22,2.7,white)
  // Step the panel rows back along the sloping east parapet.
  const rows=Math.round((d-3)/3.1), pitch=(d-3)/rows
  for(let row=0;row<rows;row++) {
    const z=-b+1.5+(row+.5)*pitch, edge=a-16*(z+pitch/2+b)/d-1
    solar(m,edge/2,12.92,z,edge,pitch)
  }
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
