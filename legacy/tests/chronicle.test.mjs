import {suppliers,supplierPage,supplyMorning} from '../suppliers.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {create,date,sleep,resolve,spend,toFree} from '../engine.mjs'
import {dialogueState,startDialogue,advanceDialogue,dialogueView} from '../dialogue.mjs'
import {nextPage,lifeMarkers} from '../chronicle.mjs'
import {longStory} from '../long-story.mjs'
import {flecks,localFleck} from '../flecks.mjs'
import {read,encode,decode} from '../storage.mjs'
import {lanes,nearSite,routeTo,directions,initJourney} from '../lanes.mjs'
import {districts} from '../districts.mjs'
import {entries,recordFind,recordFish,runLength,replyMove,walkPet} from '../fieldbook.mjs'
import {spots} from '../walk.mjs'
import {gates} from '../wayfinder.mjs'
import {townDay,projectAction,renovation,legacy} from '../town.mjs'
const areas={...lanes,...districts}
function state(){
 const s=create('照晚')
 dialogueState(s,true);initJourney(s,false,districts.station)
 return s
}
function go(s,id){
 const a=areas[id]
 s.walk.area=id;s.place=nearSite(id);s.walk.x=a.hub[0];s.walk.y=a.hub[1]
 const blocked=[...gates(s,a),...spots(s),...(a.ground?a.objects(s):a.objects)]
 return lifeMarkers(s,a,blocked)
}
function reach(s,goal){
 const a=areas[s.walk.area],dest=routeTo(s.walk,goal,a).at(-1)
 assert.ok(dest&&Math.hypot(goal.x-dest.x,goal.y-dest.y)<60,s.walk.area+'/'+goal.id)
}
function restore(s){
 const d=read();d.slots[0]=s
 return decode(encode(d)).slots[0]
}
function day(s){
 sleep(s);while(s.event)resolve(s,0)
}
test('五章 50 幕的两个结局各走一遍，100 处选择前后可重读，次日记得昨日的决定',()=>{
 assert.equal(longStory.length,50)
 for(const c of [0,1]){
  let s=state()
  for(let i=0;i<50;i++){
   const f=longStory[i],id='chron:'+i
   assert.equal(nextPage(s)?.id,id)
   const mark=go(s,f.area).find(o=>o.id===id)
   assert.ok(mark,id);reach(s,mark)
   assert.ok(startDialogue(s,id))
   if(i)assert.ok(dialogueView(s).text.includes(longStory[i-1].choices[c][3]))
   advanceDialogue(s,'fast')
   assert.equal(dialogueView(s).options.length,2)
   s=restore(s)
   advanceDialogue(s,c)
   s=restore(s)
   assert.equal(dialogueView(s).text,f.choices[c][0])
   advanceDialogue(s,'next')
   assert.equal(dialogueView(s).text,f.choices[c][2])
   advanceDialogue(s,'fast')
   assert.equal(s.town.chapters[i],c)
   assert.ok(!startDialogue(s,id))
   assert.equal(nextPage(s),undefined)
   day(s)
   if(i%10===9){day(s);day(s)}
  }
  assert.equal(s.ended,true)
  assert.match(legacy(s),c?/留给明天的空页/:/开往柳溪的末班车/)
  toFree(s)
  assert.equal(Object.keys(restore(s).town.chapters).length,50)
 }
})
test('当年不强制剧情，跨章可在原地补看，离开前不结算',()=>{
 const s=state()
 for(let i=0;i<24;i++)day(s)
 assert.equal(nextPage(s,0).id,'chron:0')
 go(s,'home');assert.ok(startDialogue(s,'chron:0'))
 advanceDialogue(s,'leave');assert.equal(s.town.chapters[0],undefined)
 assert.equal(nextPage(s,1).id,'chron:10')
 assert.equal(nextPage(s,3),undefined)
})
test('300 件小事按季节、傍晚在真实地图可找到可抵达，收录不重复，拒绝越界档',()=>{
 const s=state()
 s.mode='free'
 assert.equal(new Set(flecks.map(f=>f.outcome)).size,300)
 const done=[]
 for(const [i,f] of flecks.entries()){
  s.days=f.night?12:i%12;s.minute=f.night?1150:650
  assert.equal(localFleck(s,f.area),i)
  const key='fleck:'+i
  const marker=go(s,f.area).find(o=>o.id===key)
  assert.ok(marker,f.area+'/'+key)
  reach(s,marker)
  assert.ok(startDialogue(s,key))
  advanceDialogue(s,0);advanceDialogue(s,'fast')
  assert.ok(!startDialogue(s,key));done.push(i)
 }
 assert.deepEqual(restore(s).town.flecks,done)
 s.town.flecks.push(300);assert.throws(()=>restore(s))
})
test('涨水时有绕路，协作加固即通行，旱涝和出货改变次日价格，不能重复出工',()=>{
 const s=state(),t=s.town
 const road=()=>directions(s,'river','street')
 for(let i=0;i<2;i++){s.days++;townDay(s,{...date(s),weather:'雨'})}
 assert.ok(t.prices.鲜鱼>110)
 assert.equal(t.river,3);assert.ok(road().includes('market'))
 const work=projectAction(s,'levee')
 assert.equal(spend(s,work),'');work.run();assert.ok(work.disabled)
 for(let i=0;i<4&&!t.works.levee;i++){
  s.days++;townDay(s,{...date(s),weather:'雨'})
  if(!work.disabled){assert.equal(spend(s,work),'');work.run()}
 }
 assert.deepEqual(road(),['river','street'])
 for(let i=0;i<4;i++){s.days++;townDay(s,{...date(s),weather:'晴'})}
 assert.ok(t.prices.时蔬>120)
 const copy=structuredClone(s)
 s.business.shops.food={count:3}
 for(const v of [s,copy]){v.days++;townDay(v,date(v))}
 assert.equal(t.prices.鲜鱼-copy.town.prices.鲜鱼,9)
 const same=structuredClone(t);townDay(s,date(s));assert.deepEqual(t,same)
})
test('房间、养宠、钓鱼和图鉴可读回，异常照片或越界状态拒收，棋盘不能跨行连珠',()=>{
 const s=state(),t=s.town
 s.bag.竹材=5;const action=renovation(s,'studio')
 assert.equal(spend(s,action),'');action.run();assert.ok(action.disabled)
 t.pets={type:'dog',name:'黄豆',bond:12,fed:-1,follow:true,visited:[]}
 for(const id of ['market','market','square','street'])walkPet(s,id)
 assert.equal(s.bag.竹材,3);assert.equal(t.walks,3)
 assert.ok(recordFind(s,'白鹭'));assert.equal(recordFind(s,'白鹭'),'')
 assert.ok(recordFish(s));assert.equal(entries.length,54)
 assert.deepEqual(restore(s).town,t)
 t.album=[{area:'home',day:0,image:'unsafe',sketch:false}];assert.throws(()=>restore(s))
 t.album=[];t.prices.时蔬=-1;assert.throws(()=>restore(s))
 const b=Array(81).fill(0)
 for(const i of [7,8,9,10])b[i]=1
 assert.equal(runLength(b,11,1),3)
 for(const i of [37,38,39,40])b[i]=1
 assert.ok([36,41].includes(replyMove(b)))
})
test('五户供货要先相识，锁定三批的价格；洪水延期，约满不重复给货',()=>{
 const s=state()
 for(const [id,[item]] of Object.entries(suppliers)){
  s.money=800
  assert.ok(supplierPage(s,id).items[0].disabled)
  s.social.byId[id].bond=36
  const q=supplierPage(s,id).items[0]
  assert.equal(spend(s,q),'')
  q.run()
  assert.equal(s.money,800-q.cost)
  assert.equal(supplierPage(s,id).items.length,0)
  assert.equal(restore(s).town.supply[id].left,3)
  const n=s.bag[item]||0
  if(id==='he'){
   s.town.river=3
   assert.match(supplyMorning(s)[0],/顺延/)
   assert.equal(s.town.supply.he.left,3)
   s.town.river=0
  }
  for(let i=0;i<3;i++)supplyMorning(s)
  assert.equal(s.bag[item],n+9)
  assert.equal(s.social.byId[id].bond,38)
  assert.equal(supplyMorning(s).length,0)
 }
 s.town.supply.he={left:20,qty:3}
 assert.throws(()=>restore(s))
})
