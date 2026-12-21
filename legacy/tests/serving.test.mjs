import test from 'node:test'
import assert from 'node:assert/strict'
import { create, spend, sleep } from '../engine.mjs'
import { businessPage, itemActions, localActions } from '../business.mjs'
import { routes, balance } from '../business-data.mjs'
import { holdDish, serve, closeService, validService } from '../serving.mjs'
import { start } from '../terrain.mjs'
import { encode, decode } from '../storage.mjs'

function food(s) {
  return businessPage(s).items.find(x=>x.label===routes.food.name).run()
}
function setup() {
  const s=create('小满')
  s.walk={...start(),x:240,y:270,room:'street'}
  s.place='street'
  const open=food(s).items[0]
  assert.equal(spend(s,open),'')
  open.run()
  return s
}
function reload(s) {
  const file={slots:[s,null,null,null,null],active:0,cleared:false,books:[],
    settings:{music:.4,effects:.6,reduced:false}}
  return decode(encode(file)).slots[0]
}
const lunch=s=>food(s).items.find(o=>o.label==='家常菜饭')
test('食堂接单先扣一份材料，端到桌后清台才收到与普通结算相同的全额款项',()=>{
  let s=setup()
  const other=reload(s)
  const reference=lunch(other)
  assert.equal(spend(other,reference),'')
  reference.run()
  const initial=s.money
  const action=lunch(s)
  assert.equal(spend(s,action),'')
  assert.match(holdDish(s,action),/端/)
  assert.equal(s.home.service.step,'carry')
  assert.equal(s.home.service.label,'家常菜饭')
  assert.equal(s.home.service.cash,other.money-initial)
  assert.equal(s.business.shops.food.received,0)
  assert.equal(s.money,initial)
  assert.equal(s.business.shops.food.count,1)
  assert.deepEqual(s.bag,other.bag)
  assert.ok(validService(s))
  const snapshot=JSON.stringify(s)
  holdDish(s,action)
  action.run()
  assert.equal(JSON.stringify(s),snapshot)
  s=reload(s)
  assert.match(serve(s),/清台/)
  assert.equal(s.home.service.step,'tidy')
  assert.equal(s.money,initial)
  s=reload(s)
  assert.match(serve(s),/到账/)
  assert.equal(s.home.service,undefined)
  assert.deepEqual(s,other)
  assert.equal(serve(s),'')
  assert.equal(closeService(s),'')
  assert.deepEqual(s,other)
})
for(const step of ['carry','tidy']) test('代购后在 '+step+' 离开，熟人代劳只扣一次小费',()=>{
  const s=setup()
  s.business.shops.food.level=1
  const action=food(s).items.find(o=>o.label.includes('送货上门')&&o.label.includes('鱼汤'))
  const initial=s.money
  assert.equal(spend(s,action),'')
  holdDish(s,action)
  assert.equal(s.home.service.label,'莲藕鱼汤')
  assert.equal(s.money,initial-action.cost)
  if(step==='tidy')serve(s)
  const cash=s.home.service.cash
  s.walk.room=''
  assert.equal(serve(s),'')
  assert.match(closeService(s),/小费/)
  assert.equal(s.money,initial-action.cost+cash-balance.rushFee)
  assert.equal(s.business.shops.food.received,cash-balance.rushFee)
  assert.equal(closeService(s),'')
  sleep(s)
  assert.equal(s.money,initial-action.cost+cash-balance.rushFee)
})
test('普通下厨、行囊加工、非现场订单、已有帮手均保持原结算路径',()=>{
  for(const [room,level] of [['home',0],['street',2],['street',3]]){
    const s=setup()
    s.walk.room=room
    s.business.shops.food.level=level
    for(const o of [itemActions(s,'时蔬')[0],localActions(s,'home')[1].run().items[0],lunch(s)]) {
      assert.equal(o.play,'cook')
      const before=JSON.stringify(s)
      assert.equal(holdDish(s,o),null)
      assert.equal(JSON.stringify(s),before)
    }
    const dish=lunch(s)
    assert.equal(spend(s,dish),'')
    assert.match(dish.run(),/到账/)
    assert.ok(s.business.shops.food.received>0)
    assert.equal(s.home.service,undefined)
  }
})
test('不接受虚构菜名、非法步骤、伪造金额和没有营业记录的待收款',()=>{
  const s=setup()
  assert.ok(validService(s))
  const option=lunch(s)
  assert.equal(spend(s,option),'')
  holdDish(s,option)
  const saved=s.home.service
  for(const change of [{cash:-1},{cash:0},{cash:1e8},{cash:'200'},{step:'pay'},{label:'假订单'}]) {
    s.home.service={...saved,...change}
    assert.equal(validService(s),false)
    const money=s.money
    closeService(s)
    assert.equal(s.money,money)
  }
  s.home.service=saved
  delete s.business.shops.food
  assert.equal(validService(s),false)
})
