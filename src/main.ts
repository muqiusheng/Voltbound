import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { Player, type Input } from './player.ts'
import { Fly, type FlyInput } from './fly.ts'
import { Rush, type RushOptions } from './rush.ts'
import { cameras, route } from './layout.ts'
import { solids, floorAt } from './colliders.ts'
import { Batch } from './geometry.ts'
import { arcade } from './buildings.ts'
import { landscape } from './landscape.ts'
import { loadBuildings } from './modelLoader.ts'
import { texture } from './textures.ts'

type Mode = 'fp' | 'tp' | 'overview' | 'fly'
type XYZ = [number,number,number]
const params=new URLSearchParams(location.search)
const el=(id:string)=>document.getElementById(id)!
const canvas=el('scene') as HTMLCanvasElement
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=.95
const scene=new T.Scene()
const camera=new T.PerspectiveCamera(64,1,.35,2600)
const player=new Player()
const fly=new Fly()
const entryOffset=new T.Vector3()
let entryTime=0, returnMode:Mode='fp'
const savedOverview=new T.Vector3()
const orbit=new OrbitControls(camera,canvas)
orbit.enabled=false
orbit.minDistance=16
orbit.maxDistance=1900
orbit.maxPolarAngle=Math.PI*.47
orbit.screenSpacePanning=false
const buildings=new T.Group()
const fog=new T.Fog(0xcfe0ec,125,620)
scene.fog=fog
scene.background=new T.Color(0x91c9ef)
const sun=new T.DirectionalLight(0xfff2d8,2.25)
sun.target.position.set(-45,0,119)
sun.position.set(65,185,193)
const sky=new T.Mesh(new T.SphereGeometry(2100,32,24),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  uniforms:{sunDir:{value:sun.position.clone().sub(sun.target.position).normalize()}},
  vertexShader:`varying vec3 direction;
    void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 direction;
    uniform vec3 sunDir;
    float hash(vec2 p){
      vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    float noise2d(vec2 p){
      vec2 i=floor(p), f=smoothstep(0.,1.,fract(p));
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                 mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }
    void main(){
      vec3 dir=normalize(direction);
      vec3 color=mix(vec3(.86,.89,.91),vec3(.085,.35,.84),smoothstep(-.06,.73,dir.y));
      color=mix(vec3(.18,.22,.16),color,smoothstep(-.32,-.02,dir.y));
      if(dir.y>0.){
        vec2 p=dir.xz*vec2(1.6,4.2)/(dir.y+.14);
        float cloud=.68*noise2d(p)+.32*noise2d(p*2.7+4.);
        color=mix(color,vec3(1.),.24*smoothstep(.52,.82,cloud)*smoothstep(.02,.24,dir.y));
        float light=max(dot(dir,sunDir),0.);
        color+=vec3(1.,.83,.59)*(.28*pow(light,18.)+5.*pow(light,650.));
      }
      gl_FragColor=vec4(color,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
}))
// Bake just the dome before enabling shadows, then reuse it behind the campus.
const pmrem=new T.PMREMGenerator(renderer)
scene.environment=pmrem.fromScene(new T.Scene().add(sky),0,.1,2600,{size:128}).texture
pmrem.dispose()
sky.renderOrder=1
sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-165,right:165,top:165,bottom:-165,near:1,far:500})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.mapSize.set(2048,2048)
sun.shadow.normalBias=.14
sun.shadow.bias=-.0006
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate=false
scene.add(sky,new T.HemisphereLight(0xd6ecff,0x8e9682,1.18),sun,sun.target,buildings,arcade(),...landscape())
const windRotor=scene.getObjectByName('wind_rotor')!
function resize() {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.5))
  renderer.setSize(innerWidth,innerHeight,false)
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
}
window.addEventListener('resize',resize)
resize()

function student() {
  const body=new Batch()
  body.box(0,1.05,0,.45,.61,.28,'#347293')
  body.box(0,1.06,.22,.38,.49,.26,'#243549')
  body.box(0,.97,.36,.29,.19,.055,'#b97a45')
  body.add('crown',0,1.52,0,.36,.43,.34,'#eabb91')
  body.add('crown',0,1.63,.02,.39,.3,.39,'#292f36')
  const group=body.finish('学生',false)
  const limbs:T.Group[]=[]
  for(const s of [-1,1]) {
    const leg=new Batch(), arm=new Batch()
    leg.box(0,-.32,0,.18,.64,.2,'#283c53')
    leg.box(0,-.68,-.04,.19,.12,.31,'#f7f2e7')
    arm.box(0,-.25,0,.14,.52,.2,'#347293')
    arm.box(0,-.56,0,.12,.14,.14,'#eabb91')
    const a=arm.finish('手臂',false),l=leg.finish('腿',false)
    a.position.set(s*.29,1.31,0)
    l.position.set(s*.115,.74,0)
    group.add(a,l)
    limbs.push(a,l)
  }
  const shade=document.createElement('canvas')
  shade.width=shade.height=64
  const ctx=shade.getContext('2d')!
  const radial=ctx.createRadialGradient(32,32,0,32,32,32)
  radial.addColorStop(0,'#101e29aa')
  radial.addColorStop(.48,'#101e2966')
  radial.addColorStop(1,'#101e2900')
  ctx.fillStyle=radial
  ctx.fillRect(0,0,64,64)
  const shadow=new T.Mesh(new T.PlaneGeometry(1.16,1.16),new T.MeshBasicMaterial({
    map:new T.CanvasTexture(shade),transparent:true,depthWrite:false
  }))
  shadow.rotation.x=-Math.PI/2
  group.add(shadow)
  return {group,limbs,shadow}
}
const avatar=student()
const arrows=new Batch()
const marks:{x:number,z:number}[]=[]
for(let i=1;i<route.length;i++) {
  const a=route[i-1],b=route[i],dx=b.x-a.x,dz=b.z-a.z
  const len=Math.hypot(dx,dz),ux=dx/len,uz=dz/len
  for(let j=1;j<len;j+=3.5) {
    const x=a.x+ux*j,z=a.z+uz*j
    marks.push({x,z})
    for(const s of [-1,1]) arrows.line(x,z,x-.4275*ux+s*.375*uz,z-.4275*uz-s*.375*ux,
      floorAt(x,z)+.085,.12,.019,'#008779')
  }
}
const guide=arrows.finish('P01 → P06',false)
const chevrons=guide.children[0] as T.InstancedMesh
const original=chevrons.instanceMatrix.array.slice()
const hiddenMarks=new Set<number>()
function updateArrows() {
  marks.forEach(({x,z},i)=>{
    const hide=(player.x-x)**2+(player.z-z)**2<3.5**2
    if(hide===hiddenMarks.has(i)) return
    const start=i*32 // Two transforms per chevron
    if(hide) {
      hiddenMarks.add(i)
      for(const m of [start,start+16]) chevrons.instanceMatrix.array[m+13]=-2
    } else {
      hiddenMarks.delete(i)
      chevrons.instanceMatrix.array.set(original.subarray(start,start+32),start)
    }
    chevrons.instanceMatrix.needsUpdate=true
  })
}
scene.add(avatar.group,guide)

let mode:Mode='fp', fixed=false, blind=false, guided=true
let jump=false,drag=false,travel=0
const keys=new Set<string>()
const modes=document.querySelectorAll<HTMLButtonElement>('[data-mode]')
const places=document.querySelectorAll<HTMLButtonElement>('[data-place]')
const clean=params.get('hud')==='0'
const rush=new Rush()
const result=el('result') as HTMLDialogElement
const bestKey='suep.rush.bestSec'
try {
  const value=Number(localStorage.getItem(bestKey))
  if(value>0 && Number.isFinite(value)) rush.bestSec=value
} catch { /* Storage may be unavailable in a private browser. */ }
let roamSettings={blind,guided}
let rushOptions:RushOptions={}
let lastTick=0
function updateCountdown() {
  const n=Math.ceil(rush.remainingSec*10)
  const pad=(v:number)=>String(v).padStart(2,'0')
  const clock=pad(Math.floor(n/600))+':'+pad(Math.floor(n/10)%60)+'.'+n%10
  if(el('clock').textContent!==clock) el('clock').textContent=clock
  el('countdown').classList.toggle('urgent',rush.remainingSec<=15)
  el('ready').hidden=rush.started
}
function updateHUD() {
  const show=guided && !blind && !fixed && !clean
  el('hud').hidden=clean
  el('guide').hidden=blind
  el('guide').setAttribute('aria-pressed',String(guided))
  el('blind').setAttribute('aria-pressed',String(blind))
  el('trip').hidden=!show || rush.active || mode==='fly'
  el('flybar').hidden=mode!=='fly'
  el('noclip').setAttribute('aria-pressed',String(fly.noclip))
  updateFlySpeed()
  el('roam').setAttribute('aria-pressed',String(!rush.active))
  el('rush').setAttribute('aria-pressed',String(rush.active))
  el('countdown').hidden=!rush.active || rush.finished
  el('blind').hidden=rush.active
  buildings.traverse(node=>{
    if(node instanceof T.Mesh && node.material.map && !node.material.map.userData.procedural) node.visible=!blind
  })
  guide.visible=show
  el('places').hidden=blind || mode!=='overview' || (rush.active && !guided)
  modes.forEach(b=>{
    b.setAttribute('aria-pressed',String(b.dataset.mode===mode))
    b.disabled=b.dataset.mode==='fly' && rush.active
  })
  el('help').textContent=mode==='overview'?'左键旋转    右键平移    滚轮缩放':
    mode==='fly'?'WASD 沿视角穿梭    E/空格 上升    Q/C 下降    Shift 加速    滚轮调速    拖动/锁定鼠标转向':
    'WASD 移动    Shift 跑步    空格跳跃    拖动转向    点击锁定鼠标    Esc 解锁'
}

const walls=solids.map(c=>new T.Box3(
  new T.Vector3(c.x-c.w/2,c.base,c.z-c.d/2),
  new T.Vector3(c.x+c.w/2,c.h,c.z+c.d/2)
).expandByScalar(.18))
const ray=new T.Ray(),hit=new T.Vector3(),follow=new T.Vector3()
function syncCamera(dt=0) {
  const {x,y,z,yaw,pitch}=player
  avatar.group.position.set(x,y,z)
  avatar.shadow.position.y=floorAt(x,z)-y+.025
  avatar.shadow.material.opacity=Math.max(0,1+avatar.shadow.position.y*.7)
  avatar.group.rotation.y=-yaw
  avatar.group.visible=!fixed && mode==='tp'
  if(fixed || mode==='overview') return
  if(mode==='fly') {
    entryTime=Math.max(0,entryTime-dt)
    camera.position.set(fly.x,fly.y,fly.z).addScaledVector(entryOffset,T.MathUtils.smoothstep(entryTime,0,1))
    camera.rotation.set(fly.pitch,-fly.yaw,0,'YXZ')
    const high=T.MathUtils.smoothstep(camera.position.y,10,300)
    fog.near=125+515*high
    fog.far=620+1100*high
    return
  }
  if(mode==='fp') {
    camera.position.set(x,y+1.65,z)
    camera.rotation.set(pitch,-player.yaw,0,'YXZ')
    return
  }
  // Clip the smoothed camera arm against the same solid volumes as the player.
  ray.origin.set(x,y+1.56,z)
  const tilt=T.MathUtils.clamp(.26-pitch,-.21,1.3)
  follow.set(-Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt))
    .multiplyScalar(4.6).add(ray.origin)
  camera.position.lerp(follow,dt ? 1-Math.exp(-14*dt) : 1)
  ray.direction.subVectors(camera.position,ray.origin)
  let distance=ray.direction.length()
  ray.direction.normalize()
  for(const box of walls) {
    if(ray.intersectBox(box,hit)) distance=Math.min(distance,hit.distanceTo(ray.origin))
  }
  ray.at(distance,camera.position)
  avatar.group.visible=distance>.65
  camera.lookAt(ray.origin)
}

const targets:Record<string,XYZ>={
  CAM_P01:[-97.2,3,140],CAM_P04:[0,9,95],CAM_P06:[-45,4,97.2],
  CAM_A0_EAST:[0,18,0],CAM_G1_EAST:[416,4,-8.1],CAM_OVERVIEW:[0,0,0]
}
const presets:Record<string,[XYZ,XYZ]>={
  all:[[290,730,587],[0,0,0]],route:[[-26,133,270],[-56,0,157]],
  a0:[[152,78,58],[0,15,0]],g1:[[496,54,34],[412,3,-8.1]],
  bridge:[[68,22,312],[66,4,260]],sports:[[-560,360,80],[-250,0,-20]]
}
function clearInput() {
  keys.clear()
  drag=jump=false
}
function switchView(next:Mode,locked=false) {
  clearInput()
  fixed=locked
  mode=next
  orbit.enabled=mode==='overview' && !fixed
  const high=mode==='overview'
  fog.near=high?640:125
  fog.far=high?1720:620
  if((fixed || high) && document.pointerLockElement===canvas) document.exitPointerLock()
  updateHUD()
}
function overview(place:string) {
  switchView('overview')
  const [position,target]=presets[place]
  camera.position.set(...position)
  orbit.target.set(...target)
  orbit.update()
  syncCamera()
}
function setCameraMode(next:Mode) {
  if(next==='fly') {
    if(rush.active || mode==='fly') return
    returnMode=mode
    if(mode==='overview') savedOverview.copy(camera.position)
    const {x,y,z}=camera.position
    const view=new T.Euler().setFromQuaternion(camera.quaternion,'YXZ')
    // Move down the same sightline when an orbit preset exceeds the flight ceiling.
    const target=camera.position.clone()
    if(mode==='overview' && !fixed && y>450 && orbit.target.y<450) {
      target.lerp(orbit.target,(y-450)/(y-orbit.target.y))
    } else if(!fixed && mode!=='overview') target.y=Math.max(y,player.y+2.1)
    fly.teleport(target.x,target.y,target.z,-view.y,view.x)
    entryOffset.set(x-fly.x,y-fly.y,z-fly.z)
    entryTime=1
  }
  if(next==='overview') return overview('all')
  switchView(next)
  syncCamera()
}
function toggleFlight() {
  if(mode!=='fly') return setCameraMode('fly')
  if(returnMode!=='overview') return setCameraMode(returnMode)
  switchView('overview')
  camera.position.copy(savedOverview)
  orbit.update()
}
function updateFlySpeed(boost=keys.has('ShiftLeft')||keys.has('ShiftRight')) {
  const label=Number((fly.speed*(boost?2.4:1)).toFixed(1))+' m/s'
  if(el('flyspeed').textContent!==label) el('flyspeed').textContent=label
}
function setFlySpeed(mps:number) {
  fly.setSpeed(mps)
  updateFlySpeed()
}
function setFlyNoclip(enabled:boolean) {
  fly.setNoclip(enabled)
  el('noclip').setAttribute('aria-pressed',String(fly.noclip))
  if(mode==='fly') syncCamera()
}
function teleportFly(x:number,y:number,z:number,yawRad=0,pitchRad=0) {
  if(rush.active) return
  setCameraMode('fly')
  entryTime=0
  fly.teleport(x,y,z,yawRad,pitchRad)
  syncCamera()
}
function stepFly(input:FlyInput,dtSec:number) {
  if(mode!=='fly') return
  fly.step(input,dtSec)
  syncCamera(Number.isFinite(dtSec) && dtSec>0?dtSec:0)
}
function getFlyState() {
  const {x,y,z,yaw,pitch,speed,noclip}=fly
  return {active:mode==='fly',x,y,z,yaw,pitch,speed,noclip}
}
function setFixedCamera(id:string) {
  const cam=cameras.find(c=>c.cam_id===id)
  if(!cam || !targets[id]) throw new Error('未知机位 '+id)
  switchView(id==='CAM_OVERVIEW'?'overview':'fp',true)
  camera.position.set(cam.pos.threejs_x,cam.eye_height_m ?? cam.pos.height_m!,cam.pos.threejs_z)
  camera.lookAt(...targets[id])
  syncCamera()
}
function teleportPlayer(x:number,y:number,z:number,yawRad=0,pitchRad=0) {
  player.teleport(x,y,z,yawRad,pitchRad)
  setCameraMode(mode==='tp'?'tp':'fp')
}
function resetPlayer() {
  if(rush.active) return startRushMode(rushOptions)
  const start=new Player()
  teleportPlayer(start.x,start.y,start.z)
}
function startRushMode(options:RushOptions={}) {
  if(!rush.active) roamSettings={blind,guided}
  result.close()
  rushOptions={...options}
  rush.start(options)
  blind=false
  guided=rush.usedGuide
  player.teleport(-97.2,0,216)
  setCameraMode('fp')
  lastTick=performance.now()
  updateCountdown()
}
function stopRushMode() {
  if(!rush.active) return
  result.close()
  rush.stop()
  blind=roamSettings.blind
  guided=roamSettings.guided
  clearInput()
  updateHUD()
}
function getRushState() {
  const {active,started,finished,won,elapsedSec,remainingSec,limitSec,bestSec}=rush
  return {active,started,finished,won,elapsedSec,remainingSec,limitSec,bestSec}
}
function advanceRush(seconds:number,moved:boolean) {
  if(!rush.active || rush.finished) return
  rush.advance(seconds,moved,player.arrived)
  updateCountdown()
  if(!rush.finished) return
  if(rush.won) {
    try { localStorage.setItem(bestKey,String(rush.bestSec)) } catch { /* In-memory best remains available. */ }
  }
  clearInput()
  if(document.pointerLockElement===canvas) document.exitPointerLock()
  updateHUD()
  el('verdict').textContent=rush.won?'准时赶上早八！':'迟到了'
  el('verdict').classList.toggle('late',!rush.won)
  el('score').textContent=rush.elapsedSec.toFixed(1)+' 秒'
  el('best').textContent=rush.bestSec===null?'暂无成绩':rush.bestSec.toFixed(1)+' 秒'
  el('assisted').textContent=rush.usedGuide?'开启过':'未开启'
  if(!clean) result.showModal()
}
function move(input:Input,seconds:number) {
  if(rush.finished) return
  const before=player.distance
  const dt=rush.active?Math.min(seconds,rush.remainingSec):seconds
  const used=player.step(input,dt,rush.active)
  if(used!==undefined) advanceRush(used,player.distance>before || !player.grounded)
}
function stepMovement(input:Input,dtSec:number) {
  if(fixed || mode==='overview' || mode==='fly') setCameraMode('fp')
  move(input,dtSec)
  lastTick=performance.now()
  syncCamera()
}
function getPlayerState() {
  const {x,y,z,yaw,pitch,distance,elapsed,arrived}=player
  return {x,y,z,yaw,pitch,distance,elapsed,arrived,cameraMode:mode}
}
modes.forEach(b=>b.onclick=()=>setCameraMode(b.dataset.mode as Mode))
places.forEach(b=>b.onclick=()=>overview(b.dataset.place!))
el('reset').onclick=resetPlayer
el('noclip').onclick=()=>setFlyNoclip(!fly.noclip)
el('rush').onclick=()=>{ if(!rush.active) startRushMode() }
el('roam').onclick=el('leave').onclick=stopRushMode
el('retry').onclick=()=>startRushMode(rushOptions)
result.oncancel=stopRushMode
el('blind').onclick=()=>{ if(!rush.active) { blind=!blind; updateHUD() } }
el('guide').onclick=()=>{
  guided=!guided
  if(rush.active && guided) rush.usedGuide=true
  updateHUD()
}
window.addEventListener('blur',clearInput)
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('keydown',e=>{
  if(e.altKey || e.ctrlKey || e.metaKey || result.open) return
  if(e.code==='Space') e.preventDefault()
  if(e.repeat) return
  switch(e.code) {
    case 'Digit1': return setCameraMode('fp')
    case 'Digit2': return setCameraMode('tp')
    case 'Digit3': return setCameraMode('overview')
    case 'Digit4': return toggleFlight()
    case 'KeyR': return resetPlayer()
    case 'KeyH': return el('blind').click()
    case 'Space': jump=mode!=='fly'; break
  }
  keys.add(e.code)
})
canvas.addEventListener('pointerdown',e=>{
  if(rush.finished||mode==='overview'||fixed||e.button!==0||document.pointerLockElement) return
  drag=true
  travel=0
  canvas.setPointerCapture(e.pointerId)
})
canvas.addEventListener('pointerup',e=>{
  if(!drag||e.button!==0) return
  drag=false
  if(travel<4 && canvas.requestPointerLock) {
    try { canvas.requestPointerLock()?.catch(()=>{}) } catch { /* Drag remains available. */ }
  }
})
canvas.addEventListener('pointercancel',()=>{ drag=false })
document.addEventListener('mousemove',e=>{
  if(fixed||mode==='overview'||(!drag && document.pointerLockElement!==canvas)) return
  travel+=Math.abs(e.movementX)+Math.abs(e.movementY)
  const target=mode==='fly'?fly:player
  const limit=mode==='fly'?Math.PI/2:1.45
  target.yaw+=e.movementX*.0025
  target.pitch=T.MathUtils.clamp(target.pitch-e.movementY*.0025,-limit,limit)
})
canvas.addEventListener('wheel',e=>{
  if(mode!=='fly' || e.ctrlKey || e.metaKey) return
  e.preventDefault()
  const pixels=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1)
  setFlySpeed(fly.speed*Math.exp(T.MathUtils.clamp(-pixels*.0015,-3,3)))
},{passive:false})

let previous=0,lastFrameMs=0,avgFrameMs=0
const down=(code:string)=>Number(keys.has(code))
function render(now:number) {
  lastFrameMs=previous?now-previous:0
  previous=now
  avgFrameMs=avgFrameMs?avgFrameMs*.94+lastFrameMs*.06:lastFrameMs
  const tick=performance.now()
  const wallSec=rush.active?(tick-lastTick)/1000:lastFrameMs/1000
  lastTick=tick
  const dt=Math.min(.1,wallSec)
  windRotor.rotation.z=now*.00035
  texture('waterNormal')?.offset.set(now*.000018,now*.000012)
  // Keep the countdown running while stationary, in overview and after a throttled frame.
  if(rush.started) advanceRush(fixed || mode==='overview'?wallSec:wallSec-dt,false)
  if(!fixed && mode!=='overview' && !rush.finished) {
    const forward=down('KeyW')-down('KeyS'),right=down('KeyD')-down('KeyA')
    const run=keys.has('ShiftLeft')||keys.has('ShiftRight')
    if(mode==='fly') {
      const up=Math.max(down('KeyE'),down('Space'))-Math.max(down('KeyQ'),down('KeyC'))
      fly.step({forward,right,up,boost:run},dt)
      updateFlySpeed(run)
    } else if(forward||right||jump||!player.grounded) move({forward,right,run,jump},dt)
    else if(rush.started) advanceRush(dt,false)
    jump=false
    const stride=forward||right ? Math.sin(now*(run?.014:.009))*.54 : 0
    avatar.limbs.forEach((limb,i)=>limb.rotation.x=(i===1||i===2)?stride:-stride)
  }
  syncCamera(dt)
  if(guide.visible) updateArrows()
  sky.position.copy(camera.position)
  if(!el('trip').hidden) {
    const sec=Math.floor(player.elapsed)
    const title=player.arrived?'已到达 A2 · 二号公共教学楼':'前往 A2 · 二号公共教学楼'
    const clock=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0')
    if(el('goal').textContent!==title) el('goal').textContent=title
    if(el('time').textContent!==clock) el('time').textContent=clock
    const meters=player.distance.toFixed(1)+' m'
    if(el('meters').textContent!==meters) el('meters').textContent=meters
  }
  renderer.render(scene,camera)
}
function getPerformanceStats() {
  const {calls,triangles}=renderer.info.render
  return {drawCalls:calls,triangles,fps:avgFrameMs?1000/avgFrameMs:0,lastFrameMs,avgFrameMs}
}
const initial=params.get('cam')
if(initial && Object.hasOwn(targets,initial)) setFixedCamera(initial)
else setCameraMode('fp')
const ready=loadBuildings(buildings).then(()=>{
  // Three r180 uses scene.environmentIntensity unless the material binds its own map.
  scene.traverse(node=>{
    if(node instanceof T.Mesh && node.material instanceof T.MeshStandardMaterial &&
       node.material.envMapIntensity!==1 && !node.material.envMap) node.material.envMap=scene.environment
  })
  updateHUD()
  renderer.shadowMap.needsUpdate=true
  render(performance.now())
  renderer.setAnimationLoop(render)
})
const app={waitUntilReady:()=>ready,setFixedCamera,setCameraMode,teleportPlayer,
  setFlyNoclip,setFlySpeed,teleportFly,stepFly,getFlyState,
  resetPlayer,stepMovement,getPlayerState,getPerformanceStats,startRushMode,stopRushMode,getRushState}
declare global { interface Window { __CAMPUS_APP__: typeof app } }
window.__CAMPUS_APP__=app
