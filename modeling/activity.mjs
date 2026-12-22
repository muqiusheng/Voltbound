const tiles=['#9B4432','#a14634','#973f30','#9B4432','#a44834','#943f30']
const black='#22252A', wood='#c4834e', silver='#C6C9C9'

// Trace each elevation from the viewer's left. The west fold is also the
// peak of the glazed opening, so its two sides share the same glass vertex.
export function activity(m) {
  const high=x=>15-(x+24.3)*.115, low=x=>11.1-(x-3)*.054
  const west=[[3,-24.3],[-11,-24.3],[-19,-19],[-24.3,-4],[-19,18],[-6,24.3],[3,24.3]]
  const east=[[3,24.3],[19,24.3],[24.3,17],[24.3,-18],[19,-24.3],[3,-24.3]]
  function elevation([x,z],[endX,endZ],height,left,right,windows) {
    const len=Math.hypot(endX-x,endZ-z), angle=Math.atan2(z-endZ,endX-x)
    const f=m.facade(angle,x,z)
    const top=u=>height(x+u*Math.cos(angle))-.18
    const bottom=u=>left+(right-left)*u/len
    const face=(u,v,y0,y1,Y0,Y1,r,c)=>m.panel([
      f.pos(u,y0,r),f.pos(v,y1,r),f.pos(v,Y1,r),f.pos(u,Y0,r)
    ],c)
    const n=Math.ceil(len/.285)
    const margin=Math.ceil(n*.105)
    for(let i=0;i<n;i++) {
      const u=i*len/n,v=(i+1)*len/n
      const brick=tiles[(i*7+Math.floor(i/4))%tiles.length]
      const r=i%4===0?.022:0
      if(windows && i>=margin && i<n-margin) {
        for(const [a,b] of [[0,1.04],[3.38,5.19]]) face(u,v,a,a,b,b,r,brick)
        face(u,v,7.62,7.62,top(u),top(v),r,brick)
      } else face(u,v,bottom(u),bottom(v),top(u),top(v),r,brick)
      if(r && !windows) for(const a of [u,v]) f.box(a,bottom(a),0,.022,top(a)-bottom(a),.025,brick)
    }
    if(left || right) {
      const p=(u,y)=>f.pos(u,y,.47)
      m.panel([p(0,0),p(len,0),left?p(0,left):p(len,right)],'#36515d','glass')
      for(let u=1;u<len;u+=1.55) f.box(u,0,.28,.12,bottom(u),.23,black)
      for(let y=.25;y<8;y+=1.53) {
        const width=len*(1-y/8)
        f.box(left?width/2:len-width/2,y,.24,width,.11,.26,black)
      }
      const slope=Math.atan2(right-left,len)
      m.box(...f.pos(len/2,4,.24),Math.hypot(len,8),.2,.57,black,angle,0,slope)
      const u=left?2.53:len-2.53
      f.part('doors',u,0,.23,'#5c7781',1.67,1.19,1,'glass')
      f.part('jambs',u,0,.14,black,1.67,1.19)
      f.box(u,3.19,.1,4.19,.14,.34,black)
    }
    if(windows) for(const [a,b] of [[1.04,3.38],[5.19,7.62]]) {
      const width=len*(1-2*margin/n)
      f.box(len/2,a,.94,width,b-a,.12,'#354a54','glass')
      for(const y of [a,b]) f.box(len/2,y-.07,0,width,.14,1.05,'#823e30')
      for(const s of [-1,1]) {
        f.box((len+s*width)/2,a,0,.14,b-a,1.06,'#84382c')
        f.box(len/2,s===1?b-.19:a+.07,.68,width,.12,.3,wood)
      }
      const k=Math.ceil(width/1.46)
      for(let i=0;i<=k;i++) f.box(len/2+width*(i/k-.5),a,.75,.115,b-a,.25,wood)
    }
    face(0,len,top(0),top(len),top(0)+.18,top(len)+.18,0,silver)
  }
  for(const [outline,height] of [[west,high],[east,low]]) {
    m.panel(outline.map(([x,z])=>[x,height(x),z]),silver)
    for(let i=1;i<outline.length;i++) {
      const a=outline[i-1],b=outline[i]
      const window=(a[1]===-24.3 && b[1]===-24.3) || (a[0]===24.3 && b[0]===24.3)
      elevation(a,b,height,a[0]===-24.3?8:0,b[0]===-24.3?8:0,window)
    }
  }
  // Offset the two entrance edges as a single folded stair. Both halves use
  // the same mitre vertex at each depth, up to the recessed glass threshold.
  const [start,fold,end]=west.slice(2,5)
  function normal([x,z],[X,Z]) {
    const length=Math.hypot(X-x,Z-z)
    return [(z-Z)/length,(X-x)/length]
  }
  const a=normal(start,fold), b=normal(fold,end)
  const scale=1+a[0]*b[0]+a[1]*b[1]
  const mitre=[(a[0]+b[0])/scale,(a[1]+b[1])/scale]
  const stone='#c5c4c0'
  function edge(r,y) {
    return [start,fold,end].map(([x,z],i)=>{
      const [dx,dz]=[a,mitre,b][i]
      return [x+r*dx,y,z+r*dz]
    })
  }
  for(let j=0;j<4;j++) {
    const r=2-j*.5, next=j===3?-.47:r-.5, y=.15*(j+1)
    const lower=edge(r,y-.15), front=edge(r,y), back=edge(next,y)
    for(let k=0;k<2;k++) {
      m.panel([lower[k],lower[k+1],front[k+1],front[k]],stone)
      m.panel([front[k],front[k+1],back[k+1],back[k]],stone)
    }
    const foot=edge(r,0), heel=edge(next,0)
    m.panel([foot[0],front[0],back[0],heel[0]],stone)
    m.panel([foot[2],heel[2],back[2],front[2]],stone)
  }
  const side=m.facade(Math.atan2(18-24.3,13),-19,18)
  for(let i=0;i<4;i++) {
    const u=i*3.5,v=u+3.5
    side.box(u,0,-.12,.12,4.4-i*1.1,.16,black)
    const points=[side.pos(u,0,-.08),side.pos(v,0,-.08)]
    if(i<3) points.push(side.pos(v,3.3-i*1.1,-.08))
    m.panel([...points,side.pos(u,4.4-i*1.1,-.08)],'#344952','glass')
  }
  m.box(...side.pos(7,2.2,-.12),Math.hypot(14,4.4),.14,.18,black,Math.atan2(-6.3,13),0,-Math.atan2(4.4,14))
  m.box(10,13.6,-4,12,6.6,18,'#35373b')
  for(const t of [-1,1]) for(let i=0;i<12;i++)
    m.box(10+t*6,13.6,-12.25+i*1.5,.52,6.8,.27,'#515256')
  m.box(3,(high(3)+low(3))/2,0,.09,high(3)-low(3),48.6,'#a5a9a9')
  for(const [x,z] of [[-12,-12],[-12,0],[-12,12]]) {
    const roll=-Math.atan(.115)
    m.box(x,high(x)+.21,z,8.34,.44,3.64,'#a4aeaf',0,0,roll)
    m.box(x,high(x)+.46,z,7.98,.11,3.24,'#536e7d',0,0,roll,'glass')
    for(let i=-3;i<=3;i++) m.box(x+i,high(x+i)+.54,z,.086,.09,3.24,silver,0,0,roll)
  }
  for(let z=-18;z<=18;z+=1.5) {
    for(const [x,width,height,slope] of [[-8,21.8,high,.115],[13.55,20.9,low,.054]])
      m.box(x,height(x)+.022,z,width,.053,.055,'#b4babc',0,0,-Math.atan(slope))
  }
}
