import {solar,sides} from './roof.mjs'

const pale='#d3dad9', grey='#98a4ae', graphite='#424c59', glass='#3c596d'
export function dorm(m,{id,w,d}) {
  const entry=id==='C1'?1:-1
  const depth=17, length=w-4, pitch=4.64, bays=12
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
      const color=i%4<2?graphite:'#657280'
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
      end.box(0,0,1.85,depth-3.8,18.9,.29,grey)
      end.box(-4.8,0,1.68,2.24,18.9,.22,graphite)
      for(let j=0;j<6;j++) {
        end.box(-4.8,j*3.15+.47,1.56,1.59,2.22,.14,glass,'glass')
        end.box(1.26,j*3.15+1.1,1.71,4.62,1.33,.16,glass,'glass')
      }
      if(t===entry && s===-1) {
        end.box(0,0,1.42,7.96,3.18,.44,graphite)
        end.part('doors',0,0,1.32,'#7091a1',1.63,1,1,'glass')
        end.part('jambs',0,0,1.24,pale,1.63)
        end.box(0,2.78,.34,8.35,.24,1.28,pale)
        end.box(0,2.76,.035,7.72,.94,.32,graphite)
        end.sign(id,0,2.88,.016,6.32,.7)
      }
    }
  }
}
