import test from 'node:test'
import assert from 'node:assert/strict'
import {create,resolve,sleep} from '../engine.mjs'
import {read,encode,decode} from '../storage.mjs'
import {districts} from '../districts.mjs'
import {directions,initJourney,lanes,nearSite,routeTo} from '../lanes.mjs'
import {crowd,spots} from '../walk.mjs'
import {dialogueState,startDialogue,advanceDialogue,dialogueView} from '../dialogue.mjs'
import {shopManagement,shopOrder} from '../shop-orders.mjs'
import {pickTicket} from '../week-ticket.mjs'
import {stops} from '../trade-arcs-data.mjs'
import {validWeek,weekInfo,weekLeads,weekMarkers,weekMorning} from '../week-state.mjs'
import '../week-story.mjs'

function fresh(){
 const s=create('小满','life',{},17)
 dialogueState(s)
 initJourney(s,true,districts.station)
 Object.assign(s.dialogue,{opening:true,gate:true,photo:'skip'})
 return s
}
function restore(s){
 const data=read()
 data.slots[0]=s
 const copy=decode(encode(data)).slots[0]
 assert.deepEqual(copy.week,s.week)
 assert.deepEqual(dialogueView(copy),dialogueView(s))
 return copy
}
function night(s){
 sleep(s)
 while(s.event)resolve(s,0)
}
function arrive(s,key,area){
 const [lead]=weekLeads(s)
 assert.equal(lead.id,key)
 assert.ok(lead.desc&&lead.label&&lead.why)
 assert.equal(lead.area,area)
 assert.equal(lead.room,'')
 const [marker]=weekMarkers(s,area)
 assert.equal(marker.id,key)
 assert.deepEqual(weekMarkers(s,area,'home'),[])
 const {x,y}=marker
 s.place=nearSite(area)
 s.walk={area,room:'',x:x+100,y,dir:'up',ride:false}
 assert.equal(startDialogue(s,key),false)
 s.walk.x=x;s.walk.y=y+10
 assert.equal(startDialogue(s,key),true)
}
const cases={
 food:['周砚','street','饭团','汤'],
 garden:['宋守田','farm','水沟','名牌'],
 inn:['陶春兰','tea','窗','门牌'],
 craft:['许知书','street','翅膀','纸鸟'],
 flower:['林小桥','market','胸花','手环']
}
test('五处会面和家门口的信，从各入口可达，不压住工位、首单物件、采集物和街坊',()=>{
 for(const id of [...Object.keys(cases),'reply']){
  const s=fresh()
  shopOrder(s,id==='reply'?'food':id).finish()
  if(id==='reply'){
   Object.assign(s.week,{choice:0,helpDay:0})
   s.days=2
  }
  const [{area}]=weekLeads(s),lane=lanes[area]
  const [marker]=weekMarkers(s,area)
  if(id!=='reply')assert.equal(marker.tile,{food:0,garden:2,inn:3,craft:4,flower:5}[id])
  const {x,y}=marker
  assert.ok(directions(s,'home',area).length)
  assert.ok(lane.pass(x,y,12))
  for(const p of lane.objects)assert.ok(Math.hypot(x-p.x,y-p.y)>90)
  for(const [place,u,v] of Object.values(stops))if(place===area)assert.ok(Math.hypot(x-u,y-v)>90)
  for(const [u,v] of Object.values(lane.doors)){
   const end=routeTo({x:u,y:v},marker,lane)?.at(-1)
   assert.ok(end&&Math.hypot(x-end.x,y-end.y)<70,area+' '+u+','+v)
  }
  Object.assign(s.walk,{area,x,y,room:''})
  for(;s.days<12;s.days++)for(const minute of [420,700,990,1220]){
   s.minute=minute
   const people=crowd(s).filter(o=>o.place===area&&!o.room)
   for(const o of [...spots(s),...people])assert.ok(Math.hypot(x-o.x,y-o.y)>=72,id+' '+o.label)
  }
 }
})
for(const [trade,[name,area,...branches]] of Object.entries(cases)){
 test(name+'的两种帮法，现场选定、隔两晚送信、收信前后可存读',()=>{
  const replies=[],letters=[]
  for(const choice of [0,1]){
   let s=fresh()
   night(s)
   const before=structuredClone(s)
   const order=shopOrder(s,trade)
   assert.equal(order.trial,true)
   assert.equal(weekInfo(s),null)
   assert.ok(order.finish().line.includes(name))
   assert.ok(order.finish().error)
   assert.deepEqual(s.week,{trade,helpDay:-1,choice:-1,read:false})
   assert.equal(weekInfo(s).action,'')
   arrive(s,'week:help',area)
   advanceDialogue(s,'leave')
   assert.equal(s.week.helpDay,-1)
   assert.ok(startDialogue(s,'week:help'))
   const answers=advanceDialogue(s,'fast').options
   assert.equal(answers.length,2)
   assert.notEqual(answers[0],answers[1])
   advanceDialogue(s,choice)
   s=restore(s)
   assert.ok(advanceDialogue(s,'fast').done)
   assert.deepEqual(s.week,{trade,choice,helpDay:1,read:false})
   assert.ok(s.journal[0].includes(name)&&weekInfo(s).action.includes(branches[choice]))
   for(const k of ['money','bag','minute','energy','mood','arcs','social'])assert.deepEqual(s[k],before[k])
   assert.deepEqual(s.business,{...before.business,trials:{[trade]:true}})
   assert.equal(startDialogue(s,'week:help'),false)
   assert.deepEqual(weekLeads(s),[])
   assert.equal(weekInfo(s).left,2)
   night(s)
   assert.equal(weekInfo(s).left,1)
   assert.deepEqual(weekMorning(s),[])
   assert.deepEqual(weekMarkers(s,'home'),[])
   night(s)
   assert.ok(weekMorning(s).some(line=>line.includes(name)))
   assert.ok(s.news.some(line=>line.includes(name)&&line.includes('回信')))
   assert.equal(weekInfo(s).left,0)
   assert.equal(weekInfo(s).reply,'')
   arrive(s,'week:reply','home')
   advanceDialogue(s,'leave')
   assert.equal(s.week.read,false)
   night(s)
   assert.deepEqual(weekMorning(s),[])
   arrive(s,'week:reply','home')
   s=restore(s)
   assert.ok(dialogueView(s).text)
   const letter=advanceDialogue(s)
   letters.push(letter.text)
   assert.equal(advanceDialogue(s).speaker,'@')
   assert.equal(s.week.read,false)
   assert.ok(advanceDialogue(s).done)
   assert.equal(s.week.read,true)
   const {reply}=weekInfo(restore(s))
   assert.ok(reply&&s.journal[0].includes(reply))
   replies.push(reply)
   assert.deepEqual(weekLeads(s),[])
   assert.equal(startDialogue(s,'week:reply'),false)
  }
  assert.notEqual(...replies)
  assert.notEqual(...letters)
 })
}

test('真实首试决定相遇。撤回、开张和换工位不冒领，最后一天接到也能跨周帮忙',()=>{
 const s=fresh()
 s.days=6
 const stale=shopOrder(s,'garden')
 s.minute++
 assert.ok(stale.finish().error)
 assert.ok(shopManagement(s,'food')[0].finish().line)
 assert.equal(s.week,undefined)
 assert.ok(shopOrder(s,'craft').finish().line)
 assert.ok(shopOrder(s,'inn').finish().line)
 assert.equal(s.week.trade,'craft')
 night(s)
 arrive(s,'week:help','street')
 advanceDialogue(s,'fast');advanceDialogue(s,1);advanceDialogue(s,'leave')
 assert.equal(s.week.helpDay,7)
 night(s);night(s)
 arrive(s,'week:reply','home')
 assert.ok(advanceDialogue(s,'fast').done)
 assert.ok(weekInfo(s).reply)
})
test('第七天约好试工，归乡篇里晚去或换店，仍以第一次真的做出样品为准',()=>{
 const s=fresh()
 s.days=6
 assert.equal(pickTicket(s,'garden'),true)
 night(s)
 assert.equal(s.week,undefined)
 assert.ok(shopOrder(s,'flower').finish().line)
 assert.equal(restore(s).week.trade,'flower')
 for(const state of [{mode:'free'},{generation:2}]){
  assert.deepEqual(weekLeads({...s,...state}),[])
  assert.deepEqual(weekMarkers({...s,...state},'market'),[])
 }
})
test('已试工旧档、未接票的首周外、自由、后代和安顿前不补造，损坏的相遇进度无效',()=>{
 for(const change of [
  s=>{s.business.trials={inn:true}},s=>{delete s.supper},s=>{s.days=7},
  s=>{s.mode='free'},s=>{s.generation=2},s=>{s.stageIndex=1},s=>{s.dialogue.photo=''}
 ]){
  const s=fresh()
  change(s)
  assert.ok(shopOrder(s,'food').finish().line)
  assert.equal(s.week,undefined)
  assert.ok(validWeek(s))
  assert.deepEqual(weekLeads(s),[])
  assert.equal(weekInfo(s),null)
 }
 const s=fresh()
 shopOrder(s,'food').finish()
 for(const patch of [{trade:'inn'},{trade:'toString'},{helpDay:0},{choice:0},{read:true},
  {read:1},{helpDay:0,choice:2},{helpDay:1,choice:0},{helpDay:0,choice:1,read:true}]){
  const invalid={...s,week:{...s.week,...patch}}
  assert.equal(validWeek(invalid),false)
  const save=read();save.slots[0]=invalid
  assert.throws(()=>encode(save))
 }
})
