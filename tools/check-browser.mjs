// 进镇和回村的连续验证复用前一项生成的真实进度，保持执行顺序。
import {spawnSync} from 'node:child_process'
import {existsSync} from 'node:fs'
const run=path=>{
  const {status,error}=spawnSync(process.execPath,[path],{stdio:'inherit',windowsHide:true})
  if(error)throw error
  if(status!==0)process.exit(status??1)
}
if(!['归乡','归乡·手机'].every(name=>existsSync('dist/'+name+'.html')))run('legacy/tools/build.mjs')
for(const check of [
  'scene-check','cast-check','action-check','control-check','camera-check',
  'check-village-hud','check-village','check-village-life','check-village-kitchen',
  'trip-objects-check','check-village-trip','town-map-check','check-town-walk','check-village-gm',
  'check-hunger','check-lunch','check-noodle','check-seed-shop',
  'check-career','check-craft','check-service','check-workroom','check-free-cook','check-fitout','check-shop-world','check-dining'
]){
  console.log('浏览器检查',check)
  run('tests/browser/'+check+'.mjs')
}
