import test from 'node:test'
import assert from 'node:assert/strict'
import {chapters,chapter} from '../src/debug/gm-chapters.mjs'
import {act,advance,restore} from '../src/core/state.mjs'
import {materials,crops,initialCash} from '../src/data/data.mjs'
import {goal} from '../src/ui/paper.mjs'

test('GM 剧情节点均能读档，保留对应的首个互动',()=>{
  const starts={
    arrival:[1,'station','arrival','go-home'],
    gather:[1,'hill','gather',materials[0]],
    cook:[1,'room','dinner','stove'],
    lesson:[2,'farm','lesson','plot0'],
    free:[2,'farm','free','go-home'],
    harvest:[3,'farm','free','plot0'],
    out:[4,'town','free','parcel'],
    chen:[4,'town','free','noodles'],
    light:[4,'room','free','lamp'],
    town:[5,'town','free','go-street'],
    seedLoan:[3,'farm','free','plot0']
  }
  assert.deepEqual(chapters.map(c=>c.id),Object.keys(starts))
  for(const {id,label,detail} of chapters){
    assert.ok(label&&detail)
    const original=chapter(id)
    const s=restore(JSON.stringify(original))
    assert.deepEqual(s,original,id)
    assert.equal(s.talk,id==='arrival'?'arrival':'',id)
    assert.equal(s.trip.pending,'',id)
    assert.deepEqual([s.day,s.zone,s.phase,goal(s).id],starts[id],id)
    if(id==='arrival')while(s.talk)advance(s)
    const result=act(s,goal(s).id)
    switch(id){
      case 'arrival':case 'free':assert.equal(s.zone,'home');break
      case 'gather':assert.deepEqual(s.picked,[materials[0]]);break
      case 'cook':assert.equal(result.open,'cook');break
      case 'lesson':assert.equal(s.talk,'seed');break
      case 'harvest':assert.equal(s.talk,'first');break
      case 'seedLoan':
        assert.equal(s.talk,'first')
        assert.ok(Object.values(s.seeds).every(n=>n===0))
        break
      case 'out':assert.equal(s.trip.pending,'cargo');break
      case 'chen':assert.equal(s.talk,'request');assert.equal(s.trip.city,'');break
      case 'light':assert.ok(s.night);assert.equal(s.trip.pending,'unbox');break
      case 'town':assert.equal(s.zone,'street');break
    }
    assert.deepEqual(restore(JSON.stringify(s)),s,id)
  }
})

test('GM 重游镇子沿用实际结算和预设选择，重复进入不会继承之前的修改',()=>{
  const s=chapter('town')
  assert.equal(s.cash,initialCash+crops.菜心.price)
  assert.equal(s.answer,1)
  assert.ok(s.trip.chiefPhone&&s.trip.xuPhone&&s.trip.readSale)
  assert.equal(s.trip.city,'truth')
  assert.equal(s.trip.pickup,'chief')
  assert.equal(s.trip.foot,'ticket')
  assert.equal(s.trip.light,true)
  assert.deepEqual(s.walks.visited,['town'])
  const before=JSON.stringify(s)
  act(s,'go-wharf')
  assert.equal(s.zone,'wharf')
  assert.equal(JSON.stringify(chapter('town')),before)
  for(const bad of ['missing','__proto__',null])assert.throws(()=>chapter(bad),RangeError)
})
