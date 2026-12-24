const ivory='#B8AF9F', reveal='#ae9b85', bronze='#3E3834', glass='#527086'
const sides=[-1,1]
export function library(m,{w,d}) {
  const box=m.box.bind(m)
  // The recessed lobby sits behind both podium wings. No slab across the light well.
  box(0,3.85,0,58,7.7,27,bronze)
  for(const s of sides) {
    box(0,3.85,s*22.55,w-1.5,7.7,18.2,'#3A332E')
    box(0,7.85,s*22.45,w,.3,19.9,'#756b63')
    box(0,7.85,s*6.25,62,.3,12.5,'#756b63')
  }
  box(0,9.94,0,47,3.88,42,'#263c4c')
  box(0,11.88,0,56,.24,54,ivory)
  // A centred 22 x 20 m courtyard with a deep atrium and inner curtain walls.
  box(0,18,0,22,12,20,'#293e4c')
  for(const s of sides) {
    box(0,25.75,s*18.15,54.4,27.5,16.3,reveal)
    box(s*17.5,25.75,0,13,27.5,20,bronze)
    for(let j=-4;j<=4;j++) {
      box(j*2.35,31.8,s*9.94,.13,15.6,.12,ivory)
      box(s*10.94,31.8,j*2.2,.12,15.6,.13,ivory)
    }
    for(let j=0;j<5;j++) {
      box(0,25+j*3.55,s*9.9,22,.23,.2,ivory)
      box(s*10.9,25+j*3.55,0,.2,.23,20,ivory)
    }
  }
  function grid(f,u,width,count) {
    const step=width/count
    f.box(u,12,.49,width,27.92,.47,bronze)
    for(let i=0;i<count;i++) {
      const a=u-width/2+step*(i+.5)
      f.part('lights',a,12,.42,glass,step/3.375,1,1,'glass')
      f.part('transoms',a,12,.34,'#353d41',step/3.375)
      for(const k of sides) f.box(a+k*step*.15,12.1,.19,.115,27.7,.32,ivory)
    }
    for(let i=0;i<=count;i++) f.box(u-width/2+i*step,12,.04,.33,28,.49,ivory)
    for(let j=0;j<=8;j++) f.box(u,Math.min(39.47,12+3.5*j-.08),0,width+.32,.53,.57,ivory)
  }
  function podium(f,len,open,level=1.12) {
    const span=len/2-open
    for(const s of sides) {
      const u=s*(open+span/2)
      f.box(u,0,.66,span,7.7,.25,'#3A332E')
      for(let i=0;i<Math.floor(span/.48);i++)
        f.box(s*(open+.24+.48*i),.22,.12,.21,7.42,.6,'#3A332E')
      for(let j=0;j<15;j++) f.box(u,.2+j*.52,0,span,.14,.29,'#3A332E')
    }
    f.box(0,.12,7.2,2*open,7.48,.45,'#294353','glass')
    for(let i=1-open;i<open;i++) f.box(i,.16,7.04,.08,7.42,.2,'#8d9896')
    for(const y of [1.15,4.2,6.85]) f.box(0,y,7,2*open,.14,.25,'#9ea5a3')
    for(const i of [-1,0,1]) {
      f.part('doors',i*2.55,level,6.94,'#456478',1,1,1,'glass')
      f.part('jambs',i*2.55,level,6.87,'#c2c7bf')
    }
  }
  for(const s of sides) {
    const f=m.facade(s*Math.PI/2,s*28,0)
    const base=m.facade(s*Math.PI/2,s*w/2,0)
    const east=s===1,count=east?5:8,run=5.28/count
    podium(base,d,13,count*.14)
    for(let i=0;i<count;i++) {
      base.box(0,0,i*run,23.8-i*.37,(i+1)*.14,run,east?'#c4c4c0':'#ac604b')
      base.box(0,.14*(i+1)-.05,i*run,23.8-i*.37,.05,.09,'#dadad4')
    }
    base.box(0,0,5.28,25,count*.14,2.1,east?'#bebbb4':'#a5523f')
    for(const t of sides) {
      if(east) base.box(10*t,0,3.2,1.6,7.7,1.6,'#716b62')
      else {
        base.box(12*t,0,1.9,1.64,1.3,5.2,'#aaa49a')
        base.box(12*t,1.3,2.1,1.44,.44,4.8,'#577141')
      }
      const u=t*20.25
      grid(f,u,13.1,4)
      // Open top row, with a second line of piers and no opaque backing.
      for(let i=-2;i<=2;i++) {
        f.box(u+i*3.275,40,.06,.45,3.53,.62,ivory)
        f.box(u+i*3.275,40,3.9,.36,3.55,.44,reveal)
      }
      f.box(u,43.51,.02,13.55,.49,4.44,ivory)
    }
    f.box(0,12,.54,27.05,7,3.5,bronze)
    for(let i=-4;i<=4;i++) f.box(i*3.36,12,.04,.32,7,.67,ivory)
    for(let j=0;j<2;j++) {
      f.box(0,12+3.5*j,0,27,.49,.69,ivory)
      for(let i=-12;i<12;i++) {
        f.box((i+.5)*1.12,12.42+j*3.5,.37,.96,2.94,.24,glass,'glass')
        f.box(i*1.12,12.42+j*3.5,.15,.12,2.97,.39,ivory)
      }
    }
    f.box(0,18.57,0,27,.53,.67,ivory)
    f.box(0,19.1,3.3,27,20.9,.8,'#2d3b46')
    for(let j=0;j<5;j++) {
      for(let k=-2;k<=2;k++)
        f.box(k*5.26,19.4+j*3.46,3.16,4.97,2.92,.19,Math.abs(k)===1?'#384551':'#536675','glass')
      f.box(0,19.1+j*3.46,1.42,27,.23,2.06,'#65574e')
    }
    for(let i=-44;i<=44;i++) f.box(i*.3,19.1,1.71,.082,17.31,.37,bronze)
    f.box(0,36.4,1.49,26.94,3.6,1.95,'#7193aa','glass')
    for(let i=-12;i<=12;i++) f.box(i*1.05,36.4,1.4,.07,3.59,.13,'#394c58')
    f.box(0,39.83,1.28,27,.17,.46,'#bbbdaf')
    f.box(0,39.86,1.48,25.6,2.85,.18,'#2E3A46')
    f.sign('seal',-9.9,39.95,1.22,2.64,2.64,'#F5FAFF')
    f.sign('crown',1.68,40.15,1.22,18.8,2.24,'#F5FAFF')
    const side=m.facade(s===1?0:Math.PI,0,s*27)
    for(const t of sides) grid(side,t*15.63,24.3,7)
    side.box(0,12,.42,6.74,27.94,.32,'#426780','glass')
    for(let j=0;j<8;j++) side.box(0,12+j*3.5,.18,6.72,.22,.3,'#233f4d')
    for(let i=-3;i<=3;i++) side.box(i,12,.28,.075,27.94,.17,'#7e939e')
    const end=m.facade(s===1?0:Math.PI,0,s*d/2)
    podium(end,w,9)
    end.box(0,0,.2,17.9,1.12,7.1,'#938d87')
    end.box(0,5.07,.14,18,1.61,7.14,'#242427')
    if(s===1) end.sign('library',0,5.23,.09,11.9,1.24)
    for(const [wall,len,r] of [[f,49,2.2],[side,51,2.5]]) {
      wall.box(0,8,r,len,3.76,.12,'#78a4b9','clear')
      for(let i=1;i<len;i+=2) wall.box(i-len/2,8,r-.09,.095,3.76,.2,'#445662')
    }
  }
}
