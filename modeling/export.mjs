import {readFileSync,writeFileSync} from 'node:fs'
import {Model, prepareSigns} from './mesh.mjs'
import {library} from './library.mjs'
import {gate} from './gate.mjs'
import {teaching} from './teaching.mjs'
import {dorm} from './dorm.mjs'
import {canteen} from './canteen.mjs'
import {activity} from './activity.mjs'
import {tech} from './tech.mjs'

const recipes={
  A0:['tuwen_center',library],
  G1:['gate_1',gate],
  A1:['teaching_1',teaching],
  A2:['teaching_2',teaching],
  A3:['teaching_3',teaching],
  C1:['dorm_1',dorm],
  C2:['dorm_2',dorm],
  C10:['canteen_1',canteen],
  B4:['activity_center',activity],
  P3_TECH:['power_tech',tech],
}
const labels={
  crown:'上海电力大学',library:'图文信息中心',gate:'上海电力大学',motto:'务实致用  明理致远',
  A1:'A1',A2:'A2',A3:'A3',lobby:'A2 二号公共教学楼',
  C1:'C1 一号学生公寓',C2:'C2 二号学生公寓',C10:'C10 一号食堂'
}
const {buildings}=JSON.parse(readFileSync('public/data/campus_layout.json'))
const only=process.argv[2]
if(only && !recipes[only]) throw Error('Unknown model '+only)
prepareSigns(labels)
const models={}
let total=0
for(const [id,[slug,build]] of Object.entries(recipes)) {
  const name=id+'_'+slug+'.glb'
  models[id]=name
  if(only && only!==id) continue
  const t=performance.now()
  const {footprint_m:p,height_m_est:h,center}=buildings.find(b=>b.id===id)
  const m=new Model()
  build(m,{id,w:p.width_ew,d:p.depth_ns,h,x:center.threejs_x,z:center.threejs_z})
  const glb=m.glb(id)
  const triangles=[...m.groups.values()].reduce((n,g)=>n+g.i.length/3,0)
  total+=triangles
  writeFileSync('public/models/'+name,glb)
  console.log(name,glb.length,'bytes',triangles,'triangles',Math.round(performance.now()-t),'ms')
}
if(!only) writeFileSync('public/models/manifest.json',JSON.stringify({models},null,2)+'\n')
console.log('Total triangles',total)
