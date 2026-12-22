import {solar,sides} from './roof.mjs'

const pale='#96918B', grey='#8A8580', graphite='#56534F', glass='#3c4a50'
export function dorm(m,{id,w,d}) {
  const entry=id==='C1'?-1:1
  const depth=16, length=w-2, pitch=4.64, bays=12
  for(const s of sides) {
    const z=s*(d-depth)/2
    m.box(0,9.45,z,length,18.9,depth-3.6,pale)
    m.box(0,19.07,z,length+.32,.34,depth-1.9,grey)
    solar(m,0,19.24,z,length-1.2,depth-3)
    const front=m.facade(s===1?0:Math.PI,0,s*d/2)
    const rear=m.facade(s===1?Math.PI:0,0,s*(d/2-depth))
    // Recessed window wall and alternating runs of projecting balcony surrounds.
    for(let j=0;j<6;j++) {
      const y=j*3.15
      rear.box(0,y+.6,1.57,length-3,1.91,.27,glass,'glass')
      rear.box(0,y+.39,1.18,length-2,.21,.71,grey)
      front.box(0,y,1.01,length-.4,.16,.86,grey)
    }
    for(let i=0;i<bays;i++) {
      const u=(i-(bays-1)/2)*pitch
      const recess=[.19,.19,.72,.72,.19,.72][i%6]
      const color=i%4<2?graphite:'#767069'
      front.part('sashes',u-.4,0,1.55,pale)
      front.part('vents',u+1.29,0,1.29,'#adb9bf')
      front.part('rails',u-.34,0,recess,color)
      rear.box(u-1.7,.31,1.42,1.19,18.3,.46,i%3?grey:pale)
      rear.box(u+.57,.46,1.49,.115,18.1,.2,pale)
      for(let j=0;j<6;j++) {
        const y=j*3.15
        front.box(u-.4,y+.55,1.65,2.4,1.96,.19,glass,'glass')
        front.box(u+1.29,y+.51,1.34,.81,.94,.53,graphite)
        front.box(u-.34,y,recess+.098,3.47,.17,1.74-recess,color)
        // Change the return side at each landing to trace a continuous stepped line.
        const turn=(i+Math.floor(j/2))%2?1:-1
        front.box(u-.34+1.56*turn,y+.16,recess+.1,.28,2.99,1.73-recess,color)
        if(j%2===1) front.box(u-.34,y+2.83,recess-.09,3.44,.32,1.86-recess,color)
        if(i<bays-1 && j%3===i%3)
          front.box(u+pitch/2-.34,y+.07,.12,pitch-3.44,.8,1.72,graphite)
      }
    }
    for(const t of sides) {
      front.box(t*(length/2-1),0,.84,2,18.9,1.04,grey)
      const end=m.facade(t*Math.PI/2,t*w/2,z)
      end.box(0,0,0,depth,18.9,1.12,grey)
      for(let j=0;j<6;j++) {
        const u=-s*t*3.65
        end.box(u,j*3.15+.45,-.06,1.45,2.23,.1,glass,'glass')
        end.box(u,j*3.15+1.48,-.1,1.45,.08,.08,pale)
        for(let k=1;k<7;k++) end.box(0,j*3.15+k*.45,-.014,depth,.024,.018,'#77716b')
      }
      for(const k of sides) end.box(k*7.35,18.9,0,1.3,1.65,1.1,grey)
      end.box(0,20.38,0,16,.33,1.1,pale)
      for(const k of sides) end.box(k*7,0,.88,1.95,18.9,2.15,grey)
    }
  }
  const span=d-depth*2, levels=id==='C1'?3:6
  const h=levels*3.15
  m.box(entry*(w/2-8),h/2,0,15.8,h,span+3.6,grey)
  m.box(entry*(w/2-8),h+.17,0,16,.34,span,pale)
  solar(m,entry*(w/2-8),h+.34,0,13,span-1)
  for(const t of sides) {
    const f=m.facade(t*entry*Math.PI/2,entry*(w/2-(t===1?0:16)),0)
    for(let j=1;j<levels;j++) {
      for(let k=1;k<=6;k++) f.box(0,j*3.15+k*.45,.07,span,.025,.04,'#756f69')
      for(let i=-3;i<=3;i++) {
        f.box(i*3.36,j*3.15+.6,.02,2.53,1.89,.1,glass,'glass')
        for(const a of sides) f.box(i*3.36+a*.44,j*3.15+.6,-.03,.075,1.89,.09,graphite)
        f.box(i*3.36,j*3.15+.48,-.1,2.7,.12,.22,pale)
      }
    }
    f.box(0,0,.06,span,3.35,.1,glass,'glass')
    for(let i=-7;i<=7;i++) f.box(i*1.65,0,0,.1,3,.1,graphite)
    f.box(0,2.97,-.09,span,1.02,.2,graphite)
    f.sign(id,0,3.1,-.115,6.22,.74,'#E3D4B4')
    for(let i=-1;i<=1;i++) {
      f.part('doors',i*2.45,.42,-.02,'#75878a',1,.94,1,'glass')
      f.part('jambs',i*2.45,.42,-.08,pale,1,.94)
    }
    for(let i=0;i<3;i++) f.box(0,0,-1.65+i*.55,11,.14*(i+1),.55,'#bcbab5')
    if(t===1 && id==='C1') for(const u of [-9,-6,6,9]) {
      f.box(u,0,-3.22,.44,2.8,.44,graphite)
      f.box(u,.17,-3.24,.32,2.48,.04,'#F0B86A','warm')
    }
  }
}
