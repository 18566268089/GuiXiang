import test from 'node:test'
import assert from 'node:assert/strict'
import {act,advance,sleep,restore,tick,block} from '../src/core/state.mjs'
import {chapter} from '../src/debug/gm-chapters.mjs'
import {gmAction} from '../src/debug/gm-actions.mjs'
import {bus} from '../src/data/travel.mjs'
import {opening,pace} from '../src/data/data.mjs'
import {choy} from '../src/data/catalog.mjs'
import {cookMeal} from '../src/systems/inventory/inventory.mjs'
import {available,cookTime,packLimit,practiced} from '../src/systems/cooking/recipes.mjs'
import {dietDefaults,band,enabled,foragePoint,fullness,eatCarried,rest,stateHint,
  dietRule,shareLunch,joinFair,foodInfo,workCost,canEat} from '../src/systems/life/diet.mjs'
import {dateOf} from '../src/systems/life/life.mjs'

function roundtrip(s){
  const loaded=restore(JSON.stringify(s))
  assert.deepEqual(loaded,s)
  return loaded
}
function room(){
  const s=chapter('free')
  act(s,'go-home');act(s,'go-room')
  return s
}
test('首日和种地教学不计饥饿，正常时钟按整分钟消耗，暂停及封顶不重复扣',()=>{
  for(const id of ['gather','cook','lesson']){
    const s=chapter(id)
    assert.equal(enabled(s),false)
    const start=s.satiety
    tick(s,86400)
    assert.equal(s.satiety,start)
    assert.equal(rest(s),undefined)
  }
  const a=chapter('free'),b=chapter('free')
  assert.ok(enabled(a))
  for(let i=0;i<120;i++)tick(a,1/pace.dayRate)
  tick(b,120/pace.dayRate)
  assert.equal(a.satiety,b.satiety)
  assert.equal(b.satiety,dietRule.start-2*dietRule.hourly)
  const paused=structuredClone(a)
  for(const stop of [{talk:'chat'},{trip:{pending:'phone'}}]){
    const p={...paused,...stop}
    tick(p,1000)
    assert.equal(p.satiety,paused.satiety)
  }
  tick(a,86400)
  const last=a.satiety
  tick(a,86400)
  assert.equal(a.satiety,last)
  roundtrip(a)
})
test('五档饱食调节劳动消耗，低精力加时，精力耗尽不动库存和地块',()=>{
  const s=chapter('free')
  for(const [v,key,cost] of [[0,'empty',42],[9,'empty',42],[10,'hungry',36],[29.99,'hungry',36],[30,'peckish',30],[50,'normal',30],[80,'full',27],[100,'full',27]]){
    s.satiety=v
    assert.equal(band(s).key,key)
    assert.equal(workCost(s,10).energy,cost)
  }
  s.energy=1;s.satiety=50
  const time=s.minute
  act(s,'plot1')
  assert.equal(s.plots[1].stage,'dug')
  assert.equal(s.energy,0)
  assert.equal(s.minute,time+dietRule.extraMinutes)
  const before=structuredClone(s)
  assert.match(act(s,'plot1').message,/歇/)
  assert.deepEqual(s,before)
  assert.equal(block(s,'home'),'')
  assert.ok(rest(s))
  assert.equal(s.energy,dietRule.restEnergy)
  assert.equal(s.minute,time+dietRule.extraMinutes+dietRule.restMinutes)
  act(s,'plot1')
  assert.equal(s.plots[1].stage,'growing')
  roundtrip(s)
})
test('没钱没精力也能去后山，每天采一次，山果可以带回家和当日再次进食',()=>{
  const s=chapter('free')
  s.cash=0;s.satiety=0;s.energy=0
  act(s,'go-home');act(s,'go-hill')
  assert.ok(stateHint(s))
  assert.equal(s.hungerHintDay,s.day)
  assert.match(act(s,foragePoint).message,/山果/)
  assert.deepEqual(act(s,foragePoint),{})
  assert.equal(s.food.berry,dietRule.berries)
  assert.ok(eatCarried(s,'berry'))
  assert.equal(fullness(s),foodInfo('berry').fullness)
  assert.ok(eatCarried(s,'berry'))
  assert.equal(s.food.berry,undefined)
  assert.equal(s.cash,0)
  assert.equal(s.lastMeal,1)
  roundtrip(s)
  act(s,'go-home');act(s,'go-room');sleep(s)
  act(s,'go-home');act(s,'go-hill')
  assert.ok(act(s,foragePoint).message)
  assert.equal(s.foragedDay,s.day)
})
test('下厨按份扣料，饱时可打包，满两锅后可快速装盒，饿了可再吃',()=>{
  const s=room()
  s.satiety=100;s.produce[choy]=4
  assert.match(available(s,choy),/吃饱/)
  assert.equal(available(s,choy,2),'')
  assert.equal(packLimit(s,choy),4)
  const before=structuredClone(s)
  for(const qty of [-1,5,0,0.5,NaN])assert.equal(cookMeal(s,choy,qty),undefined)
  assert.deepEqual(s,before)
  assert.ok(cookMeal(s,choy,2))
  assert.equal(s.minute,before.minute+cookTime(2))
  assert.equal(s.food[choy],2)
  assert.equal(practiced(s,choy),false)
  assert.equal(eatCarried(s,choy),undefined)
  assert.equal(s.food[choy],2)
  s.satiety=8
  assert.ok(cookMeal(s,choy))
  assert.equal(practiced(s,choy),true)
  assert.equal(s.produce[choy],1)
  assert.equal(s.lastMeal,s.day)
  assert.equal(canEat(s,choy),'')
  assert.ok(eatCarried(s,choy))
  assert.equal(s.food[choy],1)
  assert.ok(canEat(s,choy))
  roundtrip(s)
})
test('空腹过夜有恢复下限，饱食正常睡觉只扣一次，末班车前不能超时休息',()=>{
  for(const v of [0,65]){
    const s=room()
    s.energy=4;s.satiety=v
    const recovery=band(s).recovery,mood=s.mood
    sleep(s)
    assert.equal(s.energy,Math.round(opening.energy*recovery/100))
    assert.equal(s.mood,v?Math.min(opening.maxMood,mood+opening.recovery):mood-dietRule.hungryMood)
    assert.equal(s.satiety,Math.max(0,v-dietRule.night))
    roundtrip(s)
  }
  const t=chapter('town')
  t.minute=bus.lastBack-1;t.energy=0
  const before=structuredClone(t)
  assert.equal(rest(t),undefined)
  assert.deepEqual(t,before)
  act(t,'go-station')
  assert.equal(t.zone,'station')
})
test('许老师共餐消耗一份饭盒，节日村长请客，饱时可作陪，读档不能重领',()=>{
  const s=chapter('town')
  act(s,'go-station');act(s,'go-home');act(s,'go-center')
  s.food[choy]=2;s.satiety=95
  while(s.talk)advance(s,0)
  assert.equal(act(s,'teacher').open,'gift')
  const energy=s.energy
  assert.ok(shareLunch(s,choy))
  assert.equal(s.energy,energy)
  assert.equal(s.food[choy],1)
  assert.equal(shareLunch(roundtrip(s),choy),undefined)
  act(s,'go-home');act(s,'go-farm')
  assert.ok(dateOf(s).fair)
  assert.equal(act(s,'chief').open,'feast')
  assert.ok(joinFair(s))
  assert.equal(joinFair(roundtrip(s)),undefined)
  act(s,'chief')
  assert.equal(s.talk,'farmer')
})
test('旧档补齐饮食和卖菜收入，坏档拒绝，GM 调饱食不影响原档或钱包',()=>{
  const old=room()
  for(const k of Object.keys(dietDefaults()))delete old[k]
  delete old.dining
  old.cash+=14
  const s=restore(JSON.stringify(old))
  assert.equal(s.sales,14)
  assert.equal(s.spent,0)
  assert.equal(s.satiety,dietRule.start)
  assert.equal(gmAction(s,'appetite','empty').state.satiety,0)
  assert.equal(gmAction(s,'exhaust').state.energy,0)
  assert.equal(gmAction(s,'cash',0).state.sales,14)
  assert.equal(s.satiety,dietRule.start)
  for(const invalid of [{satiety:-1},{satiety:101},{food:{berry:-1}},{food:{noodles:1}},{food:{bad:0}},
    {spent:-1},{sales:0.5},{foragedDay:s.day+1},{cooked:{cake:1}},{workRemainder:10000}]){
    assert.equal(restore(JSON.stringify({...s,...invalid})),undefined)
  }
  roundtrip(s)
})
