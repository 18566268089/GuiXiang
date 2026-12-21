import test from 'node:test'
import assert from 'node:assert/strict'
import {create,sleep,resolve,summary,toFree} from '../engine.mjs'
import {dialogueState,startDialogue,advanceDialogue,dialogueView,validDialogue} from '../dialogue.mjs'
import {nextPage,fieldGuide} from '../chronicle.mjs'
import {residents,socialPage} from '../social.mjs'
import {initJourney,lanes,nearSite,routeTo} from '../lanes.mjs'
import {districts} from '../districts.mjs'
import {read,encode,decode} from '../storage.mjs'
import {validThread,threadMorning,threadLeads,threadObjects,threadMarkers,threadPlace,threadScene,threadView,finishThread,firstLine,mementos,activeOrder} from '../thread.mjs'
import {longStory} from '../long-story.mjs'
import {reunionTitles} from '../world-data.mjs'

function fresh(){
 const s=create('小满')
 dialogueState(s);initJourney(s,true,districts.station)
 run(s,'opening');run(s,'gate');run(s,'skip')
 return s
}
function save(s){
 assert.ok(validThread(s));assert.ok(validDialogue(s))
 const data=read();data.slots[0]=s
 const copy=decode(encode(data)).slots[0]
 assert.deepEqual(dialogueView(copy),dialogueView(s))
 Object.assign(s,copy)
}
function go(s,area,room=''){
 const a=lanes[area]||districts[area]
 s.place=nearSite(area)
 Object.assign(s.walk,{area,room,x:room?310:a.hub[0],y:room?300:a.hub[1]})
}
function run(s,id,answer=0,saveMid=false){
 assert.ok(startDialogue(s,id),id+' day '+s.days)
 const lines=[]
 let v=dialogueView(s)
 for(let steps=0;steps<30&&!v.done;steps++){
  assert.ok(v.text&&!/undefined|NaN/.test(v.text),id+'/'+v.text)
  lines.push(v.text)
  if(v.options.length){
   if(/^(event|chron:)/.test(id))assert.equal(v.options.length,2)
   if(saveMid)save(s)
   v=advanceDialogue(s,answer)
   if(saveMid)save(s)
  }else v=advanceDialogue(s,'next')
 }
 assert.ok(v.done,id)
 return lines.join(' ')
}
function advance(s,days,choose=0,saveMid=false){
 while(s.days<days){
  go(s,'home')
  sleep(s)
  while(s.event){
   if(s.event.kind==='story'){
    const n=s.stageIndex*3+s.event.part
    run(s,'event',choose,saveMid)
    assert.equal(s.thread.calendar[n],choose)
    assert.match(s.journal[0],new RegExp(reunionTitles[n]))
   }else resolve(s,0)
  }
  assert.ok(validThread(s))
  assert.deepEqual(threadMorning(s),[])
 }
}
function marker(s,key,answer=0,saveMid=true){
 const id='thread:'+key,lead=threadLeads(s).find(m=>m.id===id)
 assert.ok(lead,id+' day '+s.days)
 go(s,lead.area)
 const a=lanes[lead.area]||districts[lead.area]
 const dest=threadMarkers(s,a).find(m=>m.id===id)
 assert.ok(dest)
 const end=routeTo(s.walk,dest,a).at(-1)
 assert.ok(end&&Math.hypot(end.x-dest.x,end.y-dest.y)<50)
 assert.equal(threadMarkers(s,a,'home').length,0)
 const transcript=run(s,id,answer,saveMid)
 assert.equal(startDialogue(s,id),false)
 assert.equal(finishThread(s,key,answer),'')
 return transcript
}

test('新档 15 幕日历和 50 幕往事均走两个答案。读到选项前后存读，地点能迟到，没读的事不自动补记',()=>{
 for(const i of [0,1]){
  const s=fresh()
  assert.equal(nextPage(s).room,'home')
  go(s,'home')
  assert.equal(startDialogue(s,'chron:0'),false)
  for(let page=0;page<50;page++){
   advance(s,Math.floor(page/10)*12+page%10,i,true)
   const lead=nextPage(s)
   assert.equal(lead.id,'chron:'+page)
   go(s,lead.area,lead.room)
   const text=run(s,lead.id,i,true)
   assert.match(text,new RegExp(longStory[page].choices[i][0]))
   assert.equal(s.town.chapters[page],i)
   assert.ok(Object.keys(s.thread.pending).length)
   assert.equal(startDialogue(s,lead.id),false)
  }
  advance(s,60,i,true)
  assert.equal(s.ended,true);assert.equal(s.town.choices.length,15)
  assert.equal(Object.keys(s.thread.calendar).length,15)
  assert.ok(summary(s).includes('明天还在这里吗'))
  assert.equal(fieldGuide(s).split('\n\n').length,50)
  toFree(s)
  assert.deepEqual(threadLeads(s),[])
  save(s)
 }
})
test('白梨在屋里等、扣碗后离开。八秒语音只能在亲耳听过后回响，独处不会补上一顿同桌饭',()=>{
 const s=fresh()
 for(const meal of ['waiting','carry','wash']){
  s.supper.meal=meal
  assert.ok(residents(s,'room:home').includes('li'))
 }
 s.supper.meal='returned'
 assert.ok(!residents(s,'room:home').includes('li'))
 advance(s,3)
 assert.equal(nextPage(s).room,undefined)
 assert.doesNotMatch(s.thread.pending.li,/热一遍|八秒/)
 for(let i=0;i<3;i++){
  go(s,longStory[i].area)
  run(s,'chron:'+i)
 }
 go(s,'river')
 assert.ok(startDialogue(s,'chron:3'))
 advanceDialogue(s,'fast');advanceDialogue(s,'leave')
 assert.equal(s.town.chapters[3],undefined)
 const heard=run(s,'chron:3',1,true)
 assert.match(heard,/是白梨的声音/);assert.doesNotMatch(heard,/回家吃饭那天/)
 assert.match(run(s,'npc:li'),/再给你热一遍/)
 assert.equal(s.thread.pending.li,undefined)
})
test('白梨照常去试工。拒绝、忘记、代看和请叶姨看摊，分别有不同的回信与接站下文',()=>{
 const replies=new Set()
 for(const choice of ['decline','missed','ye','player']){
  const s=fresh()
  advance(s,7,choice==='decline'?1:0)
  assert.equal(threadView(s).liAway,true)
  assert.equal(threadPlace(s,'li'),'away')
  assert.equal(startDialogue(s,'npc:li'),false)
  assert.equal(startDialogue(s,'gift:li'),false)
  if(['ye','player'].includes(choice)){
   const at=s.minute
   marker(s,'watch',choice==='ye'?1:0)
   assert.equal(threadView(s).stall,choice)
   assert.equal(s.minute-at,choice==='ye'?10:60)
   if(choice==='ye')assert.ok(residents(s,'market').includes('ye'))
  }
  assert.ok(threadObjects(s,'market').length)
  advance(s,8)
  replies.add(s.thread.pending.li)
  assert.ok(residents(s,'station').includes('li'))
  marker(s,'meet',1)
  assert.equal(s.thread.met,'listen')
  advance(s,9)
  assert.equal(s.thread.ticket,'stay')
 }
 assert.equal(replies.size,4)
})
test('票根、拍照与经营彼此独立。只认本代周砚饭盒和实际做过的生意',()=>{
 const s=fresh();s.supper.seat='release';s.supper.walk='private';s.supper.walkDay=0
 advance(s,8)
 sleep(s)
 const story=run(s,'event',0,true)
 assert.match(story,/还买单程/);assert.match(story,/河埠照/)
 assert.ok(mementos(s).includes('河埠照'));assert.ok(!mementos(s).includes('门槛原片'))
 const lines=new Set()
 for(const id of ['food','garden','inn','craft','flower']){
  s.business.shops={[id]:{count:1}}
  lines.add(firstLine(s))
 }
 assert.equal(lines.size,5)
 s.business.shops.food={scene:{yanGeneration:1,yanVisits:1,box:true}}
 assert.match(firstLine(s),/留饭/)
 s.business.shops.food.scene.yanGeneration=2
 assert.doesNotMatch(firstLine(s),/留饭/)
})
test('七号的钥匙调度真实住户，下一天仍可开门，不重复发篮。碗与姓名留下真实位置',()=>{
 for(const i of [0,1]){
  const s=fresh()
  advance(s,18,i);s.minute=700
  const day=()=>i?['li','jia','shu'][s.days%3]:'li'
  assert.ok(residents(s,'dye').includes(day()))
  marker(s,'shop',0)
  assert.equal(s.bag.竹篮,1)
  advance(s,19,i);s.minute=700
  assert.ok(residents(s,'dye').includes(day()))
  go(s,'dye')
  run(s,'thread:shop',0,true)
  assert.equal(s.bag.竹篮,1);assert.equal(s.thread.shifts,2)
  advance(s,45,i);s.minute=1000
  assert.ok(residents(s,'school').includes(i?'tang':'shu'))
  assert.match(marker(s,'use',i),i?/托盘/:/名册/)
  assert.equal(s.thread.servings,1)
  advance(s,54,i)
  assert.equal(threadMarkers(s,'post').length,0)
  advance(s,57,i)
  assert.equal(!!s.thread.passed,!i)
  marker(s,'parcel',i)
  assert.equal(s.thread.parcel,i?'map':'seat')
 }
})
test('约饭可亲赴、委托、提前说、失约。临时帮手不吞订单，后来再约会进入街坊真实邀约',()=>{
 for(const route of ['kept','covered','warned','missed']){
  const s=fresh()
  advance(s,30)
  assert.equal(s.thread.dinner,'promise')
  const guest=s.thread.guest
  s.minute=1010
  assert.ok(residents(s,'tea').includes(guest))
  if(route==='covered'){
   const booking={day:s.days,index:0,guest:'试客',auto:false,custom:false}
   s.business.shops.craft={level:2,trade:{bookings:[booking]}}
   assert.ok(activeOrder(s).help)
   assert.match(marker(s,'reply',0,false),/试客/)
   assert.equal(s.business.shops.craft.trade.bookings[0],booking)
   delete s.business.shops.craft
  }else if(route==='kept')marker(s,'supper',0)
  else if(route==='warned')marker(s,'reply',1)
  advance(s,31)
  assert.equal(s.thread.dinner,route)
  assert.equal(s.thread.mealDay>=0,['kept','covered'].includes(route))
  advance(s,34)
  assert.equal(s.social.invite.id,guest)
  s.minute=1060
  const a=socialPage(s,guest).items.find(o=>o.label.includes('窗边那顿饭'))
  assert.ok(a&&!a.disabled);assert.match(a.run(),/各点一道菜/)
  save(s)
 }
})
test('拒绝篡改的约定与重复执行，不在旧档和自由开局增补故事',()=>{
 const s=fresh()
 advance(s,7)
 for(const bad of [{stall:'me'},{morning:999},{guest:'__proto__'},{calendar:{15:1}},{pending:{li:5}},{key:0}]){
  assert.equal(validThread({...s,thread:{...s.thread,...bad}}),false)
 }
 go(s,'market')
 assert.ok(threadScene(s,'watch'))
 s.minute=1379
 assert.equal(threadScene(s,'watch').choices.length,0)
 const legacy=create('旧档');dialogueState(legacy,true);initJourney(legacy,false)
 const free=create('自由','free');dialogueState(free);initJourney(free,true)
 for(const game of [legacy,free]){
  sleep(game);assert.equal(game.thread,undefined);assert.deepEqual(threadLeads(game),[])
 }
})
