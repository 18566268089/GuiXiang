import test from 'node:test'
import assert from 'node:assert/strict'
import {restore} from '../src/core/state.mjs'
import {workroomStart} from '../src/debug/career-start.mjs'
import {regularDishes,tableOrder,deliverTable} from '../src/systems/career/regular-service.mjs'
import {buyStock,quoteStock,freeStock} from '../src/systems/career/free-service.mjs'
import {nextGuest,shopRule} from '../src/systems/career/shop.mjs'

function plate(key){
  const {main1,main2,seasoning,kind}=regularDishes[key]
  return {dish:key,kind,items:[{id:main1,cut:'strip'},{id:main2},{id:seasoning}]}
}

function supply(s,cart){
  const bill=quoteStock(s,true,cart,false)
  assert.ok(buyStock(s,bill),bill.issue)
  return bill
}

test('常客四道手艺菜从店内取料，主材配菜调料均按盘扣减，记账一次',()=>{
  for(const key of ['xuDish','chenDish','bookDish','homeDish']){
    const s=workroomStart(false),meal=plate(key)
    meal.items.push({id:'ham'},{id:'greens'})
    if(key==='chenDish')meal.items.pop()
    const cart=Object.fromEntries(meal.items.map(it=>[it.id,1]))
    const purchase=supply(s,{...cart,ham:2,egg:3})
    const before=structuredClone(s),ref=tableOrder(s,true,key)
    assert.equal(ref.who,nextGuest(s,true).name)
    assert.equal(ref.bill.issue,'')
    assert.equal(ref.bill.cost,0)
    assert.deepEqual(s,before)
    const result=deliverTable(s,ref,meal)
    assert.equal(result.grade,'精品')
    assert.equal(s.cash,before.cash+ref.bill.net+shopRule.favoriteBonus)
    assert.equal(s.career.shop.purchases,purchase.cost)
    assert.deepEqual(s.produce,before.produce)
    assert.deepEqual(freeStock(s),{ham:1,egg:3})
    assert.equal(s.career.shop.regulars,Number(ref.bill.matched))
    assert.equal(s.career.studios.cook.last.id,key)
    assert.equal(s.cooked[key],(before.cooked[key]||0)+1)
    const paid=structuredClone(s)
    assert.ok(!deliverTable(s,ref,meal))
    assert.deepEqual(s,paid)
    assert.deepEqual(restore(JSON.stringify(s)),paid)
  }
})

test('缺货、错锅、糊锅、无帮厨、超量和过期报价均不得扣料或记账',()=>{
  const s=workroomStart(false)
  const empty=tableOrder(s,true)
  assert.ok(empty.bill.issue)
  assert.ok(!deliverTable(s,empty,plate(empty.dish)))
  assert.deepEqual(freeStock(s),{})
  supply(s,{pumpkin:1,flour:2,sugar:1,salt:3,soy:1,ham:1,greens:1,tofu:1,noodles:1,chili:1})
  const ref=tableOrder(s,true),meal=plate(ref.dish),before=structuredClone(s)
  const extra=(...ids)=>({items:[...meal.items,...ids.map(id=>({id}))]})
  for(const changed of [{items:[]},{kind:'fry'},{burnt:true},{assist:true},{dish:'rice'},
    extra('sugar'),extra('egg'),extra('ham','greens','tofu'),extra('noodles'),extra('chili'),extra('soy','salt'),
    {items:[...meal.items,{id:'ham',cut:'bad'}]}]){
    assert.ok(!deliverTable(s,ref,{...meal,...changed}),JSON.stringify(changed))
    assert.deepEqual(s,before)
  }
  supply(s,{rice:1})
  const restocked=structuredClone(s)
  assert.ok(!deliverTable(s,ref,meal))
  assert.deepEqual(s,restocked)
  const fresh=tableOrder(s,true)
  assert.ok(deliverTable(s,fresh,meal))
  assert.deepEqual(freeStock(s),{flour:1,salt:3,soy:1,ham:1,greens:1,tofu:1,noodles:1,chili:1,rice:1})
  assert.deepEqual(s.produce,restocked.produce)
})

test('仍限已学菜谱，没钱不能买料，有存货可以做，达到原有桌数上限后不再派单',()=>{
  const s=workroomStart(false)
  s.career.recipes=s.career.recipes.filter(id=>id!=='homeDish')
  assert.equal(tableOrder(s,true,'homeDish'),undefined)
  const cash=s.cash
  s.cash=0
  const short=tableOrder(s,true)
  assert.ok(short.bill.issue)
  assert.ok(!buyStock(s,quoteStock(s,true,{pumpkin:1,flour:1},false)))
  assert.ok(!deliverTable(s,short,plate(short.dish)))
  assert.equal(s.career.shop.served,0)
  s.cash=cash
  supply(s,{pumpkin:shopRule.servings,flour:shopRule.servings,sugar:shopRule.servings})
  s.cash=0
  for(let i=0;i<shopRule.servings;i++){
    const order=tableOrder(s,true,'bookDish')
    assert.ok(deliverTable(s,order,plate(order.dish)))
  }
  assert.deepEqual(freeStock(s),{})
  assert.equal(tableOrder(s,true),undefined)
  assert.equal(s.career.shop.ownCount,shopRule.servings)
})
