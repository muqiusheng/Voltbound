// Offset two helical ribbon families slightly above the same ellipsoid.
export function airdome(m,{w,d,h}) {
  const tau=2*Math.PI,n=96,rows=32
  function point(i,j,lift=0) {
    const a=i*tau/n,b=j*Math.PI/(2*rows),r=Math.cos(b)
    return [(w/2+lift)*Math.cos(a)*r,(h+lift)*Math.sin(b),(d/2+lift)*Math.sin(a)*r]
  }
  for(let j=0;j<rows;j++) for(let i=0;i<n;i++) {
    const p=[point(i,j),point(i,j+1)]
    if(j+1<rows) p.push(point(i+1,j+1))
    m.panel([...p,point(i+1,j)],'#EFEFEF')
  }
  for(const s of [-1,1]) for(let i=0;i<n;i+=4) for(let j=0;j<rows-1;j++) {
    const edge=(v,t)=>point(i+s*v*.62+t*.048/Math.cos(v*Math.PI/(2*rows)),v,.055)
    m.panel([edge(j,-1),edge(j+1,-1),edge(j+1,1),edge(j,1)],'#686D70')
  }
}
