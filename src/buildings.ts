import { Batch, stone, white, glass, dark, east } from './geometry.ts'
import { type Building, supports, towers, steps } from './layout.ts'

// Local origin at grade, +X east and -Z north, also used by replacement GLBs.
export function blockModel({id,w,d,h}:Building) {
  const m=new Batch()
  const box=m.box.bind(m)
  const teaching=/^A[123]$/.test(id)
  const dorm=/^C[1-9]$/.test(id)
  function wing(x:number,z:number,width:number,depth:number,base:number,height:number,
                floors:number,wall:string,style='normal') {
    const fh=height/floors
    const heavy=style==='dorm'||style==='teaching'
    box(x,base+height/2,z,width-.32,height,depth-.32,wall)
    for(const s of towers) for(const side of [true,false]) {
      const len=side?width:depth
      const offset=(side?depth:width)/2
      const face=(a:number,y:number,b:number,l:number,t:number,r:number,c:string)=>{
        if(side) box(x+a,base+y,z+s*(offset+b),l,t,r,c)
        else box(x+s*(offset+b),base+y,z+a,r,t,l,c)
      }
      const count=Math.max(2,Math.round((len-2)/(heavy?3.1:4.5)))
      const spacing=(len-2)/count
      for(let j=0;j<floors;j++) {
        const y=fh*(j+.5)
        const stripe=style==='dorm' && j%2===0
        face(0,y,-.15,len-1,fh*(style==='glass'?.79:.62),.08,
          style==='glass' && j===1?'#96a59e':j%2?'#506b7b':'#405968')
        face(0,fh*(j+.93),-.08,len,fh*.13,.16,stripe?dark:wall)
        if(stripe) for(let i=0;i<count;i+=3)
          face(-len/2+1+spacing*(i+.5),y,-.05,spacing*.8,fh,.1,dark)
        if(style==='teaching' && j===1) face(0,y-fh*.3,-.04,len-.5,.25,.25,white)
      }
      for(let i=0;i<=count;i++) {
        const a=-len/2+1+i*spacing
        const rib=style==='tech'?'#954836':style==='glass'?dark:wall
        face(a,height/2,-.06,style==='teaching'?.66:.32,height,.12,rib)
        if(i<count && (heavy || style==='tower')) face(a+spacing*.46,height/2,-.095,.085,height,.06,dark)
      }
      face(0,height-.17,-.06,len,.34,.12,wall)
    }
  }
  function solar(x:number,z:number,width:number,depth:number) {
    for(let i=2;i<width-1;i+=4) for(let j=1.6;j<depth-1;j+=3.2)
      box(x-width/2+i,h-.12,z-depth/2+j,3.84,.11,2.85,'#385c78',0,0,.2)
  }
  if(teaching) {
    const color='#a0afb2'
    for(const s of towers) wing(0,s*(d/2-6),w,12,0,h,4,color,'teaching')
    wing(-w/2+6,0,12,d-24,0,h,4,color,'teaching')
    if(id==='A2') {
      for(const s of towers) wing(w/2-6,s*8.825,12,9.65,0,4,1,color)
      wing(w/2-6,0,12,d-24,4,h-4,3,color,'teaching')
      box(w/2-7,2,0,10,4,8,glass)
      for(let i=-3;i<=3;i++) box(w/2-1.92,2,i, .14,3.9,.08,white)
      box(w/2+.9,3.85,0,6,.32,10,stone)
      box(w/2-.5,.21,0,3,.42,8,stone)
      for(const step of steps) box(step.x+60.8,step.h/2,0,step.w,step.h,8,stone)
      m.sign('A2   二号公共教学楼',w/2+3.92,3.89,0,7.5,.76,east)
    } else wing(w/2-6,0,12,d-24,0,h,4,color,'teaching')
    for(const s of towers) {
      solar(0,s*(d/2-6),w-2,10)
      if(id!=='A1') solar(s*(w/2-6),0,10,d-24)
    }
    m.sign(id,0,10,d/2+.06,4.4,3.2)
  } else if(id==='A0') {
    wing(0,0,w,d,0,8,2,'#625e59','glass')
    box(0,10,0,w-6,4,d-6,glass)
    wing(0,0,w-2,d-2,12,32,8,'#d3c5ae','tower')
    for(const s of towers) {
      box(s*(w/2-.8),25,0,.5,23,40,'#544c43')
      for(let i=-18;i<=18;i+=2.4) box(s*(w/2-.45),25,i,.5,23,1.7,glass)
      box(0,25,s*(d/2-.83),5.4,34,.45,glass)
      m.sign('上海电力大学',s*(w/2-.78),41,0,25,3.1,s*east,'#c7bda9','#fdf9e9')
      box(s*(w/2-.1),4,0,.4,7.9,23,glass)
      for(let i=0;i<3;i++) box(s*(w/2+.5+i),.09*(3-i),0,1,.18*(3-i),22,'#777974')
    }
    box(0,h+.01,0,39,.04,33,dark)
    m.sign('图 文 信 息 中 心',0,6.5,d/2+.12,16,1.6,0,dark)
  } else if(id==='P3_TECH') {
    for(const s of towers) wing(0,s*(d/4+5),w,d/2-10,0,16,4,white,'tech')
    wing(0,0,20,20,8,8,2,stone,'glass')
    for(const a of [-1,0,1]) wing(0,a*58,w-4,23,16,20,5,white,'tech')
  } else if(id==='P3_DORM_NORTH') {
    for(const s of towers) wing(s*24,0,37,d,0,h,13,white,'dorm')
    box(0,5,0,12,1.4,12,'#d47a3e')
  } else if(id==='G1') {
    for(const s of towers) {
      box(0,7.6,s*13.55,w,1.8,16.1,stone)
      for(let i=0;i<6;i++) box(-12+i*4.8,3.4,s*19,1.5,6.8,5.2,stone)
      box(0,2,s*6.4,5,4,2,glass)
      box(0,4,s*6.4,6,.4,2.5,white)
    }
    box(1,1.85,0,4,3.7,11,stone)
    box(1,.36,0,4.2,.72,11.4,dark)
    for(let a=-3;a<=3;a+=2) box(3.02,2.2,a,.04,2.97,.04,'#87887e')
    m.sign('上海电力大学',3.06,2.3,0,10.7,2.2,east,'#dfded4','#173666')
    m.disk(6,.44,0,7,.88,11,'#a62f35')
    m.sign('S U E P',9.54,.53,0,6,1,east,'#ac343c','#ffe97d')
    m.add('rock',-43.7,1.5,0,4,3.5,11,'#bdaf9e')
    m.sign('务实致用   明理致远',-41.6,1.7,0,8,1.2,east,'#bdaf9e','#a33126')
  } else if(id==='G3') {
    for(const s of towers) box(s*9,2,0,3.6,4,d,stone)
    box(0,4.5,0,w,1,d,stone)
  } else if(id==='B4') {
    wing(0,0,w,d,0,9,2,'#ad5841')
    for(const s of towers) box(0,11.55,s*12.15,w,.8,24.9,'#b65f46',0,0,s*.235)
    box(-w/2,5,0,.2,9.8,25,dark)
    for(let i=-23;i<=23;i++) {
      const rise=5.55-Math.abs(i)*.235
      box(-w/2,9+rise/2,i,.24,rise,1,Math.abs(i)<13?glass:'#a3513e')
    }
  } else if(id==='D3') {
    for(let i=0;i<8;i++) box(-w/2+i+.5,(8-i)*.45,0,1,.9*(8-i),92,stone)
    box(-w/2+4,9.65,0,8,.7,92,white)
    for(const s of towers) for(const t of towers) {
      const a=s*38,b=t*64
      m.disk(a,12,b,.55,24,.55,stone)
      box(a,24,b,5,2,.45,dark)
      for(let j=-2;j<=2;j++) box(a+j,24,b-t*.27,.8,1.6,.12,white)
    }
  } else if(id==='C10') {
    wing(0,0,w,d,0,h,3,dark,'glass')
    solar(13,0,23,52)
    for(let a=0;a<4;a++) for(let b=0;b<6;b++) box(-21+a*5,h+.5,-21+b*8,3,1,5,stone)
    m.sign('C10   一号食堂',0,6,-d/2-.1,12,1.6,Math.PI)
  } else {
    const floors=h>=38?12:dorm?6:id==='D2'?2:Math.round(h/4)
    wing(0,0,w,d,0,h,floors,dorm?'#cdd1ce':'#c4bdb0',dorm?'dorm':'normal')
    if(id==='C1'||id==='C2') {
      solar(0,0,w-3,d-2)
      const s=id==='C1'?1:-1
      box(s*(w/2+1),3.45,-3,3,.32,9,dark)
      m.sign(id,s*(w/2+.1),5,-4,3,2.2,s*east)
    }
  }
  return m.finish(id)
}

export function arcade() {
  const m=new Batch(),slabs=new Batch()
  for(const {x,z} of supports) m.box(x,2.4,z,.65,4.8,.65,stone)
  slabs.box(-13.5,5,128,34,.6,16,white)
  slabs.box(-13.5,4.66,136.12,34.08,.22,.28,dark)
  for(const z of [82,105]) {
    m.box(-13.5,6.4,z,29.8,2.8,6,glass)
    for(const y of [4.8,8]) slabs.box(-13.5,y,z,29.9,.4,6.2,stone)
    for(let x=-28;x<=1;x+=1.8) m.box(x,6.4,z,.16,2.8,6.1,white)
  }
  const roof=slabs.finish('连廊顶板')
  roof.children.forEach(mesh=>mesh.receiveShadow=false)
  m.group.add(roof)
  return m.finish('A2–A3')
}
