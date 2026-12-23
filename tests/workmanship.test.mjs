import {test} from 'node:test'
import assert from 'node:assert/strict'
import {restore} from '../src/core/state.mjs'
import {workroomStart} from '../src/debug/career-start.mjs'
import {regularDishes} from '../src/data/career.mjs'
import {buyStock,quoteStock,freeStock} from '../src/systems/career/free-service.mjs'
import {quoteCraft,finishCraft} from '../src/systems/career/craft.mjs'
import {quoteTable,serveTable,shopRule} from '../src/systems/career/shop.mjs'
import {improve,specialize,studio} from '../src/systems/career/workmanship.mjs'

const work=(scores,extra={})=>({scores,rework:0,...extra})
const saved=s=>assert.deepEqual(restore(JSON.stringify(s)),s)
function supply(s,key,n){
  const {main1,main2}=regularDishes[key]
  const stock={[main1]:n,[main2]:n}
  assert.ok(buyStock(s,quoteStock(s,true,stock)))
  assert.deepEqual(freeStock(s),stock)
}
test('普通档无需手艺记录，GM 直达副本能读档，四档试做分别结算，不能重复交付',()=>{
  const income=[]
  for(const [index,scores] of [[0,0,0],[2,0,0],[2,2,0],[2,2,2]].entries()){
    const s=workroomStart(false)
    saved(s)
    supply(s,'chenDish',1)
    const bill=quoteTable(s,true,'chenDish'),cash=s.cash,before=structuredClone(s)
    assert.equal(bill.issue,'')
    assert.equal(serveTable(s,bill,work([3,3,3])),false)
    assert.deepEqual(s,before)
    assert.ok(serveTable(s,bill,work(scores)))
    assert.deepEqual(freeStock(s),{})
    assert.equal(serveTable(s,bill,work(scores)),false)
    income.push(s.cash-cash)
    assert.equal(studio(s,'cook').last.grade,['欠佳','普通','优良','精品'][index])
    assert.equal(s.cash-cash,studio(s,'cook').last.net)
    saved(s)
    s.career.studios.cook.last.grade='非法'
    assert.ok(!restore(JSON.stringify(s)))
  }
  assert.ok(income.every((n,i)=>!i||n>income[i-1]))
})
test('试用返工只扣一次，扩建后可接定制，计入累计账和读档',()=>{
  const s=workroomStart(true)
  const make=(id,study=false,extra={})=>finishCraft(s,quoteCraft(s,id,study),study?undefined:work([2,2,2],extra))
  assert.ok(make('wedge'))
  assert.ok(make('basket',true))
  assert.ok(make('basket'))
  assert.ok(improve(s,'craft'))
  const cash=s.cash,b=quoteCraft(s,'basket')
  assert.ok(finishCraft(s,b,work([2,2,2],{rework:1,custom:true})))
  assert.equal(s.cash-cash,b.plan.pay-b.plan.cost+2*shopRule.favoriteBonus-shopRule.markup)
  assert.equal(finishCraft(s,b),false)
  saved(s)
})
test('自营饭铺招牌菜只加价一次，招工后可以带教，旧报价失效',()=>{
  const s=workroomStart(false)
  supply(s,'bookDish',3)
  const order=()=>quoteTable(s,true,'bookDish')
  assert.equal(improve(s,'cook'),false)
  for(let i=0;i<2;i++)assert.ok(serveTable(s,order(),work([2,2,2])))
  assert.ok(improve(s,'cook'))
  const old=order()
  assert.ok(specialize(s,'bookDish'))
  assert.equal(order().price,old.price+shopRule.regularBonus)
  assert.equal(serveTable(s,old,work([2,2,2])),false)
  const v=s.career.shop
  v.served=shopRule.practice
  assert.ok(improve(s,'cook'))
  assert.equal(improve(s,'cook'),false)
  assert.ok(serveTable(s,order(),work([2,1,2],{assist:true})))
  assert.deepEqual(freeStock(s),{})
  assert.equal(studio(s,'cook').trained,1)
  saved(s)
})
