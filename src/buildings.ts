import * as T from 'three'
import { Batch, stone, white, glass, dark, east } from './geometry.ts'
import { type Building, supports, towers } from './layout.ts'
import { collegeLink, wings } from './footprints.ts'

type Wing = ReturnType<typeof wings>[number]
const walls:Record<string,string>={
  A6:'#7B7873', A7:'#82878C', A8:'#A89E90',
  B1:'#9E9990', B2:'#9E9990', B3:'#8C9094', B5:'#9A968E', B6:'#C4C2BC',
  C3:'#767069', C6:'#5A534E', C8:'#767069', C9:'#5A534E', C11:'#9E9A92',
  C4:'#B8B3A8', C5:'#B8B3A8', C7:'#B8B3A8', P3_DORM_NORTH:'#D4CFC4'
}

// u runs to the viewer's right, v out from the wall. Negative v recesses the glazing.
function facade(m:Batch,x:number,z:number,angle:number) {
  const c=Math.cos(angle),s=Math.sin(angle)
  return {
    box(u:number,y:number,v:number,w:number,h:number,d:number,color:string,tilt=0) {
      m.box(x+c*u+s*v,y,z-s*u+c*v,w,h,d,color,angle,tilt)
    },
    sign(text:string,u:number,y:number,v:number,w:number,h:number,bg:string,ink='#FFFFFF') {
      m.sign(text,x+c*u+s*v,y,z-s*u+c*v,w,h,angle,bg,ink)
    }
  }
}
type Face=ReturnType<typeof facade>

function stairs(f:Face,width:number,count:number,landing:number) {
  const rise=.15
  f.box(0,count*rise/2,(landing-.8)/2,width,count*rise,landing+.8,'#AAA9A4')
  for(let i=1;i<count;i++) {
    const h=(count-i)*rise
    f.box(0,h/2,landing+(i-.5)*.38,width,h,.38,'#969795')
  }
}

function ramp(f:Face,start:number) {
  // Two 1:12 runs share the half-height landing at the far end.
  const steel='#BBC2C6',run=3.6,mid=start+run/2
  f.box(start+run+.7,.15,1.5,1.4,.3,2.8,'#999A97')
  for(const s of towers) {
    const y=.3-s*.15,v=1.5+s*.7,angle=s*Math.atan(.3/run)
    f.box(mid,y-.07,v,Math.hypot(run,.3),.14,1.4,'#A8A9A6',angle)
    for(const t of towers) {
      for(const height of [.52,.9]) f.box(mid,y+height,v+t*.64,Math.hypot(run,.3),.055,.055,steel,angle)
      for(let i=-2;i<=2;i++) f.box(mid+i*run/4,y+.45+i*s*.075,v+t*.64,.06,.9,.06,steel)
    }
  }
  f.box(start+run+1.34,1.2,1.5,.06,.055,2.7,steel)
  for(const v of [.16,2.84]) {
    f.box(start+run+.67,1.2,v,1.34,.055,.055,steel)
    f.box(start+run+1.34,.75,v,.06,.9,.06,steel)
  }
}

function lobby(f:Face,b:Building,width:number,top:number) {
  const ai=b.id==='B3',math=b.id==='B2',academic=b.id==='A7'
  const base=academic?0:.6,frame=ai?'#25282C':'#34383C'
  const bays=ai?3:4
  f.box(0,(top+base)/2,-.74,width,top-base,.12,academic?'#8CA4AE':glass)
  for(let i=0;i<=bays;i++) {
    const u=width*(i/bays-.5)
    f.box(u,top/2,-.32,.32,top,.74,ai?'#1F3B6E':frame)
    if(i<bays) f.box(u+width/(2*bays),(base+top)/2,-.63,.09,top-base,.12,frame)
  }
  for(const y of [base+2.35,top*.64]) f.box(0,y,-.6,width,.1,.16,frame)
  if(academic) return
  stairs(f,width,4,1.6)
  if(ai) {
    f.box(0,top-.56,-.36,width,1.12,.88,frame)
    f.sign('人工智能学部',0,top-.56,.11,8,1.06,frame)
  } else {
    ramp(f,width/2)
    if(math) {
      f.sign('数理学院',-width/2-.52,2.65,.12,.82,3.8,'#DADBD7',frame)
      f.sign('马克思主义学院',width/2+.52,3.25,.12,.82,5,'#515458')
    } else f.sign(b.name,-width/2-.46,1.91,.1,.76,2.78,'#677E8E')
  }
}

function apartments(f:Face,p:Wing,len:number,wall:string,gable:boolean,entry:boolean,red:boolean) {
  const fh=p.h/p.floors
  if(gable) {
    for(let j=0;j<12;j++) {
      const y=(j+.5)*fh
      // Recess the outer face too, clear of the long walls' end returns.
      f.box(0,y,-.51,len-.12,fh,.9,Math.floor(j/3)%2?wall:'#66625D')
      f.box(-len*.21,y,.04,1.68,1.68,.11,'#46484A')
      f.box(-len*.21,y,.11,1.45,1.45,.06,'#DDE8DF')
    }
    return
  }
  const count=Math.max(3,Math.round((len-2)/3.55)),pitch=(len-2)/count
  const trim='#CCC8C0'
  for(const s of towers) f.box(s*(len/2-.5),p.h/2,-.45,1,p.h,.9,wall)
  for(let j=0;j<p.floors;j++) {
    const y=j*fh
    if(!j) {
      const span=(len-(entry?7:0))/2
      for(const s of towers) f.box(s*(len-span)/2,fh/2,-.43,span,fh,.84,red && s<0?'#784036':wall)
      for(let i=0;i<count;i++) {
        const u=(i-(count-1)/2)*pitch
        if(!entry || Math.abs(u)>5) f.box(u,fh*.49,.01,pitch*.78,fh*.69,.08,glass)
      }
      continue
    }
    f.box(0,y+.11,-.42,len-2,.22,.92,wall)
    f.box(0,y+fh*.48,-.78,len-2,fh*.77,.1,'#394C55')
    f.box(0,y+.62,-.11,len-2,.82,.16,trim)
    f.box(0,y+1.14,-.08,len-2,.08,.09,dark)
    for(let i=0;i<count;i++) {
      const u=-len/2+1+i*pitch
      f.box(u,y+fh/2,-.42,.3,fh,.88,i%3?trim:wall)
      f.box(u+pitch*.53,y+fh*.52,-.67,.1,fh*.78,.12,trim)
      if(p.floors===12) f.box(u+.54,y+1.48,-.35,.74,.55,.52,'#C1BFB4')
    }
  }
  f.box(0,p.h-.19,-.44,len,.38,.9,wall)
}

function pixelTower(f:Face,p:Wing,len:number,wall:string) {
  const n=Math.round(len/3.5),pitch=len/n,fh=p.h/p.floors
  f.box(0,p.h/2,-.5,len,p.h,.8,'#35383C')
  for(let j=0;j<p.floors;j++) {
    f.box(0,j*fh+.15,-.17,len,.3,.38,wall)
    for(let i=0;i<n;i++) {
      const u=(i+.5)*pitch-len/2,y=(j+.5)*fh
      const light=(i*3+j*5+Math.floor(j/3))%7<3
      if(light) f.box(u,y,-.09,pitch-.18,fh-.25,.2,wall)
      f.box(u,y,light?.035:-.06,pitch*(light?.5:.78),fh*.61,.09,light?'#35383C':'#52626C')
    }
  }
  for(let i=0;i<=n;i++) f.box(i*pitch-len/2,p.h/2,-.17,.24,p.h,.4,wall)
  f.box(0,p.h-.22,-.2,len,.44,.5,wall)
}

function elevation(f:Face,b:Building,p:Wing,len:number,angle:number,wall:string) {
  const {id}=b,fh=p.h/p.floors
  const end=Math.abs(angle)===east
  const spine=p.d>p.w
  const low=/^C[3689]$/.test(id), high=/^C[457]$/.test(id)
  if(id==='P3_DORM_NORTH') return pixelTower(f,p,len,wall)
  if(low || high) {
    const entry=(id==='C3'||id==='C6')?angle===Math.PI:
      spine && ((id==='C8' && angle===-east)||(id==='C9' && angle===east))
    apartments(f,p,len,wall,high && end,entry,id==='C6' && angle===Math.PI)
    if(entry) lobby(f,b,7,fh)
    return
  }
  const college=id==='B1'||id==='B2'
  const entry=spine && ((id==='A7' && p.x>0 && angle===east) ||
    ((id==='B2'||id==='B3') && angle===-east))
  const door=id==='B3'?12:10
  const frame=college?'#34383C':id==='B3'?'#25282C':'#485258'
  if(entry) {
    const span=(len-door)/2
    for(const s of towers) f.box(s*(len-span)/2,fh,-.45,span,2*fh,.9,wall)
    f.box(0,p.h/2+fh,-.45,len,p.h-2*fh,.9,wall)
    lobby(f,b,door,2*fh)
  } else f.box(0,p.h/2,-.45,len,p.h,.9,wall)

  // Keep the entire east return and the last bays of A7's south wall blind.
  const corner=id==='A7' && p.z>0
  if(corner && angle===east) return
  const blank=corner && angle===0?18:0
  const span=len-blank-2,mid=-blank/2
  const n=Math.max(2,Math.round(span/4)),pitch=span/n
  const strip=id==='A6'||id==='B3'
  for(let j=0;j<p.floors;j++) {
    const y=fh*(j+.5),recess=entry && j<2
    if(id==='A8') {
      f.box(0,(j+1)*fh-.26,.045,len,.16,.12,'#473E36')
      for(let k=1;k<=3;k++) f.box(0,j*fh+k*.2,.01,len,.028,.04,'#918779')
    }
    if(strip && j===2) {
      f.box(0,y,.04,span,fh*.69,.18,frame)
      f.box(0,y,.14,span-.15,fh*.6,.08,'#354B56')
      for(let i=1;i<2*n;i++) f.box((i-n)*pitch/2,y,.2,.085,fh*.65,.1,frame)
      continue
    }
    for(let i=0;i<n;i++) {
      const u=mid+(i+.5-n/2)*pitch
      if(recess && Math.abs(u)<door/2+pitch*.46) continue
      const narrow=strip && j>=3
      const width=pitch*(narrow?.66:college?.81:.74),height=fh*(narrow?.71:.56)
      f.box(u,y,.01,width+.16,height+.16,.1,frame)
      f.box(u,y,.071,width,height,.05,glass)
      const panes=narrow && id==='B3'?4:2
      for(let k=1;k<panes;k++) f.box(u+width*(k/panes-.5),y,.105,narrow?.17:.075,height,.11,narrow?wall:frame)
      if(college) {
        f.box(u,y-height/2-.38,.04,width,.47,.12,frame)
        for(const dy of [.3,.46]) f.box(u,y-height/2-dy,.12,width,.036,.07,'#797D7B')
      }
    }
  }
  if(id==='A7') for(let u=1-len/2;u<len/2-blank-1;u+=.52) {
    if(entry && Math.abs(u)<door/2) continue
    f.box(u,2*fh,.22,.14,2*fh-.48,.55,'#9CA1A6')
  }
  f.box(0,p.h-.14,.01,len,.28,.15,wall)
}

function campusWings(m:Batch,b:Building) {
  const {id,w,h}=b,wall=walls[id]??'#BEB9AF'
  for(const p of wings(b)) {
    // Reserve the outer 85 cm for the reveals, balconies and recessed doors.
    m.box(p.x,p.h/2,p.z,p.w-1.7,p.h,p.d-1.7,wall)
    m.box(p.x,p.h-.08,p.z,p.w,.16,p.d,wall)
    for(const s of towers) {
      const angle=s===1?0:Math.PI
      elevation(facade(m,p.x,p.z+s*p.d/2,angle),b,p,p.w,angle,wall)
      elevation(facade(m,p.x+s*p.w/2,p.z,s*east),b,p,p.d,s*east,wall)
    }
  }
  if(id==='A6') {
    const f=facade(m,w/2,0,east)
    stairs(f,24,3,.6)
    f.box(0,.225,-2.9,24,.45,4.2,'#AAA9A4')
    for(const r of [1,4]) {
      const color=r===1?'#8A7866':'#C6C4BE'
      for(const i of [-2,-1,1,2]) m.box(w/2-r,2.3,i*5,.7,4.6,.7,color)
      f.box(0,4.34,-r,24,.52,.94,color)
    }
    f.box(0,4.53,-2.5,24,.14,3.1,'#8A7866')
  } else if(id==='A8') {
    // Only the shops occupy the inside corner at grade. Both upper levels are open.
    m.box(0,2.15,0,14,4.3,14,wall)
    for(const a of [0,east]) {
      const f=facade(m,a===0?0:7,a===0?7:0,a)
      f.box(0,1.65,.03,13.4,3.3,.11,glass)
      for(let i=-3;i<=3;i++) f.box(i*2,1.6,.12,.1,3.2,.14,'#473E36')
      f.sign('蜜雪冰城',-3.4,3.57,.17,6.5,1.05,'#D8202C')
      f.sign('校园超市',3.4,3.57,.17,6.5,1.05,'#18416B')
      for(const y of [4.3,8.6]) {
        f.box(0,y+.55,-.23,13.7,1.05,.09,'#819DA6')
        f.box(0,y+1.11,-.23,14,.08,.14,'#473E36')
        for(let i=-3;i<=3;i++) f.box(i*2,y+.55,-.17,.055,1.1,.075,dark)
      }
      f.box(0,h-.28,-.28,14,.56,.56,wall)
    }
    m.box(0,8.47,0,14,.26,14,wall)
    for(const x of [-6.7,0,6.7]) {
      m.box(x,h-.26,0,.48,.5,14,wall)
      m.box(x,(4.3+h)/2,6.7,.48,h-4.3,.48,wall)
    }
  } else if(id==='B1'||id==='B2') {
    const {columns,beams}=collegeLink(b)
    for(const p of columns) m.box(p.x,3.675,p.z,1,7.35,1.25,'#D4CEC4')
    for(const p of beams) {
      m.box(p.x,7.925,p.z,p.w,1.15,p.d,'#D4CEC4')
      m.box(p.x,7.44,p.z,p.w,.18,p.d+.04,'#928C84')
    }
  }
}

function southGate(m:Batch,id:string) {
  const box=m.box.bind(m),silver='#B8BEC1',black='#222426'
  if(id==='G3') {
    box(-8,1.8,0,5.5,3.6,5,'#96928C')
    for(const s of towers) {
      box(-8,1.7,2.5*s,4.5,1.65,.08,glass)
      box(-8+2.75*s,1.7,0,.08,1.65,4,glass)
      for(const x of [-9,-7]) box(x,1.7,2.55*s,.08,1.7,.08,silver)
      m.sign('平安屋',-8,3,2.55*s,3.6,.86,s===1?0:Math.PI,'#28456A','#FFFFFF')
    }
    box(-8,3.5,0,5.58,.2,5.08,dark)
    for(let i=0;i<16;i++) {
      const x=1.75+i*.52
      box(x,.75,0,.07,1.5,.39,silver)
      box(x,.11,0,.2,.22,.45,black)
      for(const s of towers) box(x+.24,.79,s*.08,.06,1.26,.06,silver,0,s*.41)
    }
    box(10.16,.75,0,.68,1.5,.45,silver)
    box(10.16,1.18,.23,.48,.13,.04,'#B3262C')
    return
  }
  for(const s of towers) {
    box(s*7,1.66,0,1.2,3.32,1.2,'#797F85')
    box(s*7,3.6,0,1.07,.56,1.07,'#FFE4AA')
    box(s*7,3.94,0,1.2,.12,1.2,black)
  }
  for(let i=-23;i<=23;i++) box(i*.276,1.175,0,.055,2.35,.11,black)
  for(const y of [.21,1.87,2.18]) box(0,y,0,13,.09,.16,black)
  m.add('round',0,1.17,0,1.54,.25,1.54,black,0,0,east)
  box(10,.43,0,3.6,.86,4,'#858B8F')
  box(10,1.86,0,3.5,2,3.9,glass)
  box(10,2.98,0,3.6,.24,4,black)
  for(const s of towers) for(const x of [8.27,10,11.73]) box(x,1.86,s*1.93,.14,2,.14,silver)
  for(let i=0;i<10;i++) {
    box(-11.71+i*.38,.97,.05,.38,.16,.1,i%2?white:'#C62327')
    box(-11.71+i*.38,.42,-.05,.065,.84,.1,i%3?white:'#275593')
  }
  for(const y of [.14,.77]) box(-10,y,-.05,3.8,.09,.1,'#275593')
  box(-11.73,.52,0,.34,1.04,.2,'#C62327')
}

function grandstand(m:Batch,{w,h,d}:Building) {
  const x=-w/2-7,colors=['#D9A443','#C8C6C2','#C67874']
  for(let row=0;row<12;row++) {
    const a=x+5.5-row,y=.55+row*.42
    m.box(a,y/2,0,1,y,92,'#AAA9A4')
    for(let section=0;section<9;section++) {
      const z=(section-4)*10,color=colors[(section+Math.floor(row/4))%3]
      m.box(a,y+.13,z,.66,.26,8.95,color)
      m.box(a-.29,y+.38,z,.1,.43,8.95,color)
    }
  }
  for(const z of [-34,0,34]) {
    m.box(x-8,2.5,z,4,5,7,'#969592')
    m.box(x-10.04,1.7,z,.1,3.4,4.8,glass)
    m.box(x-10.07,1.7,z,.13,3.4,.13,'#B8BEC1')
  }
  for(let i=-4;i<=4;i++) {
    m.box(x-5.55,h/2,i*11,.44,h,.44,white)
    m.box(x,h-.58,i*11,12,.45,.32,white)
  }
  m.box(x,h-.18,0,12,.36,92,'#CED1CF')
  for(const s of towers) for(const t of towers) {
    const a=s*(w/2-4),z=t*(d/2-17)
    m.disk(a,12,z,.55,24,.55,white)
    m.box(a,24,z,5,2,.45,dark)
    for(let j=-2;j<=2;j++) m.box(a+j,24,z-t*.27,.8,1.6,.12,white)
  }
}


// Local origin at grade, +X east and -Z north, also used by replacement GLBs.
export function blockModel(b:Building) {
  const {id,w,d,h}=b
  const m=new Batch()
  const box=m.box.bind(m)
  const teaching=/^A[123]$/.test(id)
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
    const color=id==='A1'?'#7E868A':'#82888C'
    for(const p of wings(b)) {
      wing(p.x,p.z,p.w,p.d,0,p.h,p.floors,color,'teaching')
      solar(p.x,p.z,p.w-2,p.d-2)
    }
    if(id!=='A1') {
      const x=(id==='A2'?1:-1)*(w/2-4)
      wing(x,d/2-5,8,10,0,20,4,color)
      box(x,20.25,d/2-5,8,.5,10,'#464A4E')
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
  } else if(id==='G2'||id==='G3') {
    southGate(m,id)
  } else if(id==='B4') {
    wing(0,0,w,d,0,9,2,'#ad5841')
    for(const s of towers) box(0,11.55,s*12.15,w,.8,24.9,'#b65f46',0,0,s*.235)
    box(-w/2,5,0,.2,9.8,25,dark)
    for(let i=-23;i<=23;i++) {
      const rise=5.55-Math.abs(i)*.235
      box(-w/2,9+rise/2,i,.24,rise,1,Math.abs(i)<13?glass:'#a3513e')
    }
  } else if(id==='D3') {
    grandstand(m,b)
  } else if(id==='C10') {
    wing(0,0,w,d,0,h,3,dark,'glass')
    solar(13,0,23,52)
    for(let a=0;a<4;a++) for(let b=0;b<6;b++) box(-21+a*5,h+.5,-21+b*8,3,1,5,stone)
    m.sign('C10   一号食堂',0,6,-d/2-.1,12,1.6,Math.PI)
  } else if(id==='C1'||id==='C2') {
    for(const p of wings(b)) {
      wing(p.x,p.z,p.w,p.d,0,p.h,p.floors,'#8A8580','dorm')
      solar(p.x,p.z,p.w-3,p.d-2)
    }
  } else if(id==='D2') {
    wing(0,0,w,d,0,h,2,'#A5A6A3')
  } else if(id==='AIR_DOME') {
    m.add('crown',0,0,0,w,2*h,d,'#EFEFEF')
  } else campusWings(m,b)
  return m.finish(id)
}

export function arcade() {
  const m=new Batch(),slabs=new Batch()
  const sand='#9C8D7C'
  for(const {x,z} of supports) {
    m.box(x,2.35,z,1.15,4.7,1.15,sand)
    if(z===122) m.box(x,4.49,128,1.15,.42,16,sand)
  }
  slabs.box(-13.5,5.3,128,34,1.2,16,sand)
  const lights=new Batch()
  function litBeam(z:number,underside:number) {
    m.box(-13.5,underside-.02,z,23.85,.04,.5,'#B5A594')
    for(const x of [-21,-13.5,-6]) lights.box(x,underside-.05,z,5.4,.02,.16,'#FFE1AC')
  }
  for(const z of [122,126,130,134]) litBeam(z,4.7)
  // P06 looks west under the lower gallery at z=105.
  for(const z of [101,105,109]) litBeam(z,4.6)
  const strips=lights.finish('南连廊灯带',false)
  const warm=new T.MeshBasicMaterial()
  for(const mesh of strips.children) if(mesh instanceof T.InstancedMesh) mesh.material=warm
  m.group.add(strips)
  m.sign('公共教学楼',-13.5,5.3,136.03,10,1.18,0,sand,'#CBB382')
  m.sign('二号教学楼',-26,2.35,134.61,.88,3.82,0,'#33363A','#FFFFFF')
  // Enclosed second-floor galleries span the full depth of the museum links.
  for(const z of [82,105]) {
    m.box(-13.5,6.4,z,29.8,2.8,11.65,glass)
    for(const y of [4.8,8]) slabs.box(-13.5,y,z,29.8,.4,12,stone)
    for(let x=-28;x<=1;x+=1.8) m.box(x,6.4,z,.16,2.8,11.92,white)
    for(const s of towers) m.box(-13.5,6.95,z+s*5.87,29.8,.1,.1,dark)
  }
  const roof=slabs.finish('连廊顶板')
  roof.children.forEach(mesh=>mesh.receiveShadow=false)
  m.group.add(roof)
  return m.finish('A2–A3')
}
