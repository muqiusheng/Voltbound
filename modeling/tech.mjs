import {sides} from './roof.mjs'

const porcelain='#e3dfd6', white='#dcdedb', red='#98132c', charcoal='#34343b'
const glass='#435361', metal='#81898f'

export function tech(m,{w,d,h}) {
  const depth=d/2-10
  for(const s of sides) {
    const z=s*(depth/2+10)
    m.box(0,2,z,w-7,4,depth-7,charcoal)
    m.box(0,6,z,w-3,4,depth-3,'#59585b')
    m.box(0,12,z,w-2,7.9,depth-2,porcelain)
    m.box(0,15.78,z,w-.36,.28,depth-.36,metal)
    for(const t of sides) for(const [f,len,redBase] of [
      [m.facade(t===1?0:Math.PI,0,z+t*depth/2),w,false],
      [m.facade(t*Math.PI/2,t*w/2,z),depth,s===-1 && t===-1]
    ]) {
      f.box(0,0,3.32,len-6.93,4,.21,glass,'glass')
      f.box(0,3.8,0,len,.52,3.6,white)
      const count=Math.round((len-2)/3.45)
      for(let i=0;i<=count;i++) {
        const a=(i/count-.5)*(len-2)
        f.box(a,0,.18,.69,3.8,1.22,white)
        f.box(a,0,3.17,.128,3.8,.23,metal)
        f.box(a,4.32,1.16,.13,3.18,.32,charcoal)
      }
      if(redBase) {
        f.box(len/2-12,0,.03,21,3.8,3.53,red)
        f.box(len/2-14,0,0,4.3,2.63,.13,charcoal)
      }
      f.box(0,4.32,1.31,len-2.5,3.26,.21,'#363d48','glass')
      f.box(0,6.66,1.17,len-2.38,.14,.21,metal)
      for(const y of [7.5,15.37]) f.box(0,y,0,len,y===7.5?.84:.63,1.59,porcelain)
      const span=len-13
      for(const sign of sides) {
        f.box(sign*(len/2-3.25),8.34,.01,6.5,7.03,1.12,porcelain)
        const u=sign*span/4
        f.box(u,8.34,.84,span/2,7.03,.24,glass,'glass')
        f.box(u,11.47,.58,span/2,.78,.34,charcoal)
        f.box(u,12.13,.52,span/2,.15,.21,red)
        f.part('fins',u,11.855,.39,red,span/52.8,7.03/6.53)
        for(let i=0;i<10;i++) f.box(u+(i-4.5)*span/22,8.34,.72,.092,7.03,.18,charcoal)
      }
    }
  }
  // The 20 m gap stays open below level three, including below the bridge.
  m.box(0,12,0,19.28,7.98,20.2,'#3d3940')
  for(const s of sides) {
    const f=m.facade(s*Math.PI/2,s*10,0)
    for(const y of [8,12]) {
      f.box(0,y,0,20,.41,.55,porcelain)
      f.box(0,y+.41,.22,20,3.26,.18,'#683841','glass')
      f.box(0,y+3.67,.04,20,.33,.44,red)
    }
    for(let i=-6;i<=6;i++) f.box(i*1.6,8.4,.08,.12,7.27,.23,charcoal)
  }
  // Parallel slabs: two on north podium (-61, -28) and one on north edge of south podium (+24),
  // symmetrically framing the 20m aerial skybridge and leaving south podium roof open as a terrace!
  const width=w-6, towerDepth=19.8
  for(const z of [-61,-28,24]) {
    m.box(0,26,z,width-1.6,20,towerDepth-1.4,white)
    for(const t of sides) {
      const f=m.facade(t===1?0:Math.PI,0,z+t*towerDepth/2)
      const g=m.facade(t*Math.PI/2,t*width/2,z)
      g.box(0,16,.25,towerDepth,h-16,.61,white)
      g.box(3.16,16.28,.16,11.74,19.14,.13,charcoal,'glass')
      g.box(-2.38,16.28,.02,1.26,19.14,.2,red)
      for(let i=0;i<5;i++) {
        const y=16+3.9*i
        f.box(0,y+.49,.47,width-1.6,2.85,.27,glass,'glass')
        f.box(0,y+3.34,.03,width-1.6,1.04,.71,white)
        f.box(0,y+2.57,.31,width-1.6,.086,.21,charcoal)
        g.box(3.16,y+.04,.06,12.6,.32,.21,white)
      }
      f.box(0,16,.01,width-1.6,.49,.71,white)
      for(let i=-1;i<=1;i++) {
        const unit=(width-1.6)/3
        f.part('ribbon',i*unit,16,.37,charcoal,unit/22.5)
        for(let k=-4;k<=4;k+=2) f.box(i*unit+k*unit/9,16,.065,.46,19.5,.41,white)
      }
      f.box(0,35.98,0,width,.02,.74,metal)
      g.box(0,35.5,0,towerDepth,.5,.85,white)
    }
  }
}
