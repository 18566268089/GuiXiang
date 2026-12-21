import test from 'node:test'
import assert from 'node:assert/strict'
import {newGame,advance,act,doWork,restore,tick} from '../src/core/state.mjs'
import {dateOf,rememberPhoto} from '../src/systems/life/life.mjs'
import {materials} from '../src/data/data.mjs'
import {world,seasons} from '../src/data/world-data.mjs'

function finish(s){while(s.talk)advance(s,0)}
test('回村篇首包存档补齐栏位，损坏状态不会覆盖正常进度',()=>{
 const s=newGame()
 finish(s)
 act(s,'go-home')
 const old=structuredClone(s)
 for(const k of ['energy','mood','readDay','entries','photos'])delete old[k]
 const resumed=restore(JSON.stringify(old))
 assert.equal(resumed.zone,s.zone)
 assert.equal(resumed.phase,s.phase)
 assert.equal(resumed.energy,world.opening.energy)
 assert.deepEqual(resumed.entries,[])
 for(const bad of [{mood:-2},{energy:256},{readDay:99},{entries:[{day:3,text:'明天'}]},{photos:'3'}]){
   assert.equal(restore(JSON.stringify({...old,...bad})),undefined)
 }
})
test('精力心情和日记随实际行动更新，取消和重复拾取无变化',()=>{
 const s=newGame()
 finish(s)
 act(s,'go-home');act(s,'chief');finish(s)
 act(s,'go-hill')
 const now=s.minute
 for(const m of materials)act(s,m)
 assert.ok(s.energy<world.opening.energy)
 const snapshot=structuredClone(s)
 act(s,materials[0]);tick(s,600)
 assert.equal(s.minute,now)
 assert.deepEqual(s,snapshot)
 act(s,'go-home')
 const atDoor=structuredClone(s)
 assert.equal(act(s,'go-room').open,'repair')
 assert.deepEqual(atDoor,s)
 doWork(s,'repair');finish(s)
 assert.ok(s.energy<atDoor.energy)
 const hungry=structuredClone(s)
 doWork(s,'cook');finish(s)
 assert.ok(s.energy>hungry.energy)
 assert.ok(s.mood>hungry.mood)
 assert.match(s.entries.at(-1).text,/蛋炒饭/)
 s.readDay=s.day
 act(s,'bed');finish(s)
 assert.equal(s.energy,world.opening.energy)
 assert.notEqual(s.readDay,s.day)
 rememberPhoto(s)
 assert.equal(s.photos,1)
 assert.equal(s.entries.at(-1).day,2)
 assert.deepEqual(restore(JSON.stringify(s)),s)
})
test('岁时遵循旧版三天一季，节气不改变村庄通行',()=>{
 const s=newGame()
 finish(s)
 const {seasonDays,fairDay}=world
 for(const [i,k] of world.seasons.entries()){
   s.day=i*seasonDays+fairDay
   const date=dateOf(s)
   assert.equal(date.fair,seasons[k].fair.title)
   assert.equal(date.season,k)
   assert.deepEqual(dateOf(s),date)
   assert.ok(seasons[k].weather.includes(date.weather))
   assert.ok(act(s,'go-town').message)
 }
 s.day=1+seasonDays*world.seasons.length
 assert.equal(dateOf(s).year,2)
 assert.equal(dateOf(s).fair,'')
})
