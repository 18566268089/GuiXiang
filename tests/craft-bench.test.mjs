import test from 'node:test'
import assert from 'node:assert/strict'
import {blueprints,quoteCraft,finishCraft,validCraft} from '../src/systems/career/craft.mjs'
import {bus} from '../src/data/travel.mjs'
import {careerRule} from '../src/data/career.mjs'
import {chapter} from '../src/debug/gm-chapters.mjs'
import {act,advance,restore,sleep} from '../src/core/state.mjs'

const bench=()=>({
  phase:'free',zone:'street',trip:{stage:'done',pending:''},talk:'',
  day:8,cash:100,minute:600,night:false,satiety:85,entries:[],
  career:{apprentice:true,plans:[],made:{},craftCost:0,craftSales:0}
})
const plan=key=>blueprints.find(row=>row.key===key)
function complete(s,key,study=false){
  const bill=quoteCraft(s,key,study)
  assert.equal(bill.reason,'')
  const log=finishCraft(s,bill)
  assert.ok(log)
  assert.equal(s.entries.at(-1).text,log)
  assert.ok(validCraft(s.career))
}

test('只在点灯后回到五金铺才能上课，先做免费门楔，放弃或伪造交货不落账',()=>{
  const s=bench()
  s.cash=0
  for(const change of [{career:{...s.career,apprentice:false}},{zone:'town'},
    {trip:{stage:'notice'}},{talk:'lesson'},{trip:{stage:'done',pending:'stop'}}]){
    assert.ok(quoteCraft({...s,...change},'wedge').reason)
  }
  const before=structuredClone(s),bill=quoteCraft(s,'wedge')
  assert.ok(quoteCraft(s,'wedge',true).reason)
  assert.ok(quoteCraft(s,'basket',true).reason)
  assert.ok(quoteCraft(s,'missing').reason)
  assert.equal(finishCraft(s,{...bill}),false)
  assert.equal(finishCraft(before,bill),false)
  assert.deepEqual(s,before)
  const log=finishCraft(s,bill)
  assert.ok(log)
  assert.equal(finishCraft(s,bill),false)
  assert.ok(quoteCraft(s,'wedge').reason)
  assert.equal(s.cash,before.cash)
  assert.equal(s.minute,before.minute+plan('wedge').minutes)
  assert.ok(s.satiety<before.satiety)
  assert.deepEqual(s.career.made,{wedge:1})
  assert.deepEqual(s.career.plans,['wedge'])
})

test('壶把护套图纸与材料分开付款，学过能改日再做，只能装一件',()=>{
  const s=bench(),{fee,cost}=plan('grip')
  complete(s,'wedge')
  assert.ok(quoteCraft(s,'grip').reason)
  s.cash=fee-1
  assert.ok(quoteCraft(s,'grip',true).reason)
  s.cash=fee
  complete(s,'grip',true)
  assert.equal(s.cash,0)
  assert.ok(quoteCraft(s,'grip',true).reason)
  assert.ok(quoteCraft(s,'grip').reason)
  s.cash=cost;s.day++
  complete(s,'grip')
  assert.equal(s.cash,0)
  assert.equal(s.career.made.grip,1)
  s.cash=cost
  assert.ok(quoteCraft(s,'grip').reason)
})

test('菜筐可先学、反复编，交货时重新核对地点、时间和材料钱，末班车前收工',()=>{
  const s=bench(),{fee,cost,pay,minutes}=plan('basket')
  const {cash}=s
  complete(s,'wedge')
  complete(s,'basket',true)
  for(const change of [{cash:cost-1},{minute:s.minute+1},{day:s.day+1},{zone:'station'}]){
    const bill=quoteCraft(s,'basket'),before=structuredClone(s)
    Object.assign(s,change)
    assert.equal(finishCraft(s,bill),false)
    assert.deepEqual(s,{...before,...change})
    Object.assign(s,before)
    assert.equal(finishCraft(s,bill),false)
  }
  s.minute=bus.lastBack-minutes*2
  complete(s,'basket')
  complete(s,'basket')
  assert.equal(s.minute,bus.lastBack)
  assert.equal(s.cash,cash-fee+2*(pay-cost))
  assert.equal(s.career.made.basket,2)
  assert.equal(s.career.made.grip,undefined)
  s.minute=bus.lastBack-minutes+1
  assert.ok(quoteCraft(s,'basket').reason)
})

test('手工档拒绝漏学、假图纸、重复升级及非法成品计数',()=>{
  const c=bench().career
  assert.ok(validCraft(c))
  assert.ok(validCraft({...c,apprentice:false}))
  const learned={...c,plans:['wedge','basket'],made:{wedge:1}}
  assert.ok(validCraft(learned))
  for(const change of [{apprentice:false},{made:{}},{plans:['wedge','bad']},
    {plans:['wedge','wedge']},{plans:null},{made:[]},{made:{wedge:2}},
    {made:{wedge:1,grip:1}},{made:{wedge:1,basket:-1}},{made:{wedge:1,basket:0.5}}]){
    assert.equal(validCraft({...learned,...change}),false)
  }
})

test('点灯后亲自去田里接壶，第一次修好先婉拒，读档再学不会重复付钱',()=>{
  let s=chapter('town')
  function walk(...points){
    let result
    for(const point of points){
      result=act(s,point)
      while(s.talk){
        const at=[s.talk,s.line]
        result=advance(s,s.talk==='mendTeach'?1:0)
        assert.notDeepEqual([s.talk,s.line],at)
      }
    }
    return result
  }
  function resume(){
    const loaded=restore(JSON.stringify(s))
    assert.deepEqual(loaded,s)
    s=loaded
  }
  walk('go-station','go-home','go-room')
  sleep(s)
  walk('go-home','go-farm','chief')
  assert.equal(s.career.kettle,'leak')
  walk('go-home','go-station','go-town','go-street')
  const before=s.cash
  walk('hardware')
  assert.equal(s.career.kettle,'fixed')
  assert.equal(s.career.apprentice,false)
  assert.ok(quoteCraft(s,'wedge').reason)
  resume()
  assert.equal(walk('hardware').open,'bench')
  assert.equal(s.cash,before-careerRule.repairFee)
  complete(s,'wedge')
  complete(s,'grip',true)
  resume()
  assert.equal(act(s,'hardware').open,'bench')
  complete(s,'grip')
  walk('go-town','go-station','go-home','go-farm','chief')
  assert.equal(s.career.kettle,'returned')
  assert.equal(s.career.made.grip,1)
  resume()
})
