import {build} from 'esbuild'
import {basename,resolve} from 'node:path'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import test from 'node:test'
import {act,advance,currentLine,doWork,restore} from '../src/core/state.mjs'
import {chapter} from '../src/debug/gm-chapters.mjs'
import {morning,morningCue,morningNodes,followStory} from '../src/systems/story/morning.mjs'
import {grant} from '../src/systems/reward/rewards.mjs'
import {ledgerHTML} from '../src/ui/trip-pages.mjs'
import {get} from '../src/data/tables.mjs'

const read=s=>{while(s.talk)advance(s)}
const resume=s=>restore(JSON.stringify(s))
function atDoor(){
  const s=chapter('cook')
  doWork(s,'cook')
  read(s)
  act(s,'bed')
  read(s)
  act(s,'go-home')
  return s
}

function previous(s){
  const copy=structuredClone(s)
  copy.format='village-1'
  for(const field of ['morningNodeId','claimedRewards','cropIds','stakeItemId','items'])delete copy[field]
  delete copy.trip.saleAmount
  return copy
}

test('脚本沿 nextId 前进，插句后节点、角色动作和发奖不会随表格行号移动',()=>{
  const nodes=new Map(morningNodes.map(n=>[n.id,n]).reverse())
  nodes.set(5003,{...nodes.get(5003),nextId:5010})
  nodes.set(5010,{id:5010,storyId:morning.id,nextId:5004,rewardId:null})
  assert.deepEqual(followStory(morning,id=>nodes.get(id)).slice(2,5).map(n=>[n.id,n.rewardId]),
    [[5003,null],[5010,null],[5004,3001]])
  const s=atDoor()
  for(const node of morningNodes){
    assert.equal(s.morningNodeId,node.id)
    assert.equal(currentLine(s)[1],node.text)
    assert.equal(morningCue(s.line,'chief'),[5003,5004].includes(node.id)?'offerSeeds':node.id===5007?'pointToSoil':undefined)
    assert.equal(s.entries.some(e=>e.text===morning.journal),false)
    const notice=advance(s)
    if(s.morningNodeId===5004)assert.equal(notice,get('reward',3001).notice)
    if(!s.talk)assert.equal(notice,morning.hint)
  }
  assert.equal(s.phase,morning.finishPhase)
  assert.equal(s.entries.filter(e=>e.text===morning.journal).length,1)
})

test('村长送种的七个旧档位置按冻结节点续读，种子已用光也不补发',()=>{
  const s=atDoor()
  for(const [i,id] of [5001,5002,5003,5004,5005,5006,5007].entries()){
    const old=previous(s)
    old.line=i
    const next=resume(old)
    assert.equal(next.morningNodeId,id)
    assert.equal(currentLine(next)[1],get('node',id).text)
    assert.deepEqual(next.claimedRewards,i<3?[]:[3001])
    next.line=0
    const restored=resume(next)
    assert.equal(restored.morningNodeId,id)
    assert.equal(currentLine(restored)[1],get('node',id).text)
    read(restored)
    assert.equal(restored.bamboo,i<3?2:0)
    assert.equal(restored.seeds.菜心,i<3?3:0)
    assert.equal(grant(restored,3001),undefined)
    assert.deepEqual(resume(restored),restored)
  }
})

test('已成交小票从历史快照迁移，展示读实付金额，与当天余额和收购价无关',()=>{
  const old=previous(chapter('town'))
  const saved=resume(old)
  assert.equal(saved.trip.saleAmount,4)
  saved.trip.saleAmount=19
  const loaded=resume(saved)
  assert.match(ledgerHTML(loaded),/合计　19 元/)
  for(const corrupt of [s=>delete s.seeds.萝卜,s=>s.produce.菜心=-1,s=>s.crate.菜心='0',
    s=>s.trip.sale.goods.豆角=1,s=>s.seed='豆角',s=>s.plots[0].crop='豆角',s=>s.lastGift='豆角']){
    const bad=structuredClone(old)
    corrupt(bad)
    assert.equal(resume(bad),undefined)
  }
})

// 把试改数据仅交给内存中的第二个游戏实例，磁盘上的 Excel 和 JSON 全程只读。
async function changedBatch(){
  const fixture={name:'next-config',setup(builder){
    builder.onLoad({filter:/\.json$/},async({path})=>{
      const name=basename(path,'.json'),data=JSON.parse(await readFile(path,'utf8'))
      if(name==='manifest'){
        data.tables.node.rowCount++
        data.tables.crop.rowCount++
        data.tables.item.rowCount+=2
      }
      if(name==='item'){
        const renamed={2001:'小白菜',2002:'白萝卜',2003:'金瓜',2101:'白菜种',2102:'白萝卜籽',2103:'金瓜种'}
        for(const item of data)if(renamed[item.id])item.name=renamed[item.id]
        data.find(row=>row.id===2001).sellPrice=36
        data.push({...get('item',2001),id:2004,name:'豆角'},{...get('item',2101),id:2104,name:'豆角籽'})
      }
      if(name==='farmRule')data[0].lessonCropId=1002
      if(name==='crop')data.push({...get('crop',1001),id:1004,seedId:2104,produceId:2004})
      if(name==='node'){
        data.find(row=>row.id===5003).nextId=5010
        data.push({...get('node',5001),id:5010,nextId:5004,text:'新插入的对白'})
        data.reverse()
      }
      return {contents:JSON.stringify(data),loader:'json'}
    })
  }}
  const result=await build({stdin:{resolveDir:resolve(import.meta.dirname,'../src'),contents:`
    export * from './core/state.mjs'
    export {chapter} from './debug/gm-chapters.mjs'
    export {promised} from './systems/travel/trip.mjs'
    export {available} from './systems/cooking/recipes.mjs'
  `},
    bundle:true,format:'esm',plugins:[fixture],write:false})
  return import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'))
}

test('增加作物、调价、插话并打乱行序，上一批实付金额和节点进度不变',async()=>{
  const next=await changedBatch()
  const load=s=>next.restore(JSON.stringify(s))
  const sale=load(chapter('town'))
  assert.equal(sale.trip.saleAmount,4)
  assert.equal(next.quote(sale.trip.sale.goods),36)
  for(const stock of [sale.seeds,sale.produce,sale.crate,sale.trip.sale.goods])assert.equal(stock.豆角,0)
  assert.deepEqual(load(sale),sale)
  const old=atDoor()
  advance(old)
  advance(old)
  const before=load(old)
  next.advance(before)
  assert.equal(before.morningNodeId,5010)
  assert.equal(next.currentLine(before)[1],'新插入的对白')
  assert.equal(before.bamboo,0)
  next.advance(before)
  assert.equal(before.morningNodeId,5004)
  assert.equal(before.bamboo,2)
  assert.equal(before.seeds.豆角,0)
  advance(old)
  assert.deepEqual(load(old),before)
  assert.deepEqual(load(previous(old)),before)
})

test('改名后仍能教学、做菜、给许老师送菜、约粥和收取回礼',async()=>{
  const next=await changedBatch()
  const field=next.chapter('harvest')
  assert.deepEqual([field.day,field.plots[0].crop,field.plots[0].stage],[4,'白萝卜','ripe'])
  assert.equal(next.chapter('town').trip.sale.goods.白萝卜,1)
  const old=chapter('harvest')
  old.produce.南瓜=1
  old.produce.菜心=1
  const s=next.restore(JSON.stringify(old))
  const play=(...ids)=>{
    for(const id of ids){
      next.act(s,id)
      while(s.talk)next.advance(s,1)
    }
  }
  play('go-home','go-room')
  assert.equal(next.available(s,'小白菜'),'')
  assert.ok(next.useItem(s,'meal','小白菜'))
  assert.equal(s.trip.fried,true)
  play('go-home','go-center','teacher')
  assert.ok(next.useItem(s,'gift','金瓜'))
  assert.equal(next.promised(s),true)
  while(s.talk)next.advance(s)
  play('go-home','go-room')
  next.sleep(s)
  const before=s.seeds.金瓜
  play('go-home','go-center','teacher')
  assert.equal(s.seeds.金瓜,before+1)
  assert.deepEqual(next.restore(JSON.stringify(s)),s)
})
