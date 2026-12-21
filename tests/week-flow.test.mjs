import test from 'node:test'
import assert from 'node:assert/strict'
import {create,sleep,resolve} from '../engine.mjs'
import {initJourney,lanes,nearSite,routeTo} from '../lanes.mjs'
import {seats} from '../terrain.mjs'
import {districts} from '../districts.mjs'
import {crowd} from '../walk.mjs'
import {dialogueState,startDialogue,advanceDialogue} from '../dialogue.mjs'
import {read,encode,decode} from '../storage.mjs'
import {chooseGoal,personalLeads,pageLead,mark,trades,waypoint} from '../wayfinder.mjs'
import {byTheRiver,supperMarkers} from '../homecoming.mjs'
import {nextPage,lifeMarkers} from '../chronicle.mjs'
import {shopOrder,shopManagement,rememberPlan} from '../shop-orders.mjs'
import {quietLine,motive} from '../intention.mjs'
import {offerTicket,ticketReady,deferTicket,pickTicket,validTicket} from '../week-ticket.mjs'
import {weekMarkers} from '../week-state.mjs'

const goal=s=>chooseGoal(s,crowd(s))
function go(s,area='home',room=''){
 s.place=nearSite(area)
 s.walk={area,room,x:room?400:560,y:room?423:541,dir:'down',ride:false}
}
function talk(s,id,answer=0){
 assert.ok(startDialogue(s,id),id)
 let v=advanceDialogue(s,'fast')
 if(v.options){assert.ok(v.options[answer]);advanceDialogue(s,answer);v=advanceDialogue(s,'fast')}
 assert.equal(v.done,true,id)
}
function fresh(){
 const s=create('晚禾')
 dialogueState(s);initJourney(s,true,districts.station)
 talk(s,'opening');go(s);talk(s,'gate');talk(s,'skip');go(s,'home','home')
 return s
}
function night(s){
 sleep(s)
 if(s.event)resolve(s,0)
}
function reload(s){
 const data=read()
 data.slots[0]=s
 return decode(encode(data)).slots[0]
}
function ticket(){
 const s=fresh()
 night(s)
 assert.equal(goal(s).id,'supper:ticket')
 talk(s,'supper:ticket')
 assert.ok(offerTicket(s))
 return s
}

test('剩饭留着，回票后先选试工。五个地址均能改选、存档并指向实物',()=>{
 let s=ticket()
 assert.equal(s.supper.meal,'alone')
 assert.equal(goal(s),null)
 assert.match(quietLine(s).join(''),/试工/)
 for(const [id,[area,room,type]] of Object.entries(trades)){
  assert.ok(pickTicket(s,id))
  s.journey.goal=mark(area,'去试工','',id)
  s=reload(s)
  assert.equal(s.weekTicket.pick,id)
  assert.equal(ticketReady(s),false)
  assert.match(motive(goal(s)),/免费试工/)
  go(s,area,room)
  const objects=room?seats[room].map(([x,y,,type])=>({x,y,type})):lanes[area].objects
  assert.equal(waypoint(s,[],objects).object.type,type)
  s.journey.goal=null
  assert.equal(goal(s).id,'supper:bowl')
 }
 assert.equal(s.week,undefined)
 assert.equal(pickTicket(s,'other'),false)
})

test('暂缓只收起当天入口。漏领者第三天可试，首周后仅手动重接',()=>{
 const s=ticket()
 assert.ok(deferTicket(s))
 assert.equal(ticketReady(reload(s)),false)
 assert.equal(goal(s).id,'supper:bowl')
 const missed=fresh()
 night(missed)
 assert.equal(ticketReady(missed),false)
 for(const state of [s,missed]){
  for(let i=2;i<=6;i++){
   night(state)
   assert.equal(ticketReady(state),true)
   if(!state.social.invite)assert.equal(goal(state),null)
   assert.ok(deferTicket(state))
   assert.notEqual(goal(state)?.id,'supper:ticket')
  }
  night(state)
  assert.equal(ticketReady(state),false)
  assert.ok(pickTicket(state,'craft'))
 }
})

test('明确想歇歇后不再催收碗和拎包，现场和日记仍能当天找回',()=>{
 let s=fresh()
 talk(s,'supper:talk',1)
 assert.equal(goal(s).id,'supper:bowl')
 talk(s,'supper:bowl',1)
 s=reload(s)
 assert.equal(goal(s).id,'chron:0')
 s.journey.goal=personalLeads(s).find(g=>g.id==='supper:bowl')
 assert.equal(goal(s).id,'supper:bowl')
 talk(s,'supper:bowl',1)
 assert.equal(goal(s).id,'chron:0')
 night(s);talk(s,'supper:ticket')
 assert.equal(goal(s).id,'supper:bowl')
 talk(s,'supper:bowl',0)
 go(s,'river')
 assert.equal(goal(s).id,'supper:walk')
 talk(s,'supper:walk',1)
 s=reload(s)
 assert.notEqual(goal(s)?.id,'supper:walk')
 assert.equal(byTheRiver(s),'')
 s.journey.goal=personalLeads(s).find(g=>g.id==='supper:walk')
 assert.equal(byTheRiver(s),'bench')
 assert.equal(waypoint(s,[],supperMarkers(s,'river','')).object.id,'supper:walk')
 talk(s,'supper:walk')
 go(s)
 assert.equal(goal(s).id,'supper:bank')
})

test('漏读旧手机，过夜后书桌旧目标迁到院外，补读后能继续下一页',()=>{
 let s=fresh()
 s.journey.goal=pageLead(s,nextPage(s))
 assert.equal(s.journey.goal.room,'home')
 night(s)
 s=reload(s)
 assert.equal(goal(s).room,'')
 assert.doesNotMatch(goal(s).label,/书桌/)
 s.journey.goal=null
 talk(s,'supper:ticket')
 assert.ok(offerTicket(s))
 assert.ok(deferTicket(s))
 talk(s,'supper:bowl',2)
 go(s,'river');talk(s,'supper:walk',1)
 go(s)
 const objects=lifeMarkers(s,lanes.home,lanes.home.objects)
 assert.equal(waypoint(s,[],objects).object.id,'chron:0')
 talk(s,'chron:0')
 assert.equal(goal(s).id,'chron:1')
})

test('现场帮忙和回信优先于拍照，尊重手动指路、邀约和营业中的备料单',()=>{
 let s=ticket()
 assert.ok(pickTicket(s,'food'))
 go(s,'street','street')
 assert.ok(shopOrder(s,'food').finish().line)
 assert.equal(ticketReady(s),false)
 assert.equal(goal(s).id,'week:help')
 s.journey.goal=mark('river','去河边走走')
 assert.equal(goal(s).id,'river')
 s.journey.goal=null
 s.social.invite={id:'li',day:s.days,done:false}
 assert.equal(goal(s).id,'li')
 s.social.invite.done=true
 go(s,'street')
 s.journey.goal=personalLeads(s).find(g=>g.id==='week:help')
 s=reload(s)
 assert.equal(goal(s).id,'week:help')
 const here=waypoint(s,[],weekMarkers(s,'street'))
 assert.equal(here.object.id,'week:help')
 Object.assign(s.walk,routeTo(s.walk,here.object,lanes.street).at(-1))
 talk(s,'week:help')
 assert.notEqual(goal(s)?.id,'week:help')
 night(s)
 assert.notEqual(goal(s)?.id,'week:reply')
 night(s)
 assert.equal(goal(s).id,'week:reply')
 go(s,'street','street')
 s.money=5000
 shopManagement(s,'food')[0].finish()
 s.bag.时蔬=0
 assert.ok(rememberPlan(s,shopOrder(s,'food')))
 assert.equal(goal(s).kind,'supply')
})

test('旧档、开店和非首代不加试工引导，校验拦下损坏的票背和推迟日',()=>{
 const s=ticket()
 s.money=5000
 shopManagement(s,'food')[0].finish()
 assert.equal(ticketReady(s),false)
 assert.equal(pickTicket(s,'garden'),false)
 for(const changes of [{supper:undefined},{mode:'free'},{generation:2},{stageIndex:1}]){
  assert.equal(ticketReady({...ticket(),...changes}),false)
 }
 assert.equal(validTicket({}),true)
 for(const t of [null,[],{pick:42,deferDay:-1},{pick:'missing',deferDay:-1},{pick:'',deferDay:4},{pick:'food',deferDay:0}]){
  assert.equal(validTicket({...s,weekTicket:t}),false)
 }
 const damaged=ticket()
 damaged.supper.walkLaterDay=damaged.days+1
 assert.throws(()=>reload(damaged))
})
