import test from 'node:test'
import assert from 'node:assert/strict'
import {create, spend} from '../engine.mjs'
import {businessPage, businessNight, businessYears, businessSummary, localActions, itemActions, itemIcon, skillsText} from '../business.mjs'
import {goods, routes} from '../business-data.mjs'

const fresh = () => create('阿禾','life',{},17)
function choose(s, entries, pattern) {
  const list = entries.items || entries
  const option = list.find(o => pattern.test(o.label))
  assert.ok(option, '未找到 '+pattern+'，现有 '+list.map(o => o.label).join('、'))
  assert.equal(spend(s, option), '', option.label)
  return option.run()
}
function open(s, name) {
  const detail = choose(s,businessPage(s),name)
  choose(s,detail,/开张/)
  return () => detail.refresh()
}
function next(s) {
  s.days++
  s.minute=420
  s.energy=100
  return businessNight(s)
}
test('八个地点均可行动，浏览不修改存档，零存款可打工', () => {
  const s = fresh()
  s.money=0
  const before = JSON.stringify(s)
  for (const place of ['home','farm','market','street','woods','river','square','tea']) {
    assert.ok(localActions(s,place).length>1)
  }
  assert.equal(businessPage(s).items.length, Object.keys(routes).length)
  assert.equal(JSON.stringify(s),before)
  choose(s,localActions(s,'market'),/搬货/)
  assert.ok(s.money>0)
  assert.match(skillsText(s), /手艺/)
})
test('购物、使用与卖出只扣一次，购买再卖出不能套利', () => {
  const s=fresh()
  const store=choose(s,localActions(s,'market'),/买菜/)
  const cash=s.money
  choose(s,store,/鲜鱼/)
  assert.equal(s.bag.鲜鱼,1)
  choose(s,itemActions(s,'鲜鱼'),/卖出/)
  assert.ok(!s.bag.鲜鱼)
  assert.ok(s.money<cash)
  s.energy=0
  s.bag.糯米糕=1
  choose(s,itemActions(s,'糯米糕'),/吃/)
  assert.ok(!s.bag.糯米糕)
  assert.ok(s.energy>0)
  assert.deepEqual(itemActions(s,'糯米糕'),[])
  for (const name of Object.keys(goods)) {
    s.bag[name]=2
    assert.ok(itemIcon(name))
    assert.ok(itemActions(s,name).length>=3, name)
  }
})
test('经营成长，亲做、设备、帮手、托管，未接单才自动营业，能暂停', () => {
  const s=fresh()
  s.money=5000
  s.bag.时蔬=12
  const shop=open(s,/食堂/)
  const time0=shop().items.find(o=>/家常/.test(o.label)).time
  choose(s,shop(),/家常/)
  assert.equal(s.bag.时蔬,11)
  choose(s,shop(),/添置/)
  next(s)
  choose(s,shop(),/家常/)
  choose(s,shop(),/雇/)
  next(s)
  assert.ok(shop().items.find(o=>/家常/.test(o.label)).time<time0)
  choose(s,shop(),/家常/)
  choose(s,shop(),/托管/)
  const cash=s.money
  next(s)
  assert.equal(s.money,cash,'已亲自经营的那天不重复结算')
  assert.ok(next(s).length)
  assert.ok(s.money>cash)
  choose(s,shop(),/暂停/)
  const idle=s.money
  next(s)
  assert.equal(s.money,idle)
  assert.match(businessSummary(s),/食堂/)
})
test('农园种植需过夜，浇水影响产量，收成可以保留', () => {
  const s=fresh()
  const shop=open(s,/农园/)
  choose(s,shop(),/时蔬/)
  choose(s,shop(),/浇水/)
  const stock=s.bag.时蔬||0
  assert.ok(next(s).length)
  next(s)
  choose(s,shop(),/收获/)
  assert.ok(s.bag.时蔬>=stock+2)
  assert.equal(shop().items.some(o=>/收获/.test(o.label)),false)
})
test('民宿住客跨夜，跳年结清，其他店可并行，业务状态能读档', () => {
  const s=fresh()
  s.money=3000
  const inn=open(s,/民宿/)
  choose(s,inn(),/写生/)
  const cash=s.money
  assert.ok(next(s).length)
  assert.ok(s.money>cash)
  const save=JSON.parse(JSON.stringify(s))
  const stay=save.money
  assert.ok(businessYears(save,3,'family').length)
  assert.ok(save.money>stay)
  const hand=open(save,/手作/)
  save.bag.竹材=2
  choose(save,hand(),/竹篮/)
  assert.ok(save.bag.竹篮)
  assert.equal(Object.keys(save.business.shops).length,2)
  assert.equal(JSON.stringify(save),JSON.stringify(JSON.parse(JSON.stringify(save))))
})
test('钓鱼和插花有确定奖励，货物不足时不扣款', () => {
  const s=fresh()
  choose(s,choose(s,localActions(s,'river'),/钓鱼/),/浅滩/)
  assert.ok(s.bag.鲜鱼>0)
  const florist=open(s,/花铺/)
  const offer=florist().items.find(o=>o.needs?.野花)
  const snap=JSON.stringify(s)
  assert.ok(spend(s,offer))
  assert.equal(JSON.stringify(s),snap)
  s.bag.野花=3
  choose(s,florist(),/花束/)
  assert.ok(s.bag.花束>0)
})
