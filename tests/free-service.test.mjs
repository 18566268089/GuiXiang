import {equip} from './helpers/fitout.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {restore} from '../src/core/state.mjs'
import {careerStart,workroomStart} from '../src/debug/career-start.mjs'
import {byKey,rows} from '../src/data/tables.mjs'
import {regularDishes} from '../src/data/career.mjs'
import {radish,pumpkin} from '../src/data/catalog.mjs'
import {bus} from '../src/data/travel.mjs'
import {dietRule} from '../src/systems/life/diet.mjs'
import {shopRule,validShop,shiftIssue,quoteTable,serveTable} from '../src/systems/career/shop.mjs'
import {freeIssue,freeStock,quoteStock,buyStock,quoteOrder,serveOrder} from '../src/systems/career/free-service.mjs'

const price=id=>byKey('freeIngredient',id).cost
const riceOrder=rows('freeOrder').find(o=>o.dish==='rice'&&o.want1==='veg')
const rice=(...extras)=>({kind:'rice',burnt:false,reason:'',items:['egg','rice',...extras].map(id=>({id,cut:''}))})
const reload=s=>restore(JSON.stringify(s))
function partner(){
  const s=careerStart('partner')
  s.career.invited=true
  s.career.partner=true
  return s
}
function buy(s,quantities,own=false,useHome=true){
  const bill=quoteStock(s,own,quantities,useHome)
  assert.equal(bill.issue,'')
  assert.equal(buyStock(s,bill),true)
  return bill
}

test('开店前按份采购，先拿自家萝卜和南瓜，余量付钱，尚未上菜也能读档',()=>{
  const s=partner()
  assert.equal(s.career.pantry,undefined)
  assert.deepEqual(reload(s),s)
  s.produce[radish]=1
  s.produce[pumpkin]=3
  const cart={radish:2,pumpkin:2,flour:3,rice:0}
  const before=structuredClone(s),bill=quoteStock(s,false,cart)
  assert.deepEqual(s,before)
  assert.deepEqual(bill.home,{radish:1,pumpkin:2})
  assert.equal(bill.cost,price('radish')+3*price('flour'))
  cart.pumpkin=7
  assert.equal(buyStock(s,bill),true)
  assert.deepEqual(freeStock(s),{radish:2,pumpkin:2,flour:3})
  assert.equal(s.produce[radish],0)
  assert.equal(s.produce[pumpkin],1)
  assert.equal(s.cash,before.cash-bill.cost)
  assert.equal(s.career.shop.purchases,bill.cost)
  assert.equal(s.career.shop.served,0)
  assert.equal(s.career.shop.receipts,0)
  assert.equal(s.minute,before.minute)
  assert.equal(s.energy,before.energy)
  assert.deepEqual(reload(s),s)
  const after=structuredClone(s)
  assert.equal(buyStock(s,bill),false)
  assert.deepEqual(s,after)
  const market=buy(s,{pumpkin:1},false,false)
  assert.equal(market.cost,price('pumpkin'))
  assert.equal(s.produce[pumpkin],1)
  assert.equal(freeStock(s).pumpkin,3)
})

test('空单、坏数量、欠款、无营业资格、旧报价都不能入库，读档拒绝坏库存和无货的开店前支出',()=>{
  const s=partner()
  const before=structuredClone(s)
  for(const cart of [null,[],{},{pea:0},{bad:1},{rice:-1},{egg:.1},{egg:'3'},{rice:Number.MAX_SAFE_INTEGER},
    {salt:s.cash+1}]){
    const q=quoteStock(s,false,cart)
    assert.ok(q.issue)
    assert.equal(buyStock(s,q),false)
  }
  assert.deepEqual(s,before)
  const q=quoteStock(s,false,{pea:1})
  assert.equal(buyStock(s,{...q,cost:0}),false)
  assert.equal(buyStock(reload(s),q),false)
  s.career.partner=false
  assert.ok(freeIssue(s,false))
  assert.equal(buyStock(s,q),false)
  s.career.partner=true
  s.produce[radish]=1
  const home=quoteStock(s,false,{radish:1})
  s.produce[radish]=0
  assert.equal(buyStock(s,home),false)
  buy(s,{rice:1})
  assert.equal(buyStock(s,q),false)
  for(const stock of [[],null,{},{unknown:1},{rice:-1},{rice:.5},{rice:'3'}]){
    const copy=structuredClone(s)
    copy.career.pantry.stock=stock
    assert.equal(reload(copy),undefined)
  }
  delete s.career.pantry
  assert.equal(validShop(s),false)
})

test('按实用食材和实际口味收款，合伙分成一次，客人没点到配菜也可继续营业',()=>{
  const s=partner()
  const purchase=buy(s,{egg:3,rice:3,pea:1,chili:2})
  const start=structuredClone(s)
  for(const [extra,grade,bonus] of [
    [['pea','chili'],'完美',shopRule.favoriteBonus],
    [['chili'],'非常满意',shopRule.regularBonus],
    [[],'满意',0]
  ]){
    const before=structuredClone(s)
    const bill=quoteOrder(s,false,riceOrder.id)
    assert.equal(bill.issue,'')
    const meal=rice(...extra)
    const cost=meal.items.reduce((sum,item)=>sum+price(item.id),0)
    const result=serveOrder(s,bill,meal)
    assert.equal(result.grade,grade)
    assert.equal(result.price,cost+shopRule.serviceFee+bonus)
    assert.equal(result.net,result.price-shopRule.partnerFee)
    assert.equal(s.cash,before.cash+result.net)
    assert.equal(s.career.shop.receipts,before.career.shop.receipts+result.net)
    assert.equal(s.minute,before.minute+bill.minutes)
    assert.ok(s.energy<before.energy)
    assert.ok(s.entries.at(-1).text.includes(riceOrder.who))
    assert.deepEqual(s.cooked,start.cooked)
    assert.deepEqual(reload(s),s)
    const after=structuredClone(s)
    assert.equal(serveOrder(s,bill,meal),false)
    assert.deepEqual(s,after)
  }
  assert.equal(s.career.shop.purchases,purchase.cost)
  assert.equal(s.career.shop.served,3)
  assert.equal(s.career.shop.partnerCount,3)
  assert.deepEqual(freeStock(s),{})
  assert.ok(quoteOrder(s,false,riceOrder.id).issue)
})

test('炒糊、做法或主材不符、禁忌、缺配料、换档、重复上菜均不结算',()=>{
  const s=workroomStart(false)
  equip(s,'cake')
  buy(s,{rice:2,egg:2,sugar:1,radish:1,flour:1},true)
  const quote=()=>quoteOrder(s,true,riceOrder.id)
  const bill=quote(),another=quote(),before=structuredClone(s)
  for(const meal of [null,{...rice(),burnt:true},{...rice(),kind:'soup'},rice('sugar'),rice('pea'),
    rice('egg'),{...rice(),items:[{id:'egg',cut:''}]}]){
    assert.equal(serveOrder(s,bill,meal),false)
  }
  const cake=quoteOrder(s,true,rows('freeOrder').find(o=>o.dish==='cake').id)
  assert.equal(cake.issue,'')
  assert.equal(serveOrder(s,cake,{items:[{id:'radish',cut:'slice'},{id:'flour',cut:''}],kind:'cake',burnt:false}),false)
  assert.equal(serveOrder(reload(s),bill,rice()),false)
  assert.equal(serveOrder(s,{...bill},rice()),false)
  assert.deepEqual(s,before)
  assert.ok(serveOrder(s,bill,rice()))
  assert.equal(serveOrder(s,another,rice()),false)
  assert.equal(s.career.shop.served,1)
  assert.equal(freeStock(s).rice,1)
})

test('两店共用备货，剩菜跨天可用，自营不分成，超过旧限桌数仍可接单',()=>{
  const s=workroomStart(false)
  s.career.partner=s.career.invited=true
  const n=shopRule.servings+1
  buy(s,{egg:n+1,rice:n+1},true)
  for(let i=0;i<n;i++){
    const q=quoteOrder(s,true,riceOrder.id)
    const result=serveOrder(s,q,rice())
    assert.equal(result.share,0)
    assert.equal(result.net,result.price)
  }
  assert.equal(s.career.shop.ownCount,n)
  assert.ok(shiftIssue(s,true))
  assert.equal(freeIssue(s,true),'')
  const stale=quoteOrder(s,true,riceOrder.id)
  s.day++
  assert.equal(serveOrder(s,stale,rice()),false)
  const next=reload(s)
  assert.deepEqual(freeStock(next),{egg:1,rice:1})
  next.zone='town'
  assert.equal(serveOrder(next,quoteOrder(next,false,riceOrder.id),rice()).share,shopRule.partnerFee)
  assert.deepEqual(freeStock(next),{})
  assert.equal(next.career.shop.partnerCount,1)
  assert.equal(next.career.shop.ownCount,n)
  assert.equal(validShop(next),true)
})

test('常客的萝卜干炒饭和自由营业的蛋炒饭共用最后一份米饭，两个入口均不能重复交付',()=>{
  for(const regularFirst of [true,false]){
    const s=workroomStart(false)
    buy(s,{egg:1,rice:1,radish:1},true)
    const regular=quoteTable(s,true,'homeDish'),free=quoteOrder(s,true,riceOrder.id)
    assert.equal(regular.issue,'')
    assert.equal(free.issue,'')
    const serveRegular=()=>serveTable(s,regular)
    const serveFree=()=>serveOrder(s,free,rice())
    const [first,second]=regularFirst?[serveRegular,serveFree]:[serveFree,serveRegular]
    assert.ok(first())
    assert.deepEqual(freeStock(s),regularFirst?{egg:1}:{radish:1})
    assert.ok(quoteTable(s,true,'homeDish').issue)
    assert.ok(quoteOrder(s,true,riceOrder.id).issue)
    const after=structuredClone(s)
    assert.equal(second(),false)
    assert.deepEqual(s,after)
    assert.deepEqual(reload(s),s)
  }
})

test('GM 直达自营店和陈记合伙店，常客单满桌后可开自由单，两边不会重复收款',()=>{
  for(const own of [true,false]){
    const s=own?workroomStart(false):partner()
    const key=s.career.recipes[0],{main1,main2}=regularDishes[key]
    const purchased=buy(s,{[main1]:shopRule.servings,[main2]:shopRule.servings},own)
    for(let i=0;i<shopRule.servings;i++)assert.equal(serveTable(s,quoteTable(s,own,key)),true)
    assert.deepEqual(freeStock(s),{})
    assert.equal(s.career.shop.purchases,purchased.cost)
    assert.ok(shiftIssue(s,own))
    assert.equal(freeIssue(s,own),'')
    const old=structuredClone(s)
    const cost=buy(s,{rice:1,egg:1},own).cost
    const next=reload(s)
    const bill=quoteOrder(next,own,riceOrder.id)
    assert.equal(bill.issue,'')
    const result=serveOrder(next,bill,rice())
    assert.equal(result.grade,'满意')
    assert.equal(next.career.shop.served,shopRule.servings+1)
    assert.equal(next.career.shop.receipts,old.career.shop.receipts+result.net)
    assert.equal(next.career.shop.purchases,old.career.shop.purchases+cost)
    assert.equal(next.cash,old.cash-cost+result.net)
    assert.deepEqual(next.cooked,old.cooked)
    assert.ok(shiftIssue(next,own))
    assert.equal(freeIssue(next,own),'')
    assert.deepEqual(reload(next),next)
  }
})

test('所有自由菜谱都可用各自的主材交付，库存与熟练度表分离',()=>{
  for(const ticket of rows('freeOrder')){
    const s=workroomStart(false),dish=byKey('freeDish',ticket.dish)
    if(dish.method!=='rice')equip(s,dish.method)
    const ingredients=[dish.main1,dish.main2]
    const items=ingredients.map(id=>({id,cut:id===dish.cutFood?dish.cut:''}))
    const cooked={...s.cooked}
    buy(s,{[dish.main1]:1,[dish.main2]:1},true)
    const bill=quoteOrder(s,true,ticket.id)
    assert.equal(bill.issue,'',dish.label)
    const served=serveOrder(s,bill,{items,kind:dish.method,burnt:false})
    assert.equal(served.dish,dish.key)
    assert.equal(served.who,ticket.who)
    assert.equal(served.cost,price(dish.main1)+price(dish.main2))
    assert.deepEqual(freeStock(s),{})
    assert.deepEqual(s.cooked,cooked)
    assert.deepEqual(reload(s),s)
  }
})

test('上菜时再检查地点、剧情、体力和末班车，疲劳时额外耗时只算一次',()=>{
  for(const change of [
    s=>s.zone='street',s=>s.talk='story',s=>s.trip.pending='story',s=>s.energy=0,
    s=>s.minute=bus.lastBack-shopRule.minutes+1
  ]){
    const s=partner()
    buy(s,{rice:1,egg:1})
    const q=quoteOrder(s,false,riceOrder.id)
    change(s)
    const before=structuredClone(s)
    assert.ok(freeIssue(s,false))
    assert.equal(serveOrder(s,q,rice()),false)
    assert.deepEqual(s,before)
  }
  const s=partner()
  buy(s,{egg:1,rice:1})
  s.energy=dietRule.low-1
  s.minute=bus.lastBack-shopRule.minutes
  assert.ok(freeIssue(s,false))
  s.minute-=dietRule.extraMinutes
  const q=quoteOrder(s,false,riceOrder.id)
  assert.equal(q.minutes,shopRule.minutes+dietRule.extraMinutes)
  assert.ok(serveOrder(s,q,rice()))
  assert.equal(s.minute,bus.lastBack)
})
