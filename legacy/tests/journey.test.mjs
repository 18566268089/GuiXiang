import test from 'node:test'
import assert from 'node:assert/strict'
import {create,resolve,sleep} from '../engine.mjs'
import {initJourney,validJourney,lanes,directions,openRoad,adjacent,routeTo,roomDistrict} from '../lanes.mjs'
import {gates,landing,waypoint,mark,trades,chooseGoal,clue} from '../wayfinder.mjs'
import {districts} from '../districts.mjs'
import {sites,seats,plot,start,pass} from '../terrain.mjs'
import {crowd} from '../walk.mjs'
import {dialogueState} from '../dialogue.mjs'
import {read,encode,decode} from '../storage.mjs'
const maps={...lanes,...districts}
function life(mode='life'){
 const s=create('微雨',mode)
 dialogueState(s,true)
 initJourney(s,false,districts.station)
 s.journey.paused=false
 return s
}
test('23 处独立地图，首章两路可选，首通各章按实际时间开放，转自由和新周目分开',()=>{
 const s=life()
 assert.equal(Object.keys(maps).length,23)
 for(let step=0;step<5;step++){
  const open=Object.keys(maps).filter(id=>openRoad(s,id))
  assert.equal(open.length,[12,16,19,22,23][step])
  for(const id of Object.keys(maps)){
   const road=directions(s,'home',id)
   if(openRoad(s,id)){
    assert.equal(road.at(-1),id)
    assert.ok(road.every(k=>open.includes(k)))
   }else assert.deepEqual(road,[])
  }
  if(step<4){
   for(let n=0;n<12;n++){sleep(s);while(s.event)resolve(s,0)}
   assert.equal(s.stageIndex,step+1)
  }
 }
 assert.equal(Object.keys(maps).filter(id=>openRoad(life('free'),id)).length,23)
 assert.equal(openRoad(life(),'dye'),false)
})
test('每道门两端都有合法落脚点，每个邻接区域允许原路折返，无法靠骑车越过河道',()=>{
 const s=life('free')
 for(const [name,area] of Object.entries(maps)){
  for(const next of adjacent(name)){
   assert.ok(adjacent(next).includes(name))
   const to=maps[next],spawn=landing(s,to,name)
   assert.ok(to.pass(spawn.x,spawn.y),name+'→'+next)
   s.walk={...start(),...spawn,area:next}
   const exit=gates(s,to).find(o=>o.id===name)
   const last=routeTo(s.walk,exit,to).at(-1)
   assert.ok(Math.hypot(last.x-exit.x,last.y-exit.y)<71,next+'→'+name)
  }
 }
 for(const a of [lanes.river,lanes.market]){
  assert.equal(a.pass(1015,a.bridge-89),false)
  assert.equal(a.pass(1015,a.bridge),true)
 }
})
test('全镇所有工位、菜地与路牌可达，含切换定位与存档恢复',()=>{
 const s=life(),data=read()
 for(const [id,area] of Object.entries(lanes)){
  const [x,y]=area.hub
  s.walk={...start(),x,y,area:id}
  const objs=[...area.objects,...gates(s,area)]
  if(id==='home')for(let i=0;i<12;i++){const [x,y]=plot(i);objs.push({x,y,type:'plot'})}
  for(const o of objs){
   const last=routeTo(s.walk,o,area).at(-1)
   assert.ok(last&&Math.hypot(last.x-o.x,last.y-o.y)<(o.type==='plot'?43:69),id+'/'+o.label)
  }
 }
 for(const [id,[target,room,station]] of Object.entries(trades)){
  s.journey.goal=mark(target,id,'',id)
  s.walk={...start(),area:'home'}
  data.slots[0]=s
  const slot=decode(encode(data)).slots[0]
  assert.deepEqual(slot.journey,s.journey)
  for(const next of directions(s,'home',target).slice(1)){
   const o=waypoint(s,[],gates(s,maps[s.walk.area]))
   assert.equal(o.object.id,next)
   s.walk.area=next
  }
  if(room)assert.equal(waypoint(s,[],lanes[target].objects).object.id,room)
  s.walk.room=room
  const points=room?seats[room].map(([x,y,,type])=>({x,y,type})):lanes[target].objects
  assert.equal(waypoint(s,[],points).object.type,station)
  s.journey.paused=true
  assert.equal(waypoint(s,[],points),null)
  s.journey.paused=false
 }
})
test('相邻地区居民不会重复，八人节庆能走近，订单中的周砚只在屋里',()=>{
 const s=life()
 for(const day of [0,1,2,4,8,10]){
  for(const minute of [420,740,1020,1260]){
   Object.assign(s,{days:day,minute})
   const all=crowd(s)
   assert.equal(new Set(all.map(o=>o.id)).size,32)
   for(const o of all){
    const a=lanes[o.place]
    assert.ok(o.room?pass(o.x,o.y,o.room):maps[o.place].pass(o.x,o.y),o.id)
    if(day===1&&minute===1020&&o.index>=8&&o.index<16)assert.equal(o.place,'square')
   }
  }
 }
 s.home.service={person:'yan'}
 assert.ok(!crowd(s).some(o=>o.id==='yan'))
})
test('旧档按旧门迁入，区域字段和目标不能越章，室内不能错接到别的出口',()=>{
 for(const [place,[x,y]] of Object.entries(sites)){
  const s=create('春分')
  s.place=place;s.walk={...start(),x,y:y+42}
  initJourney(s,false,districts.station)
  assert.equal(s.walk.area,place)
  assert.ok(lanes[place].pass(s.walk.x,s.walk.y))
  assert.ok(validJourney(s))
  s.journey.goal=mark('post')
  assert.equal(validJourney(s),false)
 }
 for(const [room,area] of Object.entries(roomDistrict)){
  const s=create('夏至','free')
  s.walk={...start(),room,x:400,y:423}
  initJourney(s,false,districts.station)
  assert.equal(s.walk.area,area)
  assert.ok(validJourney(s))
  s.walk.area=area==='woods'?'home':'woods'
  assert.equal(validJourney(s),false)
 }
})
test('改在门槛拍照、跨章或在别处收片后，旧目标不再挡住新引导',()=>{
 const s=life()
 Object.assign(s.dialogue,{legacy:false,photo:'',gate:true})
 s.journey.harvested=false
 s.journey.goal=clue('home','tree','树下')
 assert.equal(chooseGoal(s,[]).id,'tree')
 s.dialogue.photo='shoes'
 assert.equal(chooseGoal(s,[]).kind,'crop')
 assert.equal(s.journey.goal,null)
 s.journey.goal=clue('river','dry','相纸')
 s.dialogue.seen.dry=true
 assert.equal(chooseGoal(s,[]).kind,'crop')
 s.journey.goal=clue('square','paper','练习纸')
 s.stageIndex=1
 assert.equal(chooseGoal(s,[]).id,'seam')
 assert.equal(s.journey.goal,null)
})
