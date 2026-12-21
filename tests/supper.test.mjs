import test from 'node:test'
import assert from 'node:assert/strict'
import {create,sleep} from '../engine.mjs'
import {crowd} from '../walk.mjs'
import {initJourney,lanes,nearSite,routeTo} from '../lanes.mjs'
import {districts} from '../districts.mjs'
import {chooseGoal,waypoint,gates,mark} from '../wayfinder.mjs'
import {startDialogue,advanceDialogue,dialogueState,dialogueView} from '../dialogue.mjs'
import {completeChore} from '../supper.mjs'
import {supperLeads,supperMarkers} from '../homecoming.mjs'
import {today,record,nightNote} from '../daybook.mjs'
import {motive,threadText} from '../intention.mjs'
import {read,encode,decode} from '../storage.mjs'
import {farmStep} from '../gardening.mjs'
import {localActions} from '../business.mjs'
import {shopManagement,rememberPlan,shopOrder} from '../shop-orders.mjs'
function reload(s){
 const d=read();d.slots[0]=s
 const copy=decode(encode(d)).slots[0]
 assert.deepEqual(copy.supper,s.supper)
 assert.deepEqual(dialogueView(copy),dialogueView(s))
 Object.assign(s,copy)
}
function talk(s,id,i=0){
 assert.ok(startDialogue(s,id),id)
 reload(s)
 let v=advanceDialogue(s,'fast')
 if(v.options){assert.ok(v.options[i]);advanceDialogue(s,i);reload(s);v=advanceDialogue(s,'fast')}
 assert.equal(v.done,true)
 return v
}
function go(s,area='home',room=''){
 s.place=nearSite(area)
 s.walk={area,room,x:room?400:560,y:room?423:541,dir:'down',ride:false}
}
function fresh(photo='shoes'){
 const s=create('小满')
 dialogueState(s);initJourney(s,true,districts.station)
 talk(s,'opening');go(s);talk(s,'gate');talk(s,photo)
 return s
}
const goal=s=>chooseGoal(s,crowd(s))
test('一把菜有去处，独处、手动换目标和跨区时仍可回来做饭',()=>{
 const s=fresh()
 assert.equal(goal(s).kind,'crop')
 farmStep(s,0);s.journey.harvested=true
 assert.equal(goal(s).id,'supper:cook')
 const desk=supperMarkers(s,'home','home')
 assert.ok(desk.find(o=>o.id==='chron:0'))
 assert.equal(crowd(s).filter(n=>n.id==='li'&&n.room==='home').length,1)
 go(s,'river')
 const path=waypoint(s,[],gates(s,lanes.river))
 assert.equal(path.object.id,'home')
 assert.match(motive(path.goal),/白梨/)
 const plan=mark('street','巷口食堂','','food')
 s.journey.goal=plan;s.journey.paused=true;reload(s)
 assert.equal(goal(s),null)
 assert.equal(chooseGoal(s,[],true).id,'food')
 s.journey.paused=false;go(s,'home','home')
 assert.equal(goal(s).id,'food')
 const count=s.bag.时蔬
 assert.ok(completeChore(s,'cook'));assert.equal(completeChore(s,'cook'),'')
 assert.equal(s.bag.时蔬,count-1)
 assert.equal(s.supper.source,'garden')
 assert.equal(goal(s).id,'supper:table')
 assert.equal(s.journey.goal.id,'food')
 assert.match(waypoint(s,[],supperMarkers(s,'home','home')).label,/上桌/)
 talk(s,'supper:table',1)
 assert.equal(goal(s).id,'food')
 assert.ok(nightNote(s).join('').includes('收碗'))
 s.journey.goal=null
 assert.equal(goal(s).id,'supper:wash')
 assert.ok(completeChore(s,'wash'));assert.equal(completeChore(s,'wash'),'')
 assert.equal(goal(s).id,'chron:0')
 talk(s,'chron:0')
 assert.equal(goal(s),null)
 assert.match(threadText(s),/白梨/)
 sleep(s);reload(s)
 assert.match(today(s)[0].line,/票根/)
 assert.equal(goal(s).id,'supper:ticket')
})
test('手里没有菜、退出对白、深夜留碗都不会多扣一份食材',()=>{
 const s=fresh('skip');go(s,'home','home')
 delete s.bag.时蔬
 assert.equal(goal(s).id,'supper:cook')
 assert.ok(startDialogue(s,'supper:talk'));advanceDialogue(s,'leave')
 assert.equal(s.supper.meal,'waiting')
 assert.match(completeChore(s,'cook'),/白梨留的/)
 assert.equal(s.bag.时蔬,undefined)
 reload(s);sleep(s)
 assert.equal(s.supper.meal,'alone')
 assert.doesNotMatch(threadText(s),/第四遍/)
 talk(s,'supper:bowl',1);assert.equal(s.supper.meal,'alone')
 talk(s,'supper:bowl',0)
 assert.equal(s.supper.meal,'kept')
 assert.ok(!startDialogue(s,'supper:bowl'))
 const late=fresh();go(late,'home','home');late.minute=1379
 assert.equal(completeChore(late,'cook'),'')
 assert.equal(late.supper.meal,'waiting')
})
test('独处、还碗、三种回票和不回票分开保存；不把沉默记作一起吃过',()=>{
 for(const [i,seat] of ['keep','release','later',''].entries()){
  const s=fresh('skip');go(s,'home','home')
  if(i!==3){
   talk(s,'supper:talk',1)
   assert.equal(s.supper.meal,'alone')
   talk(s,'supper:bowl',2)
   assert.equal(s.supper.meal,'returned')
  }
  assert.equal(startDialogue(s,'supper:ticket'),false)
  sleep(s);reload(s)
  if(i!==3){
   talk(s,'supper:ticket',i)
   assert.ok(!startDialogue(s,'supper:ticket'))
   assert.equal(goal(s).id,'supper:walk')
  }else assert.match(today(s)[0].line,/门响/)
  reload(s)
  assert.equal(s.supper.seat,seat)
  assert.doesNotMatch(threadText(s),/第四遍/)
 }
})
test('同行线要走到回水湾才算完成，第二天才能决定挂照或自留',()=>{
 for(const [i,result] of ['station','private'].entries()){
  const s=fresh('skip')
  go(s,'river')
  talk(s,'supper:walk',1)
  assert.equal(s.supper.walk,'')
  talk(s,'supper:walk')
  assert.equal(goal(s).id,'supper:bank')
  assert.deepEqual(crowd(s).filter(n=>n.id==='qiao').map(n=>[n.place,n.x,n.y]),[['river',521,531]])
  for(const m of supperMarkers(s,'river','')){
   const last=routeTo(s.walk,m,lanes.river).at(-1)
   assert.ok(last&&Math.hypot(last.x-m.x,last.y-m.y)<70)
  }
  talk(s,'supper:bank');go(s)
  assert.equal(startDialogue(s,'supper:print'),false)
  sleep(s)
  assert.equal(goal(s).id,'supper:print')
  talk(s,'supper:print',i);reload(s)
  assert.equal(s.supper.walk,result)
  assert.match(threadText(s),i?/桌上/:/候车室/)
  assert.equal(s.dialogue.photo,'skip')
  assert.equal(Object.keys(s.business.shops).length,0)
 }
})
test('备货按已有原料跳步，主动选择采集时走向田间；集市把缺货排在最前',()=>{
 const s=fresh()
 s.money=5000
 shopManagement(s,'food')[0].finish()
 s.bag.时蔬=0
 const q=shopOrder(s,'food',0)
 assert.ok(rememberPlan(s,q))
 const first=goal(s)
 assert.equal(first.area,'market')
 assert.match(first.label,/时蔬/)
 s.journey.goal={...mark('street','食堂','','food'),source:'farm',ingredient:'时蔬'}
 go(s,'farm');reload(s)
 assert.equal(waypoint(s,[],lanes.farm.objects).object.type,'farm')
 s.journey.goal=null
 const store=localActions(s,'market')[0].run()
 assert.equal(store.items[0].label,'时蔬')
 Object.assign(s.bag,s.business.plan.needs)
 assert.equal(goal(s).id,'food')
})
test('只给新人生留下司机和白梨的承诺；导入损坏的饭局和日记会被拦下',()=>{
 for(const free of [true,false]){
  const s=create('小满',free?'free':'life')
  dialogueState(s,true);initJourney(s,free,districts.station);reload(s)
  assert.equal(s.supper,undefined);assert.deepEqual(supperLeads(s),[])
 }
 const s=fresh();record(s,'a','早饭');record(s,'a','饭后')
 assert.equal(today(s).length,1)
 const data=read();data.slots[0]=s
 const raw=encode(data)
 assert.throws(()=>decode(raw.replace('"meal":"waiting"','"meal":"broken"')))
 assert.throws(()=>decode(raw.replace('"key":"a","line":"饭后"','"key":"a","line":null')))
})
