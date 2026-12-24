import * as T from 'three'

// Ground UVs are in metres. Only the two full-colour landscape maps use sRGB.
export const metres={
  brickWall:1.6, stoneGrid:4, plazaStone:4, brickPaver:2.4,
  asphalt:3, grass:22, urbanGround:320, waterNormal:26
}
type Pattern=keyof typeof metres
const cache=new Map<Pattern,T.CanvasTexture>()
const shade=[68,98,50], turf=[88,118,62], sunlit=[116,138,74], dry=[108,108,70]
const urbanSage=[142,159,130], urbanField=[163,170,152], urbanWarm=[173,168,155]
const smooth=(t:number)=>t*t*(3-2*t)

export function texture(kind:Pattern) {
  if(typeof document==='undefined') return null
  const cached=cache.get(kind)
  if(cached) return cached
  const rgb=kind==='grass'||kind==='urbanGround'
  const hiRes=rgb||kind==='plazaStone'||kind==='brickPaver'||kind==='asphalt'
  const size=hiRes?512:256
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  const ctx=canvas.getContext('2d')
  if(!ctx) return null
  const pixels=ctx.createImageData(size,size)
  let seed=137
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const panels=Array.from({length:256},random)
  // Wrap each noise grid at the tile edges without directional stripes.
  function grain(n:number) {
    const grid=Array.from({length:n*n},random)
    const sample=(x:number,y:number)=>grid[(y%n)*n+x%n]
    return (x:number,y:number)=>{
      const u=x*n/size,v=y*n/size,a=Math.floor(u),b=Math.floor(v)
      const dx=smooth(u-a),dy=smooth(v-b)
      const row=(j:number)=>sample(a,j)*(1-dx)+sample(a+1,j)*dx
      return row(b)*(1-dy)+row(b+1)*dy
    }
  }
  const grass=kind==='grass'?[grain(5),grain(17),grain(73)]:null
  const urbanNoise=kind==='urbanGround'?[grain(4),grain(11),grain(29)]:null
  const grit=kind==='asphalt'?[grain(8),grain(37)]:null
  for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
    const i=(y*size+x)*4
    const noise=random()
    let value:number
    if(grass) {
      const broad=grass[0](x,y),patch=grass[1](x,y),fine=grass[2](x,y)
      const tone=T.MathUtils.clamp(1.4*(broad-.5)+.88*(patch-.5)+.38*(fine-.5),-1,1)
      const target=tone<0?shade:sunlit
      const straw=T.MathUtils.smoothstep(.65*patch+.35*fine,.78,.97)
      for(let c=0;c<3;c++) {
        const blade=T.MathUtils.lerp(turf[c],target[c],Math.abs(tone))
        pixels.data[i+c]=T.MathUtils.lerp(blade,dry[c],straw)+8*(noise-.5)
      }
      pixels.data[i+3]=255
      continue
    } else if(urbanNoise) {
      // Soft organic suburban/farmland tones without rigid block artifacts.
      const a=urbanNoise[0](x,y), b=urbanNoise[1](x,y), d=urbanNoise[2](x,y)
      const t1=T.MathUtils.smoothstep(a,.25,.75), t2=T.MathUtils.smoothstep(b,.3,.75)
      for(let c=0;c<3;c++) {
        const m=T.MathUtils.lerp(urbanSage[c],urbanField[c],t1)
        pixels.data[i+c]=T.MathUtils.lerp(m,urbanWarm[c],t2*.6)+(d-.5)*9+(noise-.5)*3
      }
      pixels.data[i+3]=255
      continue
    } else if(kind==='waterNormal') {
      const u=x*Math.PI*2/size,v=y*Math.PI*2/size
      const a=u+3*v+1.2*Math.sin(u-v),b=2*u-4*v+.8*Math.sin(v),c=u+6*v
      const nx=.22*(.12*Math.cos(a)+.08*Math.cos(b))
      const ny=.22*(.21*Math.cos(a)-.17*Math.cos(b)+.09*Math.cos(c))
      const scale=127/Math.hypot(nx,ny,1)
      pixels.data.set([128+nx*scale,128+ny*scale,128+scale,255],i)
      continue
    } else if(kind==='plazaStone') {
      // 4x4 staggered large granite slabs with crisp 2px mortar seams & tonal variance.
      const row=y>>7, stagger=(row%2)*64
      const sx=(x+stagger)%size, col=sx>>7
      const seam=(y%128)<2 || (sx%128)<2
      const tile=panels[(row*13+col*7)%panels.length]
      value=seam ? .70 : .85+.13*tile+.035*(noise-.5)
    } else if(kind==='brickPaver') {
      // Running-bond permeable grey sidewalk bricks (clear contrast, no plastic sheen).
      const row=y>>5, stagger=(row%2)*32
      const sx=(x+stagger)%size, col=sx>>6
      const seam=(y%32)<2 || (sx%64)<2
      const brick=panels[(row*19+col*11)%panels.length]
      value=seam ? .62 : .77+.19*brick+.04*(noise-.5)
    } else if(kind==='brickWall') {
      const row=y>>4, col=(x+16*(row%2))%size
      value=y%16===0 || col%32===0 ? .881 : .956+.034*panels[(row*8+(col>>5))%panels.length]+.01*noise
    } else if(kind==='stoneGrid') {
      value=x%64===0 || y%64===0 ? .911 : .978+.016*panels[((y>>6)*4+(x>>6))%panels.length]+.006*noise
    } else {
      // Asphalt: realistic aggregate grain with subtle organic wear.
      const broad=grit![0](x,y), fine=grit![1](x,y)
      value=.82+.08*(broad-.5)+.09*(fine-.5)+.09*(noise-.5)
    }
    const grey=Math.max(0,Math.min(255,Math.round(255*value)))
    pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=grey
    pixels.data[i+3]=255
  }
  ctx.putImageData(pixels,0,0)
  const map=new T.CanvasTexture(canvas)
  if(rgb) map.colorSpace=T.SRGBColorSpace
  map.name=kind
  map.userData.procedural=true
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.repeat.setScalar(1/metres[kind])
  map.anisotropy=8
  cache.set(kind,map)
  return map
}
