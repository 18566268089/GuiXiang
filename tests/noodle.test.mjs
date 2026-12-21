import test from 'node:test'
import assert from 'node:assert/strict'
import {chapter} from '../src/debug/gm-chapters.mjs'
import {act,advance,restore,sleep} from '../src/core/state.mjs'
import {canDine,chatAtShop,diningDefaults,orderBowl,finishBowl} from '../src/systems/travel/noodle.mjs'
import {foodInfo,fullness,canEat} from '../src/systems/life/diet.mjs'

const resume=s=>restore(JSON.stringify(s))

test('取件当天保留原剧情，点灯后重游才可点面，仍能进后厨、叙旧',()=>{
  const first=chapter('chen')
  assert.equal(canDine(first),false)
  assert.equal(orderBowl(first,'noodles'),undefined)
  act(first,'noodles')
  assert.equal(first.talk,'request')

  const s=chapter('town')
  s.trip.visit=false
  assert.equal(act(s,'noodles').open,'noodle')
  assert.equal(chatAtShop(s),true)
  assert.equal(s.talk,'kitchenVisit')
  assert.equal(orderBowl(s,'noodles'),undefined)
  while(s.talk)advance(s)
  assert.equal(chatAtShop(s),true)
  assert.equal(s.talk,'chenChat')
  assert.deepEqual(resume(s),s)
})

test('选面不预扣。钱不够、换地点、篡改价格、重复提交都不扣款也不增加饱食',()=>{
  const s=chapter('town')
  const before=structuredClone(s),bill=orderBowl(s,'eggNoodles')
  assert.equal(bill.reason,'')
  assert.deepEqual(s,before)
  assert.equal(orderBowl(s,'berry'),undefined)
  assert.equal(finishBowl(s,{...bill,price:0}),false)
  s.cash=bill.price-1
  assert.ok(orderBowl(s,'eggNoodles').reason)
  assert.equal(finishBowl(s,bill),false)
  s.cash=before.cash
  s.zone='station'
  assert.equal(finishBowl(s,bill),false)
  s.zone='town'
  assert.deepEqual(s,before)
  assert.equal(finishBowl(s,bill),true)
  const dish=foodInfo('eggNoodles')
  assert.equal(s.cash,before.cash-dish.price)
  assert.equal(s.spent,before.spent+dish.price)
  assert.equal(s.dining.last,'eggNoodles')
  assert.ok(fullness(s)>fullness(before))
  assert.ok(s.entries.at(-1).text.includes(dish.name))
  const paid=resume(s)
  assert.deepEqual(paid,s)
  assert.equal(finishBowl(paid,bill),false)
  assert.deepEqual(paid,s)
})

test('吃饱可同桌试汤，首次免单只用一次，同日不可重复，次日只付自己那碗',()=>{
  const s=chapter('town')
  s.satiety=100;s.energy=0;s.mood=0
  assert.ok(canEat(s,'eggNoodles'))
  assert.equal(finishBowl(s,orderBowl(s,'eggNoodles')),false)
  const {cash,spent}=s
  const first=orderBowl(s,'noodles',true)
  assert.equal(first.price,0)
  assert.equal(finishBowl(s,first),true)
  assert.equal(s.energy,0)
  assert.equal(s.mood,foodInfo('noodles').mood)
  assert.equal(s.cash,cash)
  assert.equal(s.spent,spent)
  const next=resume(s)
  assert.equal(next.dining.sharedDay,s.day)
  assert.ok(orderBowl(next,'eggNoodles',true).reason)
  assert.equal(finishBowl(next,orderBowl(next,'eggNoodles',true)),false)
  for(const stop of ['station','home','room'])act(next,'go-'+stop)
  sleep(next)
  for(const stop of ['home','station','town'])act(next,'go-'+stop)
  const repeat=orderBowl(next,'noodles',true)
  assert.equal(repeat.price,foodInfo('noodles').price)
  assert.equal(finishBowl(next,repeat),true)
  assert.equal(next.cash,cash-repeat.price)
  assert.equal(next.spent,spent+repeat.price)
  assert.deepEqual(resume(next),next)
})

test('老存档能补齐面馆记录，损坏口味、共餐日期和餐次数会被拒绝',()=>{
  const s=chapter('town')
  delete s.dining
  assert.deepEqual(resume(s).dining,diningDefaults())
  for(const broken of [{orders:-1},{last:'eggNoodles'},{orders:1,last:'berry'},
    {orders:1,last:'noodles',sharedDay:s.day+1},{sharedDay:s.day}]){
    assert.equal(resume({...s,dining:{...diningDefaults(),...broken}}),undefined)
  }
})
