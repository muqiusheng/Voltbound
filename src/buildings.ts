import * as T from 'three'
import { Batch, stone, white, glass, dark, east } from './geometry.ts'
import { type Building, supports, courtyardPiers, towers } from './layout.ts'
import { wings } from './footprints.ts'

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
    f.sign('人工智能学部',0,top-.56,.11,8.5,1.06,frame)
  } else {
    ramp(f,width/2)
    if(math) {
      f.sign('数理学院',-width/2-.52,2.65,.12,.82,3.8,'#DADBD7',frame)
      f.sign('马克思主义学院',width/2+.52,3.25,.12,.82,5,'#515458')
    } else if(b.id==='B1') {
      f.sign('经管 / 外语学院',0,top-.52,.11,8.4,.96,frame)
    } else f.sign(b.name,-width/2-.46,1.91,.1,.76,2.78,'#677E8E')
  }
}

function apartments(f:Face,p:Wing,len:number,wall:string,gable:boolean,entry:boolean,red:boolean,stepped=false) {
  const fh=p.h/p.floors
  if(gable) {
    for(let j=0;j<p.floors;j++) {
      const y=(j+.5)*fh
      f.box(0,y,-.51,len-.12,fh,.9,p.floors===12 && Math.floor(j/3)%2?wall:p.floors===12?'#66625D':wall)
      f.box(-len*.18,y,.04,1.68,1.68,.11,'#46484A')
      f.box(-len*.18,y,.11,1.45,1.45,.06,'#DDE8DF')
    }
    return
  }
  const count=Math.max(3,Math.round((len-2)/3.55)),pitch=(len-2)/count
  const trim='#CCC8C0', graphite='#524E4A'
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
      const accent=stepped && (i+Math.floor(j/2))%2===0 ? graphite : (i%3?trim:wall)
      f.box(u,y+fh/2,-.42,.3,fh,.88,accent)
      if(stepped && j%2===1) f.box(u+pitch/2,y+fh-.14,-.08,pitch-.1,.24,.28,accent)
      f.box(u+pitch*.53,y+fh*.52,-.67,.1,fh*.78,.12,trim)
      if(p.floors===12) f.box(u+.54,y+1.48,-.35,.74,.55,.52,'#C1BFB4')
    }
  }
  f.box(0,p.h-.19,-.44,len,.38,.9,wall)
}

function pixelTower(f:Face,p:Wing,len:number,wall:string) {
  if(p.floors<=2) {
    // 2F connecting entrance podium with vibrant warm-orange portal frame (v1_t080/t155).
    f.box(0,p.h/2,-.42,len,p.h,.84,'#D97838')
    f.box(0,p.h/2,.02,len-1.6,p.h-1.2,.12,glass)
    for(let i=-1;i<=1;i++) f.box(i*(len-2)/3,p.h/2,.08,.22,p.h-1.2,.16,'#35383C')
    return
  }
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

function roofSolar(m:Batch,x:number,z:number,width:number,depth:number,topY:number) {
  for(let i=2;i<width-1;i+=4.2) for(let j=1.8;j<depth-1;j+=3.4)
    m.box(x-width/2+i,topY+.22,z-depth/2+j,3.7,.1,2.7,'#385c78',0,0,.2)
}

function elevation(f:Face,b:Building,p:Wing,len:number,angle:number,wall:string) {
  const {id}=b,fh=p.h/p.floors
  const end=Math.abs(angle)===east
  const spine=p.d>p.w
  const low=/^C[3689]$/.test(id), high=/^C[457]$/.test(id)
  if(id==='P3_DORM_NORTH') return pixelTower(f,p,len,wall)
  if(id==='B6') {
    // 6F straight slab: recessed south balconies, clean north windows, end gables with centered stair window.
    apartments(f,p,len,wall,end,angle===Math.PI,false,false)
    if(angle===Math.PI) lobby(f,b,6.5,fh)
    return
  }
  if(low || high) {
    const entry=(id==='C3'||id==='C6')?angle===Math.PI:
      spine && ((id==='C8' && angle===-east)||(id==='C9' && angle===east))
    apartments(f,p,len,wall,high && end,entry,id==='C6' && angle===Math.PI,id==='C8'||id==='C9')
    if(entry) lobby(f,b,7,fh)
    return
  }
  // B3 enlarged north-half courtyard lecture hall (25x21x7m): light grey brick + upper clerestory ribbon (u_24).
  if(id==='B3' && p.floors===2) {
    f.box(0,p.h/2,-.45,len,p.h,.9,'#A6A8A9')
    f.box(0,p.h-1.45,.04,len-2,1.65,.14,'#2C3339')
    f.box(0,p.h-1.45,.12,len-2.3,1.4,.08,glass)
    for(let u=-len/2+2;u<len/2-1.5;u+=2.2) f.box(u,p.h-1.45,.14,.09,1.5,.12,'#2C3339')
    f.box(0,p.h-.18,.02,len,.36,.18,'#B7B9B8')
    return
  }
  // B5 west 2F open-pier colonnade entrance gallery (v1_t080/t140).
  if(id==='B5' && p.floors===2 && angle===-east) {
    f.box(0,p.h-.95,-.45,len,1.9,.95,wall)
    f.box(0,p.h*.42,-.9,len-2,p.h-1.9,.14,glass)
    const bays=7, step=(len-3)/bays
    for(let i=0;i<=bays;i++) f.box(-(len-3)/2+i*step,(p.h-1.9)/2,-.22,.72,p.h-1.9,.82,'#B8B4AC')
    stairs(f,10,3,1.2)
    f.sign('环化学院',0,p.h-.95,.08,7.4,.96,'#34383C')
    return
  }
  const college=id==='B1'||id==='B2'||id==='B5'
  // B3 main entrance FLIPPED to EAST facade (angle === east, facing East Ring Road / B2)!
  // B1 & B2 main entrances on WEST 3F wing (angle === -east).
  const entry=spine && (
    (id==='A7' && p.x>0 && angle===east) ||
    ((id==='B1'||id==='B2') && p.x<0 && angle===-east) ||
    (id==='B3' && p.x>0 && angle===east)
  )
  const door=id==='B3'?13:10.5
  const frame=college?'#34383C':id==='B3'?'#25282C':'#485258'
  if(entry) {
    const span=(len-door)/2
    for(const s of towers) f.box(s*(len-span)/2,fh,-.45,span,2*fh,.9,wall)
    f.box(0,p.h/2+fh,-.45,len,p.h-2*fh,.9,wall)
    lobby(f,b,door,2*fh)
  } else f.box(0,p.h/2,-.45,len,p.h,.9,wall)

  // B1 & B2 east 5F wing subtle 2F recessed breeze-way portal (sup3).
  if((id==='B1'||id==='B2') && p.x>0 && angle===east) {
    f.box(0,fh,.02,9.5,2*fh-.6,.45,'#3C464D')
  }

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
  const {id,w,d,h}=b,wall=walls[id]??'#BEB9AF'
  for(const p of wings(b)) {
    m.box(p.x,p.h/2,p.z,p.w-1.7,p.h,p.d-1.7,wall)
    m.box(p.x,p.h-.08,p.z,p.w,.16,p.d,wall)
    for(const s of towers) {
      const angle=s===1?0:Math.PI
      elevation(facade(m,p.x,p.z+s*p.d/2,angle),b,p,p.w,angle,wall)
      elevation(facade(m,p.x+s*p.w/2,p.z,s*east),b,p,p.d,s*east,wall)
    }
    // Rooftop blue solar arrays on 5F east college wings, B6, and A6 (sup3, v1_t080/t140/t215).
    if((/^(B[1235]|A6)$/.test(id) && p.floors===5) || id==='B6') {
      roofSolar(m,p.x,p.z,p.w-2.4,p.d-2.4,p.h)
    }
    // B3 north lecture hall warm-brown rooftop HVAC unit (v2_t065).
    if(id==='B3' && p.floors===2) {
      m.box(p.x+2,p.h+.85,p.z-1,7.5,1.7,5.2,'#7A5B47')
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
  } else if(id==='A7') {
    // Iconic white sawtooth northlight skylights on A7 south wing roof (v1_t155).
    for(let i=-3;i<=3;i++) {
      const sx=i*7.2, sz=17.5
      m.box(sx,h+.95,sz,5.6,1.6,12.5,'#E5E7E4',0,0,-.28)
      m.box(sx-2.6,h+1.05,sz,.14,1.7,12.0,'#5C7A8A')
    }
  } else if(id==='A8') {
    // 2F glazed dining pavilion in the south U-recess + lush green rooftop garden terrace (y=8.6m) + shops!
    const pw=18.5, pd=20, pz=6.5
    m.box(0,4.3,pz,pw,8.6,pd,'#9E9487')
    // South & east/west glazed dining walls + colorful storefronts at grade
    const fS=facade(m,0,pz+pd/2,0)
    fS.box(0,4.3,.04,pw-.6,8.2,.14,glass)
    for(let i=-4;i<=4;i++) fS.box(i*2.2,4.3,.12,.12,8.2,.16,'#473E36')
    fS.box(0,4.3,.14,pw,.24,.22,'#473E36')
    fS.sign('蜜雪冰城',-4.6,3.55,.2,6.4,1.05,'#D8202C')
    fS.sign('校园超市',4.6,3.55,.2,6.4,1.05,'#18416B')
    // Rooftop garden terrace at y=8.6m: lawn beds, planter hedges, glass balustrade & shaded patio tables!
    m.box(0,8.72,pz,pw-.8,.22,pd-.8,'#5E8847')
    for(const s of towers) {
      m.box(s*(pw/2-.5),9.2,pz,.7,.8,pd-1.2,'#426934')
      m.box(0,9.2,pz+s*(pd/2-.4),pw,.95,.1,'#819DA6')
      m.box(0,9.72,pz+s*(pd/2-.4),pw,.08,.14,'#473E36')
    }
    for(const tx of [-4.5,0,4.5]) for(const tz of [pz-4,pz+4]) {
      m.box(tx,9.2,tz,1.4,.75,1.4,'#D6CFC2')
      m.box(tx,9.95,tz,2.3,.09,2.3,'#EFECE4')
    }
    // West wing south-end open stone portal frame + exterior stair to 2F (v1_t155)
    m.box(-(w/2-6.75),h-.35,d/2+.8,13.5,.7,2.4,wall)
    for(const s of towers) m.box(-(w/2-6.75)+s*5.8,h/2,d/2+1.2,1.2,h,1.2,wall)
    for(let k=0;k<10;k++) m.box(-(w/2-6.75),k*.43+.2,d/2+4.8-k*.42,5.4,.28,.45,'#AAA9A4')
  }
}

function southGate(m:Batch,id:string) {
  const box=m.box.bind(m),silver='#B8BEC1',black='#222426'
  if(id==='G3') {
    // Rebuilt G3 (u_07, amap_1): EAST-side (+X) pale warm-grey horizontal-brick guardhouse (平安屋)
    // + 2.5m westward roof overhang canopy + glazed security booth + turnstile + central retractable gate + WEST pier!
    const brick='#9E9B94', joint='#7B7872'
    // Guardhouse main room on EAST (+X = +9.5, z = -2.2, 6x5x3.6m)
    box(9.5,1.8,-2.2,6.0,3.6,5.0,brick)
    for(let j=1;j<=8;j++) box(9.5,j*.38,-2.2,6.04,.025,5.04,joint)
    // Parapet & 2.5m westward roof overhang canopy extending to local x = +5.2 (y=2.9..3.6m)
    box(8.85,3.25,-2.2,7.3,.7,5.2,brick)
    box(8.85,3.63,-2.2,7.4,.12,5.3,dark)
    // Glazed security booth window under overhang (+5.6..+6.8) + pedestrian turnstile + pier at +5.3
    box(6.2,1.45,-2.2,1.2,2.9,3.6,glass)
    for(const s of towers) box(6.2,1.45,-2.2+s*1.8,1.25,2.9,.1,silver)
    box(5.3,1.2,0,.9,2.4,.9,brick)
    box(5.3,2.46,0,.98,.12,.98,dark)
    // North facade (facing campus): narrow vertical window, glass door & compact dark-blue '平安屋' plaque (1.2x0.36m)
    box(11.1,1.7,-4.74,.95,1.8,.08,glass)
    box(8.8,1.25,-4.74,1.6,2.5,.08,glass)
    box(8.8,1.25,-4.77,.09,2.5,.1,silver)
    m.sign('平安屋',8.8,2.82,-4.78,1.2,.36,Math.PI,'#1E3D66','#FFFFFF')
    // Central dual carriageway (-5.8 .. +5.2): stainless scissor retractable gate + central blue-white barriers
    for(let i=0;i<18;i++) {
      const x=-5.4+i*.58
      box(x,.77,0,.07,1.54,.39,silver)
      box(x,.11,0,.2,.22,.45,black)
      for(const s of towers) box(x+.27,.81,s*.08,.06,1.28,.06,silver,0,s*.41)
    }
    box(4.8,.77,0,.64,1.54,.45,silver)
    box(4.8,1.22,-.24,.46,.13,.04,'#B3262C')
    // Central blue-white traffic divider barriers with solid base & blue recognition post (u_07)
    for(let k=0;k<4;k++) {
      box(-.4,.12,-2.2-k*1.15,.44,.24,.98,'#565B60')
      box(-.4,.58,-2.2-k*1.15,.22,.82,.96,k%2?white:'#25579B')
    }
    box(4.4,.85,-3.6,.38,1.7,.38,'#25579B')
    // WEST side (-X = -6.5, z = 0): single square pale-grey horizontal-brick gate pier connecting south fence!
    box(-6.5,1.25,0,1.0,2.5,1.0,brick)
    box(-6.5,2.56,0,1.08,.12,1.08,dark)
    return
  }
  // G2 (South-East Gate 2)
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
  // Compact interior boom barrier cleanly inside G2 carriageway (never protruding onto west grass!)
  box(-5.8,.52,-1.6,.34,1.04,.24,'#C62327')
  for(let i=0;i<9;i++) box(-5.5+i*.38,.95,-1.6,.38,.14,.09,i%2?white:'#C62327')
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
    for(const a of [-61,-28,24]) wing(0,a,w-4,20,16,20,5,white,'tech')
  } else if(id==='G1') {
    for(const s of towers) {
      box(-43,7.9,s*21.5,90,1.2,10,stone)
      for(let i=0;i<14;i++) box(-86+i*6.5,3.6,s*21.5,1.2,7.3,9.5,stone)
    }
    box(3,1.85,0,4,3.7,11,stone)
    m.sign('上海电力大学',5.06,2.3,0,10.7,2.2,east,'#dfded4','#173666')
  } else if(id==='G2'||id==='G3') {
    southGate(m,id)
  } else if(id==='B4') {
    box(0,7,-13.5,46,14,19,'#A83B2A')
    box(9,8.75,8.5,28,17.5,25,'#A83B2A')
    box(-13.5,4.4,13,17,8.8,16,'#A83B2A')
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
    box(0,8.75,0,w,h,d,'#B2B0AA')
  } else if(id==='AIR_DOME') {
    m.add('crown',0,0,0,w,2*h,d,'#EFEFEF')
  } else campusWings(m,b)
  return m.finish(id)
}

export function arcade() {
  // Authentic 4-part A2-A3 connection (verified on v1 t=10.4s, v2 t=21.2s, sup6, u_35, amap_4):
  //   1. North 2F OPEN-AIR glass-balustrade skybridge locked into A2/A3 north wings (z=76.7, d=5.4, NO roof!)
  //   2. Symmetric 1F N-S courtyard colonnades flanking A2 east & A3 west mouths (center sky stays open!)
  //   3. South inner 2F ENCLOSED glass skybridge locked between the two 5F corner towers (z=118.5, d=8.0)
  //   4. Wide 72m 1F warm-sand-grey covered arcade ('公共教学楼', z=127.5, d=10.0) with rooftop glass balustrade!
  const m=new Batch(),slabs=new Batch()
  const sand='#9C8D7C', concrete='#B8B6B0', frame='#353B42'

  // 1. North 2F open-air pedestrian skybridge (z=76.7, x=-28.6..+1.6, slab y=4.0..4.8, glass rails y=4.8..6.0)
  slabs.box(-13.5,4.4,76.7,30.2,.8,5.4,concrete)
  for(const s of towers) {
    const rz=76.7+s*2.62
    m.box(-13.5,5.4,rz,29.8,1.15,.08,'#7D9AA6')
    m.box(-13.5,6.0,rz,30.0,.08,.12,frame)
    for(let x=-27.5;x<=.5;x+=2.0) m.box(x,5.4,rz,.07,1.2,.11,frame)
  }

  // 2. Symmetric 1F N-S courtyard colonnades tying A2/A3 north & south wings cleanly (z=83.45..110.95)
  slabs.box(-30.9,4.65,97.2,5.0,.7,27.5,concrete)
  slabs.box(3.9,4.65,97.2,5.0,.7,27.5,concrete)
  for(const {x,z} of courtyardPiers) m.box(x,2.15,z,.7,4.3,.7,concrete)

  // 3. South inner 2F enclosed glass skybridge locked into A2/A3 5F corner towers (z=118.5, x=-28.6..+1.6)
  slabs.box(-13.5,5.0,118.5,30.2,.4,8.0,concrete)
  m.box(-13.5,6.55,118.5,30.2,2.7,7.7,glass)
  slabs.box(-13.5,8.2,118.5,30.2,.6,8.2,'#50555B')
  for(let x=-28;x<=1;x+=1.8) m.box(x,6.55,118.5,.14,2.7,7.96,frame)
  for(const s of towers) {
    m.box(-13.5,6.9,118.5+s*3.92,30.2,.1,.14,frame)
    m.box(-13.5,5.3,118.5+s*3.92,30.2,.12,.14,frame)
  }

  // 4. Wide 72m 1F warm-sand-grey covered arcade ('公共教学楼', x=-49.5..+22.5, z=122.5..132.5)
  for(const {x,z} of supports) {
    m.box(x,2.15,z,1.15,4.3,1.15,sand)
    if(z===123.6) m.box(x,4.1,127.5,1.15,.4,9.8,sand)
  }
  slabs.box(-13.5,4.85,127.5,72.0,1.1,10.0,sand)
  // Rooftop glass balustrade along the south rim of the 1F arcade (u_35!)
  m.box(-13.5,5.95,132.42,71.6,1.05,.08,'#7D9AA6')
  m.box(-13.5,6.5,132.42,71.8,.08,.12,frame)
  for(let x=-48.5;x<=21.5;x+=2.5) m.box(x,5.95,132.42,.07,1.1,.11,frame)

  // Warm linear ceiling lights along the central portal & under the south 2F skybridge
  const lights=new Batch()
  function litBeam(z:number,underside:number) {
    m.box(-13.5,underside-.02,z,21.0,.04,.46,'#B5A594')
    for(const x of [-20,-13.5,-7]) lights.box(x,underside-.05,z,5.0,.02,.15,'#FFE1AC')
  }
  for(const z of [116,119,122]) litBeam(z,4.8)
  for(const z of [124.5,127.5,130.5]) litBeam(z,4.3)
  const strips=lights.finish('南连廊灯带',false)
  const warm=new T.MeshBasicMaterial()
  for(const mesh of strips.children) if(mesh instanceof T.InstancedMesh) mesh.material=warm
  m.group.add(strips)

  m.sign('公共教学楼',-13.5,4.88,132.53,10.5,1.15,0,sand,'#CBB382')
  m.sign('二号教学楼',-24,2.25,132.02,.88,3.6,0,'#33363A','#FFFFFF')

  const roof=slabs.finish('连廊顶板')
  roof.children.forEach(mesh=>mesh.receiveShadow=false)
  m.group.add(roof)
  return m.finish('A2–A3')
}
