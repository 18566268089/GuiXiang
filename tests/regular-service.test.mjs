import test from 'node:test'
import assert from 'node:assert/strict'
import {restore} from '../src/core/state.mjs'
import {workroomStart} from '../src/debug/career-start.mjs'
import {regularDishes,tableOrder,deliverTable} from '../src/systems/career/regular-service.mjs'
import {nextGuest,shopRule} from '../src/systems/career/shop.mjs'

function plate(key){
  const {main1,main2,seasoning,kind}=regularDishes[key]
  return {dish:key,kind,items:[{id:main1,cut:'strip'},{id:main2},{id:seasoning}]}
}

test('常客的四道菜在三区用原菜名上桌，手艺记入对应菜谱，同一桌只收一次',()=>{
  for(const key of ['xuDish','chenDish','bookDish','homeDish']){
    const s=workroomStart(false),before=structuredClone(s),ref=tableOrder(s,true,key,true)
    assert.equal(ref.who,nextGuest(s,true).name)
    assert.deepEqual(s,before)
    const meal=plate(key)
    for(const item of meal.items)assert.equal(ref.stock[item.id],1)
    const result=deliverTable(s,ref,meal)
    assert.equal(result.grade,'精品')
    assert.equal(s.cash,before.cash+ref.bill.net+shopRule.favoriteBonus)
    assert.equal(s.career.shop.purchases,ref.bill.cost)
    assert.equal(s.career.shop.regulars,Number(ref.bill.matched))
    assert.equal(s.career.studios.cook.last.id,key)
    assert.equal(s.cooked[key],(before.cooked[key]||0)+1)
    const paid=structuredClone(s)
    assert.ok(!deliverTable(s,ref,meal))
    assert.deepEqual(s,paid)
    assert.deepEqual(restore(JSON.stringify(s)),paid)
  }
})

test('常客备料与营业库存隔离，缺料、错锅、糊锅、无帮厨和过期报价均不得记账',()=>{
  const s=workroomStart(false)
  s.career.pantry={stock:{pumpkin:1,flour:2,salt:3}}
  const ref=tableOrder(s,true),meal=plate(ref.dish),before=structuredClone(s)
  for(const changed of [{items:[]},{kind:'fry'},{burnt:true},{assist:true},{dish:'rice'},
    {items:[...meal.items,meal.items[0]]},{items:[...meal.items,{id:'egg'}]}]){
    assert.ok(!deliverTable(s,ref,{...meal,...changed}))
    assert.deepEqual(s,before)
  }
  s.produce[ref.bill.crop]++
  assert.ok(!deliverTable(s,ref,meal))
  const fresh=tableOrder(s,true)
  assert.equal(fresh.bill.buy,false)
  assert.ok(deliverTable(s,fresh,meal))
  assert.deepEqual(s.career.pantry,before.career.pantry)
  assert.equal(s.produce[fresh.bill.crop],before.produce[fresh.bill.crop]+1-fresh.bill.amount)
})

test('常客单只用已学菜谱，缺钱不成交，达到原有桌数上限后不再派单',()=>{
  const s=workroomStart(false)
  s.career.recipes=s.career.recipes.filter(id=>id!=='homeDish')
  assert.equal(tableOrder(s,true,'homeDish'),undefined)
  const cash=s.cash
  s.cash=0
  const short=tableOrder(s,true,undefined,true)
  assert.ok(short.bill.issue)
  assert.ok(!deliverTable(s,short,plate(short.dish)))
  assert.equal(s.career.shop.served,0)
  s.cash=cash
  for(let i=0;i<shopRule.servings;i++){
    const order=tableOrder(s,true)
    assert.ok(deliverTable(s,order,plate(order.dish)))
  }
  assert.equal(tableOrder(s,true),undefined)
  assert.equal(s.career.shop.ownCount,shopRule.servings)
})
