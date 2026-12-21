import test from 'node:test'
import assert from 'node:assert/strict'
import {create,sleep,resolve} from '../engine.mjs'
import {arcMorning,arcLeads,arcMarkers,arcObjects,tradeMemory,tradeFeedback,validArcs} from '../trade-arcs.mjs'
import {paths,tradeTuning} from '../trade-arcs-data.mjs'
import {dialogueState,startDialogue,advanceDialogue,dialogueView} from '../dialogue.mjs'
import {shopOrder,shopManagement,rememberPlan} from '../shop-orders.mjs'
import {shopView,dropMeal,shopHint} from '../shop-memory.mjs'
import {closeService} from '../serving.mjs'
import {workshopGame,onGesture} from '../shop-work.mjs'
import {localActions} from '../business.mjs'
import {goods,routes} from '../business-data.mjs'
import {encode,decode,read} from '../storage.mjs'
import {lanes,nearSite,initJourney} from '../lanes.mjs'
import {districts} from '../districts.mjs'

function reload(s){
  assert.ok(validArcs(s))
  const save=read();save.slots[0]=s
  const restored=decode(encode(save)).slots[0]
  assert.deepEqual(restored.arcs,s.arcs)
  return restored
}
function move(s,area,x,y,room=''){
  s.walk={x,y:y+8,area,room,dir:'up',ride:false}
  s.place=nearSite(area)
}
function fresh(id){
  const s=create('田甜','life',{},17)
  s.money=8000
  s.social.invite=null
  dialogueState(s,true);initJourney(s,false)
  s.bag=Object.fromEntries(Object.keys(goods).map(n=>[n,8]))
  move(s,'street',123,241,'street')
  if(id)finish(shopManagement(s,id)[0])
  return s
}
function finish(q){
  assert.ok(q)
  const r=q.finish()
  assert.ok(r.line,r.error)
  assert.ok(q.finish().error)
  return r.line
}
function next(s){
  sleep(s)
  while(s.event)resolve(s,0)
  assert.deepEqual(arcMorning(s),[])
  assert.ok(validArcs(s))
}
function scene(s,id,choice){
  const markerId='trade:'+id
  const lead=arcLeads(s).find(l=>l.id===markerId)
  assert.ok(lead?.why&&lead?.desc)
  const area=lanes[lead.area]||districts[lead.area]
  const marker=arcMarkers(s,lead.area,'').find(o=>o.id===markerId)
  assert.ok(marker)
  assert.ok(marker.label&&marker.label.length<=7)
  const {x,y}=marker
  assert.ok(area.pass(x,y,8)&&area.pass(x,y+16,3))
  const objects=area.ground?area.objects(s):area.objects
  assert.ok(objects.every(o=>Math.hypot(x-o.x,y-o.y)>90))
  assert.ok(arcObjects(s,lead.area).some(o=>o.x===x&&o.y===y))
  assert.deepEqual(arcMarkers(s,lead.area,'home'),[])
  move(s,lead.area,x,y)
  const before=structuredClone(s.arcs)
  assert.ok(startDialogue(s,markerId))
  advanceDialogue(s,'leave')
  assert.deepEqual(s.arcs,before)
  assert.ok(startDialogue(s,markerId))
  const first=dialogueView(s)
  assert.deepEqual(dialogueView(reload(s)),first)
  advanceDialogue(s,'fast')
  assert.ok(dialogueView(s).options[choice]!==undefined)
  advanceDialogue(s,choice)
  assert.deepEqual(s.arcs,before)
  const file=reload(s)
  advanceDialogue(file,'fast')
  advanceDialogue(s,'fast')
  assert.deepEqual(file.arcs,s.arcs)
  assert.equal(s.dialogue.pending,null)
  assert.ok(!startDialogue(s,markerId))
  assert.equal(validArcs(s),true)
  return first
}
function meal(s,destination){
  move(s,'street',123,241,'street')
  const q=shopOrder(s,'food')
  assert.equal(q.person,'yan')
  const initial=s.money
  const message=finish(q)
  if(s.arcs?.food?.phase==='work'){
    assert.match(message,s.arcs.food.choice?/端到左边客桌/:/放进门边矮柜/)
    assert.ok(message.includes(shopHint(s)))
  }
  assert.ok(s.home.service)
  assert.equal(s.money,initial)
  const cash=s.home.service.cash
  const out=dropMeal(s,destination)
  assert.equal(s.money,initial+cash)
  assert.equal(dropMeal(s,destination),'')
  return out
}
function repair(s,choice){
  const before=structuredClone(s.bag)
  const cash=s.money,count=s.business.shops.craft.count
  const q=shopOrder(s,'craft',0,'repair')
  assert.ok(q.repair)
  const g=workshopGame(q,shopView(s,'craft'))
  assert.equal(g.task,choice?'stitch':'cut')
  const points=g.route||[[g.target,80],[g.target,265]]
  onGesture(g,'start',...points[0])
  points.slice(1).forEach(xy=>onGesture(g,'move',...xy))
  onGesture(g,'end',...points.at(-1))
  assert.ok(g.completed)
  finish(q)
  assert.equal(s.money,cash)
  assert.equal(s.business.shops.craft.count,count)
  assert.deepEqual(s.bag,before)
  assert.equal(shopOrder(s,'craft',0,'repair'),null)
}
function verifyTradition(s,id,choice){
  const other=structuredClone(s)
  delete other.arcs
  const index=id==='inn'||id==='flower'?choice:0
  const route=id==='food'&&!choice?'box':'local'
  const q=shopOrder(s,id,index,route),old=shopOrder(other,id,index,route)
  if(id==='garden'&&!choice){
    assert.equal(q.row.partnerCrop,true)
    assert.ok(!old.row.partnerCrop)
  }else{
    assert.ok(q.option.time<old.option.time||q.option.cash>old.option.cash,id+' '+choice)
    assert.ok(q.notes.some(n=>n.includes(paths[id].effect[choice])))
  }
}
for(const id of Object.keys(routes))for(const choice of [0,1])test(routes[id].name+' · '+paths[id].choices[choice][0]+'，交付、次日实物、亲手践约、复访与经营差异',()=>{
  const s=fresh(id)
  assert.deepEqual(arcLeads(s),[])
  const person=s.social.byId[paths[id].friend]
  const initial=person.bond
  if(id==='food')meal(s,choice?'table':'box')
  else finish(shopOrder(s,id))
  assert.ok(tradeFeedback(s))
  const memory=tradeMemory(s)
  assert.ok(memory)
  assert.ok(validArcs(s))
  assert.equal(s.arcs[id].phase,'tomorrow')
  assert.equal(arcLeads(s).length,0)
  for(const area of ['street','farm','tea','market','station'])assert.deepEqual(arcObjects(s,area),[])
  next(s)
  assert.equal(tradeFeedback(s,0),memory)
  assert.equal(tradeFeedback(s),'')
  assert.equal(s.arcs[id].phase,'letter')
  assert.equal(arcLeads(s).length,1)
  const funds=s.money,vegetables=s.bag.时蔬
  person.last.talk=s.days
  scene(s,id,choice)
  assert.equal(s.arcs[id].phase,'work')
  assert.equal(s.money,funds)
  if(id==='garden')assert.equal(s.bag.时蔬,vegetables+1)
  const lead=arcLeads(s)[0]
  if(lead.kind==='shop'){
    assert.equal(lead.id,id)
    if(id==='food')meal(s,choice?'table':'box')
    if(id==='craft')repair(s,choice)
    if(id==='garden'){
      finish(shopOrder(s,id))
      assert.equal(s.arcs.garden.phase,'work')
      finish(shopOrder(s,id,0))
      assert.equal(s.arcs.garden.crop,0)
      assert.ok(s.business.shops.garden.crop.partnerCrop)
    }
  }else{
    scene(s,id,0)
    assert.equal(s.money,funds)
  }
  assert.equal(s.arcs[id].phase,'echo')
  assert.equal(arcLeads(s).length,0)
  next(s)
  assert.equal(s.arcs[id].phase,'returned')
  scene(s,id,0)
  assert.equal(s.arcs[id].phase,'done')
  assert.equal(person.bond,initial+tradeTuning.bond)
  assert.equal(arcLeads(s).length,0)
  assert.equal(tradeMemory(s),paths[id].memory[choice])
  if(id==='garden'){
    const before=s.bag.时蔬
    if(!choice){
      const wet=s.business.shops.garden.crop.watered
      finish(shopOrder(s,id))
      assert.equal(s.bag.时蔬,before+1+Number(wet)+tradeTuning.extraCrop)
    }else finish(shopOrder(s,id))
  }
  verifyTradition(reload(s),id,choice)
  next(s)
  assert.equal(arcLeads(s).length,0)
  assert.equal(person.bond,initial+tradeTuning.bond)
})
test('跳过首单、旧存档、借场、帮手、代办、同桌改约和换代不冒认首日经历',()=>{
  const s=fresh()
  for(const id of Object.keys(routes)){
    finish(shopOrder(s,id))
    assert.equal(s.arcs,undefined)
    finish(shopManagement(s,id)[0])
    s.business.shops[id].level=2
    finish(shopOrder(s,id,0,'staff'))
    assert.equal(s.arcs,undefined)
  }
  assert.equal(reload(s).arcs,undefined)
  assert.equal(tradeMemory(s),'')
  assert.deepEqual(arcObjects(s,'street'),[])
  const a=fresh('food')
  finish(shopOrder(a,'food'))
  closeService(a)
  assert.equal(a.arcs,undefined)
  next(a)
  meal(a,'table')
  next(a)
  scene(a,'food',0)
  meal(a,'table')
  assert.equal(a.arcs.food.actual,1)
  assert.match(tradeMemory(a),/临时换了/)
  next(a)
  assert.ok(arcLeads(a).length)
  a.generation++
  assert.deepEqual(arcLeads(a),[])
  assert.ok(validArcs(a))
})
test('非首单条件的同名项目、伪造日期和越界索引都不能直接写成完成回忆',()=>{
  const s=fresh('food')
  meal(s,'box')
  for(const wrong of [{phase:'unknown'},{dates:[]},{index:-1},{day:8},{first:1},
    {dates:[[0,40000]]},{choice:0},{phase:'work',choice:0},{phase:'returned',choice:1,actual:0,dates:[[0,500],[0,580],[1,770]]}]){
    const t=structuredClone(s)
    Object.assign(t.arcs.food,wrong)
    assert.equal(validArcs(t),false)
  }
  assert.equal(validArcs({arcs:{madeup:{}}}),false)
  assert.equal(validArcs({arcs:[]}),false)
})
test('集市只将备货单上仍短缺的货提到前面，其余顺序保持',()=>{
  const s=fresh('food')
  const items=()=>localActions(s,'market')[0].run().items.map(m=>m.label)
  const before=items()
  rememberPlan(s,shopOrder(s,'food',1))
  assert.deepEqual(items(),before)
  delete s.bag.莲藕
  assert.deepEqual(items(),['莲藕',...before.filter(k=>k!=='莲藕')])
  delete s.bag.鲜鱼
  assert.deepEqual(items(),['鲜鱼','莲藕',...before.filter(k=>!['鲜鱼','莲藕'].includes(k))])
})
