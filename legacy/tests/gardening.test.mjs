import test from 'node:test'
import assert from 'node:assert/strict'
import { create, date, sleep } from '../engine.mjs'
import { goods, balance } from '../business-data.mjs'
import { plotState, seedPage, farmStep, gardenNight } from '../gardening.mjs'

test('新档十二畦可预览，开局可收与待浇各一畦，预览不写存档',()=>{
  const s=create('鼓楼')
  const snapshot=JSON.stringify(s)
  const beds=Array.from({length:12},(_,i)=>plotState(s,i))
  assert.equal(beds.filter(b=>b.state==='ready').length,1)
  assert.equal(beds.filter(b=>b.state==='sown').length,1)
  assert.equal(beds.filter(b=>b.state==='raw').length,10)
  seedPage(s)
  assert.equal(JSON.stringify(s),snapshot)
  const before=s.bag.时蔬
  farmStep(s,beds.findIndex(b=>b.state==='ready'))
  assert.ok(s.bag.时蔬>before)
  assert.equal(s.business.skills.农事,1)
})

test('翻土、播种、浇水、过夜、收获，重复浇水不能重复扣费',()=>{
  const s=create('林子')
  const i=4
  for (const state of ['tilled','sown','wet']) {
    const {minute,energy}=s
    const line=farmStep(s,i)
    assert.ok(s.minute>minute && s.energy<energy)
    assert.ok(s.journal[0].includes(line))
    assert.equal(plotState(s,i).state,state)
  }
  const before=JSON.stringify(s)
  farmStep(s,i)
  assert.equal(JSON.stringify(s),before)
  gardenNight(s)
  sleep(s)
  assert.equal(plotState(s,i).state,'ready')
  assert.equal(plotState(s,1).state,'sown')
  const save=structuredClone(s)
  const old=s.bag.时蔬
  farmStep(save,i)
  assert.equal(plotState(save,i).state,'raw')
  assert.ok(save.bag.时蔬>old)
  assert.equal(s.bag.时蔬,old)
  const count=save.bag.时蔬
  farmStep(save,i)
  assert.equal(save.bag.时蔬,count)
})

test('付费种子仅播种时扣费，换种不改变在田作物，精力、时钟与事件均可阻止行动',()=>{
  const s=create('归来')
  const plant=seedPage(s).items.find(o=>o.label.includes('茶叶'))
  plant.run()
  assert.equal(s.home.seed,'茶叶')
  farmStep(s,6)
  s.money=0
  function denied(i) {
    const snapshot=JSON.stringify(s)
    assert.ok(farmStep(s,i))
    assert.equal(JSON.stringify(s),snapshot)
  }
  denied(6)
  s.money=150
  farmStep(s,6)
  assert.ok(s.money<150)
  assert.equal(plotState(s,6).name,'茶叶')
  seedPage(s).items.find(o=>o.label.includes('时蔬')).run()
  assert.equal(plotState(s,6).name,'茶叶')
  s.energy=0
  denied(6)
  s.energy=50
  s.event={title:'事件'}
  denied(6)
  s.event=null
  s.minute=1380
  denied(6)
  denied(-1)
  denied(12)
})

test('每种收成均可入现有物品表，农事熟练会多收一份',()=>{
  const s=create('田禾')
  for(const seed of seedPage(s).items) {
    seed.run()
    const tmp=structuredClone(s)
    const name=tmp.home.seed
    assert.ok(goods[name])
    for(let i=0;i<3;i++) farmStep(tmp,3)
    gardenNight(tmp)
    const skilled=structuredClone(tmp)
    skilled.business.skills.农事=balance.skillSteps[balance.skillHarvest]
    farmStep(tmp,3)
    farmStep(skilled,3)
    assert.equal(skilled.bag[name],tmp.bag[name]+1)
  }
})

test('下雨会帮忙浇水，夜间重复处理不增加物品，收成等人来摘',()=>{
  const s=create('春雨')
  while (date(s).weather!=='雨' && s.days<100) s.days++
  assert.equal(date(s).weather,'雨')
  const before={...s.bag}
  gardenNight(s)
  assert.equal(plotState(s,1).state,'ready')
  const after=JSON.stringify(s.home)
  gardenNight(s)
  assert.equal(JSON.stringify(s.home),after)
  assert.deepEqual(s.bag,before)
})
