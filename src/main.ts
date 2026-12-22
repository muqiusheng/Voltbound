import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { Player, type Input } from './player.ts'
import { cameras, route } from './layout.ts'
import { solids, floorAt } from './colliders.ts'
import { Batch } from './geometry.ts'
import { arcade } from './buildings.ts'
import { landscape } from './landscape.ts'
import { loadBuildings } from './modelLoader.ts'

type Mode = 'fp' | 'tp' | 'overview'
type XYZ = [number,number,number]
const params=new URLSearchParams(location.search)
const el=(id:string)=>document.getElementById(id)!
const canvas=el('scene') as HTMLCanvasElement
const renderer=new T.WebGLRenderer({canvas,antialias:true})
const scene=new T.Scene()
const camera=new T.PerspectiveCamera(64,1,.08,2600)
const player=new Player()
const orbit=new OrbitControls(camera,canvas)
orbit.enabled=false
orbit.minDistance=16
orbit.maxDistance=1900
orbit.maxPolarAngle=Math.PI*.47
orbit.screenSpacePanning=false
const buildings=new T.Group()
const fog=new T.Fog(0xd3e7ef,125,620)
scene.fog=fog
scene.background=new T.Color(0x91c9ef)
const sky=new T.Mesh(new T.SphereGeometry(2100,32,24),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  vertexShader:`varying float height;
    void main(){height=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying float height;
    void main(){
      gl_FragColor=vec4(mix(vec3(.67,.82,.9),vec3(.115,.439,.84),smoothstep(-.08,.72,height)),1.);
      #include <colorspace_fragment>
    }`
}))
const sun=new T.DirectionalLight(0xfff3dc,2.08)
sun.target.position.set(-45,0,119)
sun.position.set(65,185,193)
sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-165,right:165,top:165,bottom:-165,near:1,far:500})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.mapSize.set(2048,2048)
sun.shadow.normalBias=.09
sun.shadow.bias=-.00025
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate=false
scene.add(sky,new T.HemisphereLight(0xe2f3ff,0xe2d5c4,1.82),sun,sun.target,buildings,arcade(),...landscape())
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
  body.box(0,1.06,.19,.37,.49,.2,'#243549')
  body.box(0,.97,.3,.29,.19,.045,'#b97a45')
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
  return {group,limbs}
}
const avatar=student()
const arrows=new Batch()
for(let i=1;i<route.length;i++) {
  const a=route[i-1],b=route[i],dx=b.x-a.x,dz=b.z-a.z
  const len=Math.hypot(dx,dz),ux=dx/len,uz=dz/len
  for(let j=1;j<len;j+=3.5) {
    const x=a.x+ux*j,z=a.z+uz*j
    for(const s of [-1,1]) arrows.line(x,z,x-.57*ux+s*.5*uz,z-.57*uz-s*.5*ux,
      floorAt(x,z)+.085,.16,.025,'#008779')
  }
}
const guide=arrows.finish('P01 → P06',false)
scene.add(avatar.group,guide)

let mode:Mode='fp', fixed=false, blind=false, guided=true
let jump=false,drag=false,travel=0
const keys=new Set<string>()
const modes=document.querySelectorAll<HTMLButtonElement>('[data-mode]')
const places=document.querySelectorAll<HTMLButtonElement>('[data-place]')
const clean=params.get('hud')==='0'
function updateHUD() {
  const show=guided && !blind && !fixed && !clean
  el('hud').hidden=clean
  el('guide').hidden=blind
  el('guide').setAttribute('aria-pressed',String(guided))
  el('blind').setAttribute('aria-pressed',String(blind))
  el('trip').hidden=!show
  guide.visible=show
  el('places').hidden=blind || mode!=='overview'
  modes.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)))
  el('help').textContent=mode==='overview'?'左键旋转    右键平移    滚轮缩放':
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
  avatar.group.rotation.y=-yaw
  avatar.group.visible=!fixed && mode==='tp'
  if(fixed || mode==='overview') return
  if(mode==='fp') {
    camera.position.set(x,y+1.65,z)
    camera.rotation.set(pitch,-player.yaw,0,'YXZ')
    return
  }
  // Clip the smoothed camera arm against the same solid volumes as the player.
  ray.origin.set(x,y+1.36,z)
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
  CAM_P01:[-97.2,3,140],CAM_P04:[0,12,60],CAM_P06:[-45,4,97.2],
  CAM_A0_EAST:[0,18,0],CAM_G1_EAST:[425,4,-5],CAM_OVERVIEW:[0,0,0]
}
const presets:Record<string,[XYZ,XYZ]>={
  all:[[290,730,587],[0,0,0]],route:[[-26,133,270],[-56,0,157]],
  a0:[[152,78,58],[0,15,0]],g1:[[510,54,37],[421,3,-8.1]]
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
  fog.near=high?760:125
  fog.far=high?2200:620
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
  if(next==='overview') return overview('all')
  switchView(next)
  syncCamera()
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
  const start=new Player()
  teleportPlayer(start.x,start.y,start.z)
}
function stepMovement(input:Input,dtSec:number) {
  if(fixed || mode==='overview') setCameraMode('fp')
  player.step(input,dtSec)
  syncCamera()
}
function getPlayerState() {
  const {x,y,z,yaw,pitch,distance,elapsed,arrived}=player
  return {x,y,z,yaw,pitch,distance,elapsed,arrived,cameraMode:mode}
}
modes.forEach(b=>b.onclick=()=>setCameraMode(b.dataset.mode as Mode))
places.forEach(b=>b.onclick=()=>overview(b.dataset.place!))
el('reset').onclick=resetPlayer
el('blind').onclick=()=>{ blind=!blind; updateHUD() }
el('guide').onclick=()=>{ guided=!guided; updateHUD() }
window.addEventListener('blur',clearInput)
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('keydown',e=>{
  if(e.altKey || e.ctrlKey || e.metaKey) return
  if(e.code==='Space') e.preventDefault()
  if(e.repeat) return
  switch(e.code) {
    case 'Digit1': return setCameraMode('fp')
    case 'Digit2': return setCameraMode('tp')
    case 'Digit3': return setCameraMode('overview')
    case 'KeyR': return resetPlayer()
    case 'KeyH': return el('blind').click()
    case 'Space': jump=true; break
  }
  keys.add(e.code)
})
canvas.addEventListener('pointerdown',e=>{
  if(mode==='overview'||fixed||e.button!==0||document.pointerLockElement) return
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
  player.yaw+=e.movementX*.0025
  player.pitch=T.MathUtils.clamp(player.pitch-e.movementY*.0025,-1.45,1.45)
})

let previous=0,lastFrameMs=0,avgFrameMs=0
const down=(code:string)=>Number(keys.has(code))
function render(now:number) {
  lastFrameMs=previous?now-previous:0
  previous=now
  avgFrameMs=avgFrameMs?avgFrameMs*.94+lastFrameMs*.06:lastFrameMs
  const dt=Math.min(.1,lastFrameMs/1000)
  if(!fixed && mode!=='overview') {
    const forward=down('KeyW')-down('KeyS'),right=down('KeyD')-down('KeyA')
    const run=keys.has('ShiftLeft')||keys.has('ShiftRight')
    if(forward||right||jump||!player.grounded) player.step({forward,right,run,jump},dt)
    jump=false
    const stride=forward||right ? Math.sin(now*(run?.014:.009))*.54 : 0
    avatar.limbs.forEach((limb,i)=>limb.rotation.x=(i===1||i===2)?stride:-stride)
  }
  syncCamera(dt)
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
  renderer.shadowMap.needsUpdate=true
  render(performance.now())
  renderer.setAnimationLoop(render)
})
const app={waitUntilReady:()=>ready,setFixedCamera,setCameraMode,teleportPlayer,
  resetPlayer,stepMovement,getPlayerState,getPerformanceStats}
declare global { interface Window { __CAMPUS_APP__: typeof app } }
window.__CAMPUS_APP__=app
