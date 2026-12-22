import {fitout,saveFitout} from '../src/systems/career/fitout.mjs'
import {equip} from './helpers/fitout.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {restore} from '../src/core/state.mjs'
import {careerStart,workroomStart} from '../src/debug/career-start.mjs'
import {orders,orderById,dishByKey,ingredient} from '../src/data/free-cook.mjs'
import {bus} from '../src/data/travel.mjs'
import {dietRule} from '../src/systems/life/diet.mjs'
import {shopRule,validShop} from '../src/systems/career/shop.mjs'
import {
  serviceSetup,quoteStock,buyStock,freeStock,quoteOrder,serveOrder,waitingOrders,guessDish,madeDish,deliverOrder
} from '../src/systems/career/free-service.mjs'

const ticket=key=>orders.find(o=>o.dish===key).id
const rice=ticket('rice'),fry=ticket('fry'),soup=ticket('soup'),cake=ticket('cake')
const reload=s=>restore(JSON.stringify(s))
function open(stock,own=true,...tools){
  const s=own?workroomStart(false):careerStart('partner')
  if(!own)s.career.partner=s.career.invited=true
  if(tools.length)equip(s,...tools)
  assert.equal(buyStock(s,quoteStock(s,own,stock,false)),true)
  return s
}
function cook(key,...extras){
  const d=dishByKey[key]
  return {kind:d.method,items:[d.main1,d.main2,...extras].map(id=>({id,cut:id===d.cutFood?d.cut:''}))}
}

test('同时最多四位不同客人，保留先来顺序，优先安排开门前选中的菜，排队不动真库存',()=>{
  const s=open({egg:3,rice:3,shrimp:2,radish:2,flour:2},true,'cake','soup','fry')
  const before=structuredClone(s)
  assert.deepEqual(waitingOrders(s,true,[],fry),[fry,rice,cake,soup])
  const list=waitingOrders(s,true,[soup,cake,cake,404],rice,fry)
  assert.deepEqual(list.slice(0,3),[soup,cake,rice])
  assert.equal(list.length,4)
  const people=new Set(list.map(id=>orderById[id].who))
  assert.equal(people.size,list.length)
  assert.equal(people.has(orderById[fry].who),false)
  assert.deepEqual(s,before)
})

test('共用主材只排做得出的份数，卖完才停，售罄旧单不会挡住新客',()=>{
  const s=open({tomato:1,egg:1,rice:1})
  const tomato=ticket('tomatoEgg')
  assert.deepEqual(waitingOrders(s,true,[cake],tomato),[tomato])
  assert.deepEqual(waitingOrders(s,true,[rice],tomato),[rice])
  const t=open({apple:2,flour:2},true,'bake')
  const bake=ticket('bake')
  for(let remaining=2;remaining>0;remaining--){
    assert.deepEqual(waitingOrders(t,true,[],undefined,bake),[bake])
    assert.ok(deliverOrder(t,quoteOrder(t,true,bake),cook('bake')).ok)
  }
  assert.deepEqual(waitingOrders(t,true,[],undefined,bake),[])
})

test('合伙店按实际疲劳、末班车和所在地点限制接单，预估不消耗体力和时间',()=>{
  const s=open({egg:3,rice:3},false)
  s.energy=dietRule.low-1
  s.minute=bus.lastBack-2*(shopRule.minutes+dietRule.extraMinutes)
  const before=structuredClone(s)
  assert.equal(waitingOrders(s,false).length,2)
  assert.deepEqual(waitingOrders(s,true),[])
  assert.deepEqual(s,before)
  s.minute++
  assert.equal(waitingOrders(s,false).length,1)
  s.energy=0
  assert.deepEqual(waitingOrders(s,false),[])
})

test('每张正式订单都以锅具和主材识别，出锅再检验刀工、火候和禁忌',()=>{
  for(const order of orders){
    const key=order.dish,d=dishByKey[key],meal=cook(key)
    assert.equal(guessDish(meal),key)
    assert.equal(madeDish(meal),key)
    assert.equal(madeDish({...meal,burnt:true}),undefined)
    assert.equal(guessDish({...meal,items:meal.items.slice(1)}),undefined)
    if(d.cut){
      meal.items.find(it=>it.id===d.cutFood).cut='mixed'
      assert.equal(guessDish(meal),key)
      assert.equal(madeDish(meal),undefined)
    }
  }
  assert.equal(guessDish(cook('rice','sugar')),'rice')
  assert.equal(madeDish(cook('rice','sugar')),undefined)
  assert.equal(guessDish(cook('tomatoSoup'),'tomatoEgg'),'tomatoSoup')
  const overlap=cook('nuggets','shrimp')
  assert.equal(madeDish(overlap,'nuggets'),'nuggets')
  assert.equal(madeDish(overlap,'fry'),'fry')
})

test('同菜换客按收菜人的隐藏口味给奖，原单继续等，重复交付和换档均无效',()=>{
  const s=open({rice:2,egg:2,ham:1,chili:1})
  const regular=orders.find(o=>o.dish==='rice'&&o.regular)
  const list=waitingOrders(s,true,[rice,regular.id])
  assert.deepEqual(list,[rice,regular.id])
  const bill=quoteOrder(s,true,regular.id),other=quoteOrder(s,true,rice)
  const meal=cook('rice','ham','chili'),before=s.cash
  assert.equal(deliverOrder(reload(s),bill,meal),false)
  assert.equal(deliverOrder(s,{...bill},meal),false)
  const paid=deliverOrder(s,bill,meal)
  assert.equal(paid.who,regular.who)
  assert.equal(paid.grade,'完美')
  assert.equal(paid.bonus,shopRule.favoriteBonus)
  assert.equal(s.cash-before,paid.net)
  assert.deepEqual(waitingOrders(s,true,list,undefined,regular.id),[rice])
  const after=structuredClone(s)
  assert.equal(deliverOrder(s,bill,meal),false)
  assert.equal(deliverOrder(s,other,meal),false)
  assert.deepEqual(s,after)
  assert.deepEqual(reload(s),after)
})

test('确认错送只扣成品用料和一桌劳动，零收款、零分成，账本能读档',()=>{
  const s=open({rice:2,egg:2,shrimp:1,radish:1},false)
  const bill=quoteOrder(s,false,soup),meal=cook('rice')
  const before=structuredClone(s)
  assert.equal(serveOrder(s,bill,meal),false)
  assert.deepEqual(s,before)
  const result=deliverOrder(s,bill,meal)
  assert.equal(result.ok,false)
  assert.equal(result.dish,'soup')
  assert.equal(result.delivered,'rice')
  assert.equal(result.who,orderById[soup].who)
  assert.equal(result.grade,'不满意')
  assert.deepEqual([result.price,result.share,result.net,result.bonus],[0,0,0,0])
  assert.equal(result.cost,ingredient.rice.cost+ingredient.egg.cost)
  assert.equal(s.cash,before.cash)
  assert.equal(s.career.shop.receipts,before.career.shop.receipts)
  assert.equal(s.career.shop.partnerCount,1)
  assert.equal(s.career.shop.served,1)
  assert.equal(s.minute,before.minute+bill.minutes)
  assert.ok(s.energy<before.energy)
  assert.deepEqual(freeStock(s),{rice:1,egg:1,shrimp:1,radish:1})
  assert.equal(waitingOrders(s,false,[rice],undefined,soup)[0],rice)
  assert.equal(validShop(s),true)
  const after=structuredClone(s)
  assert.equal(deliverOrder(s,bill,meal),false)
  assert.deepEqual(s,after)
  assert.deepEqual(reload(s),after)
})

test('失败品、伪造成品、重复食材及缺货不能借错送结算',()=>{
  const s=open({rice:2,egg:2,shrimp:1,flour:1,sugar:1},true,'fry')
  const bill=quoteOrder(s,true,fry),before=structuredClone(s)
  for(const meal of [null,{items:[]},{...cook('rice'),dish:'fry'},{...cook('rice'),burnt:true},
    cook('rice','sugar'),cook('rice','egg'),cook('rice','pea'),cook('soup')]){
    assert.equal(deliverOrder(s,bill,meal),false)
    assert.deepEqual(s,before)
  }
  assert.equal(deliverOrder(s,bill,{...cook('fry'),dish:'fry'}).ok,true)
})

test('有库存也只能点到店内可达厨具的菜，跨店、错送和重开后都核对真实布局',()=>{
  const s=open({rice:2,egg:2,shrimp:1,flour:1})
  assert.deepEqual(serviceSetup(s,true),{methods:['rice'],capacity:4,issue:''})
  assert.deepEqual(serviceSetup(s,false).methods,['rice','soup'])
  assert.ok(quoteOrder(s,true,fry).issue)
  assert.ok(!waitingOrders(s,true,[],fry).includes(fry))
  const stale=quoteOrder(s,true,rice)
  assert.equal(deliverOrder(s,stale,cook('fry')),false)
  equip(s,'fry')
  assert.equal(deliverOrder(s,stale,cook('rice')),false)
  const next=reload(s)
  assert.equal(waitingOrders(next,true,[],fry)[0],fry)
  assert.equal(quoteOrder(next,true,fry).issue,'')
  assert.deepEqual(serviceSetup(next,false).methods,['rice','soup'])
})

test('移动餐椅立即改变实到客数，转走最后一席或把炒锅朝墙均不能接单',()=>{
  const s=open({egg:4,rice:3,tomato:1}),draft=fitout(s)
  assert.equal(waitingOrders(s,true).length,4)
  const one=draft.items.find(item=>item.type==='chair')
  draft.items=draft.items.filter(o=>o.type!=='chair'||o===one)
  assert.ok(saveFitout(s,draft))
  assert.equal(waitingOrders(s,true).length,1)
  const rot=one.rot
  one.rot=(rot+2)%4
  assert.ok(saveFitout(s,draft))
  assert.deepEqual(waitingOrders(s,true),[])
  assert.ok(quoteOrder(s,true,rice).issue)
  one.rot=rot
  draft.items.find(o=>o.type==='rice').rot=2
  assert.ok(saveFitout(s,draft))
  assert.deepEqual(waitingOrders(s,true),[])
  assert.ok(quoteOrder(s,true,rice).issue)
})
