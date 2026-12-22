import * as T from 'three'

// Tile sizes in metres. Maps are linear multipliers, keeping authored colours intact.
export const metres={brickWall:1.6,stoneGrid:4,asphalt:2,grass:14,waterNormal:26}
type Pattern=keyof typeof metres
const cache=new Map<Pattern,T.CanvasTexture>()
const size=256

export function texture(kind:Pattern) {
  if(typeof document==='undefined') return null
  const cached=cache.get(kind)
  if(cached) return cached
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  const ctx=canvas.getContext('2d')
  if(!ctx) return null
  const pixels=ctx.createImageData(size,size)
  let seed=137
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const panels=Array.from({length:128},random)
  // Wrap each noise grid at the tile edges without directional stripes.
  function grain(n:number) {
    const grid=Array.from({length:n*n},random)
    const sample=(x:number,y:number)=>grid[(y%n)*n+x%n]
    return (x:number,y:number)=>{
      const u=x*n/size,v=y*n/size,a=Math.floor(u),b=Math.floor(v)
      const row=(j:number)=>sample(a,j)*(1-u+a)+sample(a+1,j)*(u-a)
      return row(b)*(1-v+b)+row(b+1)*(v-b)
    }
  }
  const grass=kind==='grass'?[grain(11),grain(47)]:null
  for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
    const i=(y*size+x)*4
    const u=x*Math.PI*2/size,v=y*Math.PI*2/size
    const noise=random()
    let value:number
    if(kind==='waterNormal') {
      // Periodic waves in two directions, encoded as a tangent-space normal.
      const a=u+3*v+1.2*Math.sin(u-v),b=2*u-4*v+.8*Math.sin(v),c=u+6*v
      const nx=.22*(.12*Math.cos(a)+.08*Math.cos(b))
      const ny=.22*(.21*Math.cos(a)-.17*Math.cos(b)+.09*Math.cos(c))
      const scale=127/Math.hypot(nx,ny,1)
      pixels.data.set([128+nx*scale,128+ny*scale,128+scale,255],i)
      continue
    } else if(kind==='brickWall') {
      const row=y>>4, col=(x+16*(row%2))%size
      value=y%16===0 || col%32===0 ? .881 : .956+.034*panels[row*8+(col>>5)]+.01*noise
    } else if(kind==='stoneGrid') {
      value=x%64===0 || y%64===0 ? .911 : .978+.016*panels[(y>>6)*4+(x>>6)]+.006*noise
    } else if(kind==='asphalt') {
      value=.881+.119*noise
    } else {
      value=.889+.038*noise+.024*grass![0](x,y)+.022*grass![1](x,y)
    }
    const grey=Math.round(255*value)
    pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=grey
    pixels.data[i+3]=255
  }
  ctx.putImageData(pixels,0,0)
  const map=new T.CanvasTexture(canvas)
  map.name=kind
  map.userData.procedural=true
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.repeat.setScalar(1/metres[kind])
  map.anisotropy=4
  cache.set(kind,map)
  return map
}
