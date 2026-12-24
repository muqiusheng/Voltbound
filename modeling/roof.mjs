export const sides=[-1,1]

// Tilt whole racks south. Inset cell faces share a thin aluminium backing per row.
export function solar(m,x,y,z,w,d) {
  const rows=Math.max(1,Math.round(d/3.1)), cols=Math.max(1,Math.round(w/2))
  const pitch=w/cols, depth=d/rows-.36, angle=.19
  const c=Math.cos(angle), s=Math.sin(angle)
  for(let row=0;row<rows;row++) {
    const cz=z-d/2+(row+.5)*d/rows, cy=y+.14+s*depth/2
    m.box(x,cy,cz,w,.09,depth,'#a7b6bc',0,angle)
    m.box(x,y+(cy-y)/2,cz-.32*depth,w-.35,cy-y+.15,.12,'#78858c')
    const point=(u,v)=>[x+u,cy-s*v+.052*c,cz+c*v+.052*s]
    for(let i=0;i<cols;i++) {
      const a=-w/2+pitch*i+.035,b=a+pitch-.07
      for(const half of [-1,1]) {
        const v=half*depth/4, r=depth/4-.035
        m.panel([point(a,v+r),point(b,v+r),point(b,v-r),point(a,v-r)],
          (i+row)%4===0?'#405f7b':'#314e6b','glass')
      }
    }
  }
}
