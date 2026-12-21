import {test} from 'node:test'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {readFile} from 'node:fs/promises'
import {basename,resolve} from 'node:path'
import {spawnSync} from 'node:child_process'
import {chapter} from '../src/debug/gm-chapters.mjs'
import {goal} from '../src/systems/travel/guides.mjs'
import {tripObjects,tripSteps} from '../src/data/travel.mjs'
import {rows} from '../src/data/tables.mjs'

// 使用另一批内存数据运行完整游戏规则，磁盘上的 Excel 和导出文件保持不动。
async function adjusted(){
  const edited={
    coach:rows=>Object.assign(rows[0],{lastOut:905,lastBack:1088,ride:25}),
    tripStep:rows=>{rows.find(r=>r.segmentId===12007).journal='回去坐 {lastBack} 的班车。'},
    guide:rows=>{Object.assign(rows.find(r=>r.gate==='takeParcel'),{point:'noodles',title:'去找{noodles}'})},
    lifeEvent:rows=>{Object.assign(rows.find(r=>r.key==='gather'),{energy:-6})},
    lifeRule:rows=>{rows[0].openingWeather='阴'},
    neighbor:rows=>{rows.find(r=>r.gate==='chiefPhone').text='留个电话，改天见。'},
    propRule:rows=>{rows[0].dragRatio=.6},
    propScene:rows=>{rows.find(r=>r.actionId===21301).progress='捞纸船 {step}／{total}'},
    propStep:rows=>{rows.find(r=>r.id===32301).hint='在荷叶下找一找。'},
    propTarget:rows=>{Object.assign(rows.find(r=>r.key==='push'),{x:22,dx:135,effect:'tap'})},
    propCaption:rows=>{
      rows.find(r=>r.key==='destination').text='{player}的箱子'
      rows.find(r=>r.key==='sum').text='货款 {amount} 元'
      rows.find(r=>r.key==='lightOff').text='熄灯'
    }
  }
  const plugin={name:'task-variants',setup(builder){
    builder.onLoad({filter:/\.json$/},async({path})=>{
      const edit=edited[basename(path,'.json')]
      if(!edit)return
      const data=JSON.parse(await readFile(path,'utf8'))
      edit(data)
      return {contents:JSON.stringify(data.reverse()),loader:'json'}
    })
  }}
  const result=await build({
    stdin:{resolveDir:resolve(import.meta.dirname,'../src'),contents:[
      "export {chapter} from './debug/gm-chapters.mjs'",
      "export {goal} from './systems/travel/guides.mjs'",
      "export {act,restore} from './core/state.mjs'",
      "export {dateOf} from './systems/life/life.mjs'",
      "export {lifePage} from './ui/life-pages.mjs'",
      "export {propRule,propScenes,propCaptions} from './data/trip-objects.mjs'",
      "export {ledgerHTML,lightHTML} from './ui/trip-pages.mjs'"
    ].join('\n')},bundle:true,format:'esm',plugins:[plugin],write:false
  })
  return import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'))
}

test('同一份旧档换班车时间与任务目标后，保留原记录，新流程使用新配置',async()=>{
  const before=chapter('out')
  assert.equal(goal(before).id,'parcel')
  const next=await adjusted()
  const saved=next.restore(JSON.stringify(before))
  assert.deepEqual(saved.entries,before.entries)
  assert.equal(next.goal(saved).id,'noodles')
  assert.equal(next.goal(saved).title,'去找陈川')
  const fresh=next.chapter('out')
  assert.equal(fresh.minute,before.minute-10)
  assert.equal(fresh.entries.at(-1).text,'回去坐 18:08 的班车。')
  const page=next.lifePage(fresh,'social','',{date:next.dateOf(fresh),goal:next.goal(fresh)})
  assert.match(page,/留个电话，改天见。/)
  const gather=next.chapter('gather')
  assert.equal(next.dateOf(gather).weather,'阴')
  const energy=gather.energy
  next.act(gather,next.goal(gather).id)
  assert.equal(gather.energy,energy-6)
})

test('所有实物互动与后续剧情的地图和阶段匹配',()=>{
  for(const row of rows('tripAction')){
    const action=tripObjects[row.key],step=tripSteps[action.follow]
    assert.equal(action.zone,step.zone)
    assert.equal(action.stage,step.stage)
  }
})

test('道具按序号组装，操作热区、画布题签和账本可独立调整',async()=>{
  const {propRule,propScenes,propCaptions,ledgerHTML,lightHTML}=await adjusted()
  const [first,second]=propScenes.pole.steps
  assert.equal(first.progress,'捞纸船 1／2')
  assert.equal(first.hint,'在荷叶下找一找。')
  assert.equal(second.targets[0].id,'pull')
  assert.deepEqual(propScenes.cargo.steps[0].targets.map(t=>t.id),['cargo','umbrella','leaf'])
  const {x,dx,effect}=first.targets[0]
  assert.deepEqual({x,dx,effect},{x:22,dx:135,effect:'tap'})
  assert.equal(propRule.dragRatio,.6)
  assert.equal(propCaptions.destination,'小满的箱子')
  const state={trip:{sale:{day:7,goods:{南瓜:2,青菜:0}},saleAmount:13,light:true},walks:{}}
  const ledger=ledgerHTML(state)
  assert.match(ledger,/货款 13 元/)
  assert.match(ledger,/南瓜 ×2/)
  assert.doesNotMatch(ledger,/青菜/)
  assert.match(lightHTML(state),/熄灯/)
})

test('导表拦下错误班次、无效落点、断开的互动和日记变量',()=>{
  const run=spawnSync(process.env.PYTHON||'python',['-B','-X','utf8','-c',String.raw`
import json,sys
from pathlib import Path
sys.path.insert(0,'tools/config')
import task_rules
read=lambda p:json.loads(Path(p).read_text(encoding='utf8'))
schema=read('config/schema/tables.json')
db={k:{row['id']:row for row in read('config/generated/'+k+'.json')} for k in schema['tables']}
def check():
    issues=[]
    task_rules.validate(db,schema,lambda *args: issues.append(args))
    return issues
assert not check()
for table,field,value,code in [
    ('coach','ride',-1,'E_BUS'),('guide','point','notInMap','E_TARGET'),
    ('tripAction','nextId',12016,'E_STEP'),('lifeEvent','journal','{noSuchVariable}','E_TEMPLATE'),
    ('propRule','dragRatio',1.1,'E_GESTURE'),('propStep','delayMs',0,'E_GESTURE'),
    ('propScene','progress','{unknown}','E_TEMPLATE'),('propTarget','w',850,'E_GESTURE'),
    ('propTarget','effect','unknown','E_PROP'),('propTarget','actorId',9004,'E_PROP'),
    ('propCaption','key','noWaybill','E_PROP')]:
    row=next(iter(db[table].values()))
    old=row[field]
    row[field]=value
    issues=check()
    assert any(e[0]==table and e[3]==code for e in issues), (table,issues)
    row[field]=old
`],{cwd:resolve(import.meta.dirname,'..'),encoding:'utf8'})
  if(run.error)throw run.error
  assert.equal(run.status,0,run.stderr)
})
