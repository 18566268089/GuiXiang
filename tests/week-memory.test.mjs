import test from 'node:test'
import assert from 'node:assert/strict'
import {create,sleep,resolve} from '../engine.mjs'
import {advanceDialogue,dialogueState,dialogueView,greeting,startDialogue} from '../dialogue.mjs'
import {shopOrder,shopManagement} from '../shop-orders.mjs'
import {initJourney,nearSite} from '../lanes.mjs'
import {districts} from '../districts.mjs'
import {read,encode,decode} from '../storage.mjs'
import {weekTrades,weekMarkers} from '../week-state.mjs'
import {weekNight,weekStub,weekHint,ticketPage} from '../week-ui.mjs'
import {offerTicket,deferTicket,pickTicket} from '../week-ticket.mjs'
import {recollection} from '../week-memory.mjs'
import {nightNote} from '../daybook.mjs'
import {routes} from '../business-data.mjs'

function ready(){
 const s=create('小满')
 dialogueState(s)
 initJourney(s,true,districts.station)
 Object.assign(s.dialogue,{opening:true,gate:true,photo:'skip'})
 s.supper.meal='alone'
 sleep(s)
 s.supper.seat='later'
 assert.ok(offerTicket(s))
 return s
}
const page=s=>ticketPage(s,{esc:String,icon:()=>''}).body
function visit(s,area,pick){
 const [m]=weekMarkers(s,area)
 s.walk={area,room:'',x:m.x,y:m.y,dir:'up',ride:false}
 s.place=nearSite(area)
 assert.ok(startDialogue(s,m.id))
 if(pick!==undefined){
  assert.equal(advanceDialogue(s,'fast').options.length,2)
  advanceDialogue(s,pick)
 }
 assert.equal(advanceDialogue(s,'fast').done,true)
}
function overnight(s){
 sleep(s)
 while(s.event)resolve(s,0)
}
function resume(s){
 const data=read()
 data.slots[0]=s
 return decode(encode(data)).slots[0]
}
test('五业两次选择分别留信，第三天说起帮忙，第七天会跟白梨说起回音',()=>{
 for(const [id,t] of Object.entries(weekTrades))for(const choice of [0,1]){
  const s=ready(),branch=t.ways[choice]
  assert.ok(shopOrder(s,id).finish().line)
  visit(s,t.spot.area,choice)
  assert.doesNotMatch(page(s),/weekLetter/)
  sleep(s)
  assert.ok(startDialogue(s,'event'))
  const third=advanceDialogue(s,'fast')
  assert.ok(third.history.some(([,line])=>line===branch.action))
  advanceDialogue(s,0)
  advanceDialogue(s,'fast')
  overnight(s)
  assert.ok(!page(s).includes(branch.letter))
  visit(s,'home')
  const message=recollection(s)
  assert.ok(page(s).includes(branch.letter))
  assert.match(page(s),new RegExp(routes[id].rates[0]+' 元'))
  overnight(s);overnight(s);sleep(s)
  assert.ok(startDialogue(s,'event'))
  assert.ok(advanceDialogue(s,'fast').history.some(([,line])=>line===message.story))
  advanceDialogue(s,choice)
  advanceDialogue(s,'fast')
  assert.match(nightNote(s).join(''),choice?/歇业牌/:/顾摊/)
  overnight(s)
  assert.ok(page(s).includes(branch.letter))
  assert.match(weekStub(s,String),/存根/)
  assert.equal(weekStub(s,String,true),'')
 }
})
test('当面重逢会接上那次帮忙，读档可续聊，交谈完成后不重复',()=>{
 for(const [id,t] of Object.entries(weekTrades))for(const choice of [0,1]){
  let s=ready()
  shopOrder(s,id).finish()
  visit(s,t.spot.area,choice)
  overnight(s);overnight(s)
  visit(s,'home')
  s.dialogue.seen.dry=true
  const line=recollection(s)
  assert.equal(greeting(s,t.person),line.hello)
  assert.ok(startDialogue(s,'npc:'+t.person))
  assert.equal(dialogueView(s).text,line.say)
  assert.equal(advanceDialogue(s,'next').text,line.reply)
  s=resume(s)
  assert.equal(dialogueView(s).text,line.reply)
  assert.ok(advanceDialogue(s,'fast').options.length)
  advanceDialogue(s,0)
  assert.ok(advanceDialogue(s,'fast').done)
  assert.equal(resume(s).dialogue.seen.weekMet,true)
  overnight(s)
  assert.notEqual(greeting(s,t.person),line.hello)
 }
})
test('有实际店铺时，开张记实，引回现有工位。钱袋与精力按实际消费显示',()=>{
 const s=ready()
 assert.doesNotMatch(weekNight(s),/100 恢复到 100/)
 assert.ok(pickTicket(s,'flower'))
 const start=s.money
 assert.ok(shopManagement(s,'garden')[0].finish().line)
 assert.match(weekNight(s),new RegExp('少了 '+(start-s.money)+' 元'))
 assert.match(weekNight(s),new RegExp('精力从 '+s.energy+' 恢复到'))
 assert.match(page(s),/开张已完成/)
 assert.match(page(s),/接单未完成/)
 assert.match(page(s),/data-week-trade="garden"/)
 assert.ok(shopOrder(s,'craft').finish().line)
 visit(s,'street',0)
 overnight(s);overnight(s)
 visit(s,'home')
 assert.match(page(s),/许知书/)
 assert.match(weekHint(s),/溪畔农园/)
 assert.doesNotMatch(page(s),/data-week-trade="craft"/)
 assert.equal(weekNight(s).includes('没变'),true)
 delete s.dawnMoney
 assert.ok(weekNight(resume(s)).includes('带着'))
})
test('第七天暂缓仍能翻票背，不替旧档或自由模式造经历',()=>{
 const s=ready()
 while(s.days<6)overnight(s)
 assert.ok(deferTicket(s))
 overnight(s)
 assert.match(weekStub(s,String),/data-cmd="week"/)
 assert.equal(page(s).match(/data-week-trade=/g)?.length,5)
 s.mode='free'
 assert.equal(weekStub(s,String),'')
 const old=create('旧日')
 assert.equal(weekStub(old,String),'')
})
