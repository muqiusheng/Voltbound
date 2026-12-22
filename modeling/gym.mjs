import {sides} from './roof.mjs'

export function gym(m,{w,d,h}) {
  const wall='#A5A6A3',crown='#4A4D50'
  m.box(0,6.5,0,w-5,13,d-5,wall)
  m.box(0,14.9,0,w-1,4.2,d-1,crown)
  m.box(0,h,0,w,.16,d,'#bcbdbb')
  for(const s of sides) for(const [f,len] of [
    [m.facade(s*Math.PI/2,s*w/2,0),d],[m.facade(s===1?0:Math.PI,0,s*d/2),w]
  ]) {
    f.box(0,0,2.32,len-4,4.5,.24,'#405560','glass')
    for(let i=2;i<len-1.9;i+=1.48) f.box(i-len/2,0,2.17,.11,4.5,.26,crown)
    for(let i=-1;i<=1;i++) {
      f.part('doors',i*2.45,0,2.08,'#68828a',1,1.1,1,'glass')
      f.part('jambs',i*2.45,0,2,'#c5cac8',1,1.1)
    }
    f.box(0,4.5,.5,len-1,8.5,2.2,wall)
    for(let j=0;j<12;j++) f.box(0,4.6+j*.7,.46,len-1,.029,.06,'#787b7c')
    for(let i=2;i<len-2;i+=3) f.box(i-len/2,4.5,.47,.026,8.5,.06,'#858786')
    for(let j=0;j<14;j++) f.box(0,13+j*.28,0,len,.14,.58,j%2?crown:'#626669')
    for(const side of sides) {
      const a=side*len/2, inside=y=>a-side*(12-y*.52)
      const strip=(y,Y,r,color)=>{
        const p=[f.pos(a,y,r),f.pos(inside(y),y,r),f.pos(inside(Y),Y,r),f.pos(a,Y,r)]
        m.panel(side>0?p.reverse():p,color)
      }
      strip(0,13,0,wall)
      for(let j=1;j<=5;j++) strip(j*2.2,j*2.2+.15,-.025,crown)
      const edge=[f.pos(inside(0),0,0),f.pos(inside(0),0,2.5),f.pos(inside(13),13,2.5),f.pos(inside(13),13,0)]
      m.panel(side>0?edge.reverse():edge,'#888b89')
    }
  }
}
