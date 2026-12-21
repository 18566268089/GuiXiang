import test from 'node:test'
import assert from 'node:assert/strict'
import {chapter} from '../src/debug/gm-chapters.mjs'
import {rows} from '../src/data/tables.mjs'
import {careerDishes,careerRule} from '../src/data/career.mjs'
import {bus} from '../src/data/travel.mjs'
import {dietRule} from '../src/systems/life/diet.mjs'
import {
  shopDefaults,validShop,canOpenShop,openShop,quoteTable,serveTable,nextGuest,shopRule,shiftIssue
} from '../src/systems/career/shop.mjs'

function chef(){
  const s=chapter('town')
  s.career={...s.career,shop:shopDefaults(),partner:true,recipes:careerDishes.map(d=>d.key)}
  s.cash=shopRule.openCost*2
  s.satiety=dietRule.start
  return s
}
function favorite(s,own=false,buy=true){
  return quoteTable(s,own,nextGuest(s,own).favorite.key,buy)
}

test('备菜只估算。端上桌才用自带食材、收钱、扣体力时间、增加下厨次数',()=>{
  const s=chef(),first=favorite(s)
  s.produce[first.crop]=first.amount
  const before=structuredClone(s)
  const bill=favorite(s,false,false)
  assert.deepEqual(s,before)
  assert.equal(bill.issue,'')
  assert.equal(bill.cost,0)
  assert.equal(bill.share,shopRule.partnerFee)
  assert.equal(bill.net,bill.price-bill.share)
  assert.equal(serveTable(s,bill),true)
  assert.equal(s.cash,before.cash+bill.net)
  assert.equal(s.minute,before.minute+bill.minutes)
  assert.ok(s.energy<before.energy&&s.satiety<before.satiety)
  assert.equal(s.produce[first.crop],0)
  assert.equal(s.cooked[bill.key],1)
  assert.equal(s.career.shop.regulars,1)
  assert.deepEqual(s.career.shop.remembered,[bill.guestId])
  assert.ok(s.entries.at(-1).text.includes(bill.name))
  assert.equal(validShop(s),true)
  const after=structuredClone(s)
  assert.equal(serveTable(s,bill),false)
  assert.deepEqual(s,after)
})

test('菜市现买不动包里的菜，回头客记得上次合口的菜',()=>{
  const s=chef(),bill=favorite(s)
  const wrong=careerDishes.find(d=>d.key!==bill.key)
  const other=quoteTable(s,false,wrong.key,true)
  assert.equal(bill.matched,true)
  assert.equal(other.matched,false)
  assert.ok(bill.cost>0)
  const before=structuredClone(s)
  assert.equal(serveTable(s,bill),true)
  assert.deepEqual(s.produce,before.produce)
  assert.equal(s.career.shop.purchases,bill.cost)
  assert.equal(s.career.shop.receipts,bill.price-bill.share)
  assert.equal(s.cash,before.cash+bill.price-bill.cost-bill.share)
  s.day+=rows('shopGuest').length
  const again=favorite(s)
  assert.equal(again.guestId,bill.guestId)
  assert.equal(again.price,bill.price+shopRule.regularBonus)
  assert.equal(serveTable(s,quoteTable(s,false,wrong.key,true)),true)
  assert.equal(s.career.shop.regulars,1)
  assert.equal(validShop(s),true)
})

test('缺菜缺钱、未学会、旧账单、换地点、没合伙、剧情中均不扣款',()=>{
  const s=chef(),bill=favorite(s)
  for(const change of [
    v=>v.cash=bill.cost-1,v=>v.career.recipes=[],v=>v.career.partner=false,
    v=>v.day++,v=>v.zone='street',v=>v.trip.pending='plot',v=>v.talk='story',
    v=>v.energy=0,v=>v.minute=bus.lastBack-shopRule.minutes+1
  ]){
    const v=structuredClone(s)
    change(v)
    const before=structuredClone(v)
    assert.equal(serveTable(v,bill),false)
    assert.deepEqual(v,before)
  }
  s.produce[bill.crop]=0
  assert.ok(favorite(s,false,false).issue)
  assert.equal(serveTable(s,{...favorite(s,false,false),issue:''}),false)
  assert.equal(serveTable(s,{...bill,net:bill.net+1}),false)
  assert.equal(quoteTable(s,false,'unknown',true),undefined)
})

test('不合伙也可独立盘铺。检查门槛和地点，一次支付本金，独立经营不抽成',()=>{
  const s=chef()
  s.career.partner=false
  s.cooked[s.career.recipes[0]]=shopRule.practice-1
  assert.equal(canOpenShop(s),false)
  s.cooked[s.career.recipes[0]]++
  s.career.recipes=s.career.recipes.slice(0,careerRule.inviteCount-1)
  assert.equal(canOpenShop(s),false)
  s.career.recipes=careerDishes.map(d=>d.key)
  s.cash=shopRule.openCost-1
  assert.equal(canOpenShop(s),false)
  s.cash=shopRule.openCost*2
  assert.equal(canOpenShop(s),true)
  assert.equal(openShop(s),false)
  s.zone='street'
  assert.ok(shiftIssue(s,true))
  assert.equal(openShop(s),true)
  assert.equal(openShop(s),false)
  assert.equal(s.cash,shopRule.openCost)
  assert.equal(s.career.shop.capital,shopRule.openCost)
  const bill=favorite(s,true)
  assert.equal(bill.share,0)
  assert.equal(serveTable(s,bill),true)
  assert.equal(s.cash,shopRule.openCost+bill.net)
  assert.equal(validShop(s),true)
})

test('合伙和独立门店分开记当日桌次，过夜后可重新经营，疲劳额外耗时会影响末班车',()=>{
  const s=chef()
  s.cooked[s.career.recipes[0]]=shopRule.practice
  for(let i=0;i<shopRule.servings;i++)assert.equal(serveTable(s,favorite(s)),true)
  assert.ok(shiftIssue(s,false))
  s.zone='street'
  assert.equal(openShop(s),true)
  assert.equal(serveTable(s,favorite(s,true)),true)
  assert.equal(s.career.shop.ownCount,1)
  assert.equal(s.career.shop.partnerCount,shopRule.servings)
  s.zone='town'
  assert.ok(shiftIssue(s,false))
  s.day++
  assert.equal(nextGuest(s,false).taken,0)
  s.minute=bus.lastBack-shopRule.minutes
  assert.equal(shiftIssue(s,false),'')
  s.energy=dietRule.low-1
  assert.ok(shiftIssue(s,false))
  s.minute-=dietRule.extraMinutes
  assert.equal(serveTable(s,favorite(s)),true)
  assert.equal(s.minute,bus.lastBack)
  assert.equal(validShop(s),true)
})

test('核对账本拒绝伪造的开张、桌次和熟客，保留历史成交金额',()=>{
  const s=chef()
  assert.equal(validShop(s),true)
  assert.equal(serveTable(s,favorite(s)),true)
  const copy=JSON.parse(JSON.stringify(s))
  assert.equal(validShop(copy),true)
  const id=s.career.shop.remembered[0]
  for(const patch of [
    {capital:1},{opened:true},{ownDay:s.day},{partnerDay:s.day+1},{partnerDay:0},
    {partnerCount:0},{regulars:2},{remembered:[id,id]},{remembered:[-1]},{receipts:-1},
    {served:0},{purchases:1.5},{remembered:null}
  ]){
    const v=structuredClone(s)
    Object.assign(v.career.shop,patch)
    assert.equal(validShop(v),false,JSON.stringify(patch))
  }
  assert.deepEqual(copy,s)
})
