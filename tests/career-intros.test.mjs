import assert from 'node:assert/strict'
import test from 'node:test'
import {careerRule,ct} from '../src/data/career.mjs'
import {chapter} from '../src/debug/gm-chapters.mjs'
import {careerStart} from '../src/debug/career-start.mjs'
import {act,advance,currentLine,restore,useItem,sleep} from '../src/core/state.mjs'
import {encodeProgress} from '../src/save/dialogue-save.mjs'
import {beginCareer,approachNoodles} from '../src/systems/career/introductions.mjs'
import {finishBowl,orderBowl} from '../src/systems/travel/noodle.mjs'
import {shareLunch} from '../src/systems/life/diet.mjs'
import {scenes} from '../src/world/geography.mjs'
import {lessonCrop,farmRule} from '../src/data/catalog.mjs'
import {rows} from '../src/data/tables.mjs'
import {openShop,shopRule} from '../src/systems/career/shop.mjs'

function verify(s){
  const copy=restore(encodeProgress(s))
  assert.deepEqual(copy,s,s.talk+'/'+s.line)
  return copy
}
function read(s,name,answer=0){
  assert.equal(s.talk,name)
  let result
  while(s.talk===name){
    verify(s)
    const [,text,options]=currentLine(s)
    assert.ok(!/undefined|[{}]/.test(text))
    if(options){
      const snap=structuredClone(s)
      advance(s,2);advance(s)
      assert.deepEqual(s,snap)
    }
    const index=s.line
    result=advance(s,answer)
    assert.ok(s.talk!==name||index<s.line)
  }
  return result
}
const move=(s,...zones)=>zones.forEach(z=>{act(s,'go-'+z);assert.equal(s.zone,z)})
const comeNear=s=>{
  const {x,y}=scenes.town.points.find(p=>p.id==='noodles')
  s.pos={x,y}
  return approachNoodles(s)
}

test('三天心意，送菜和饭盒同日只算一次，送饼和菜谱不会重发',()=>{
  const s=chapter('town')
  move(s,'station','home','center')
  s.produce[lessonCrop]=3;s.food[lessonCrop]=2
  useItem(s,'gift',lessonCrop);read(s,'gift')
  assert.ok(shareLunch(s,lessonCrop))
  assert.equal(s.career.gifts,1)
  move(s,'home','room');sleep(s);move(s,'home','center')
  useItem(s,'gift',lessonCrop);read(s,'gift')
  assert.equal(s.career.gifts,2)
  move(s,'home','room');sleep(s);move(s,'home','center')
  assert.ok(shareLunch(s,lessonCrop))
  assert.equal(s.career.gifts,careerRule.giftCount)
  assert.equal(s.food.xuDish,undefined)
  read(s,'cookXu')
  assert.equal(s.food.xuDish,1)
  useItem(s,'gift',lessonCrop);read(s,'gift')
  assert.equal(s.talk,'')
  assert.equal(s.food.xuDish,1)
  assert.deepEqual(verify(s).career.recipes,['xuDish'])
})
test('老屋、书摊、同桌试汤三张手抄菜谱，离开再靠近才邀约。暂缓后可再谈',()=>{
  const s=chapter('town')
  s.cooked[lessonCrop]=99
  assert.equal(comeNear(s),false)
  move(s,'station','home','room')
  assert.equal(act(s,'lamp').open,'light')
  assert.ok(beginCareer(s,'cookHome'));read(s,'cookHome')
  assert.ok(!beginCareer(s,'cookHome'))
  sleep(s);move(s,'home','station','town','street','school')
  act(s,'books');read(s,'books');read(s,'cookBook')
  move(s,'street','town')
  assert.equal(comeNear(s),false)
  s.satiety=10
  assert.ok(finishBowl(s,orderBowl(s,'noodles')))
  assert.equal(approachNoodles(s),false)
  assert.ok(finishBowl(s,orderBowl(s,'noodles',true)))
  assert.ok(approachNoodles(s))
  read(s,'cookChen')
  assert.deepEqual(s.career.recipes,['homeDish','bookDish','chenDish'])
  assert.equal(approachNoodles(verify(s)),false)
  s.pos.x+=careerRule.inviteRadius+1
  assert.equal(approachNoodles(s),false)
  assert.ok(comeNear(s))
  read(s,'cookInvite',1)
  assert.ok(!s.career.partner&&s.career.invited)
  assert.equal(comeNear(s),false)
  assert.equal(act(s,'noodles').open,'noodle')
  assert.ok(beginCareer(s,'cookAgain'))
  read(s,'cookAgain')
  assert.equal(verify(s).career.partner,true)
  assert.equal(beginCareer(s,'cookAgain'),false)
})
test('GM 四个起点可存可读。开店要在老街确认，未合伙也能开',()=>{
  for(const {key} of rows('careerStart'))verify(careerStart(key))
  const s=careerStart('xu')
  useItem(s,'gift',lessonCrop);read(s,'gift');read(s,'cookXu')
  assert.equal(s.food.xuDish,1)
  const owner=careerStart('lease'),cash=owner.cash
  assert.equal(act(owner,'ownShop').open,'lease')
  assert.ok(openShop(owner))
  assert.equal(owner.cash,cash-shopRule.openCost)
  assert.equal(verify(owner).career.partner,false)
  assert.equal(openShop(owner),false)
})
test('旧档只补可追溯的送礼天数。旧试汤可补谱，错区、重复解锁和坏分支拒绝',()=>{
  const s=chapter('town')
  delete s.career
  s.giftDay=s.sharedBoxDay=s.day-1
  s.dining={orders:1,last:'noodles',sharedDay:s.day}
  const copy=restore(JSON.stringify(s))
  assert.equal(copy.career.gifts,1)
  assert.ok(comeNear(copy))
  const wrong=JSON.parse(encodeProgress(copy))
  wrong.dialogueId=rows('careerLine').find(r=>r.scene==='cookXu').id
  assert.equal(restore(JSON.stringify(wrong)),undefined)
  read(copy,'cookChen')
  assert.equal(comeNear(copy),false)
  assert.deepEqual(copy.career.recipes,['chenDish'])
  for(const change of [{recipes:['chenDish','chenDish']},{partner:true},{kettle:'fake'},{gifts:-1},
    {lastGiftDay:s.day+1},{apprentice:true},{made:{grip:1}},{shop:{}}]){
    assert.equal(restore(JSON.stringify({...copy,career:{...copy.career,...change}})),undefined)
  }
})
test('修壶钱不够时不扣钱，重访补款一次。拒学后还壶不影响以后拜师',()=>{
  const s=chapter('town')
  move(s,'station','home','room');sleep(s);move(s,'home','farm')
  act(s,'chief');read(s,'farmer');read(s,'mendAsk')
  move(s,'home','station','town','street')
  s.cash=careerRule.repairFee-1
  act(s,'hardware');read(s,'hardware')
  assert.equal(read(s,'mendPay'),ct('noteShort',{gap:1}))
  assert.equal(s.cash,careerRule.repairFee-1)
  s.cash++
  act(s,'hardware');read(s,'hardware');read(s,'mendPay')
  assert.equal(s.cash,0)
  read(s,'mendTeach',1)
  move(s,'town','station','home','farm')
  act(s,'chief');read(s,'farmer');read(s,'mendReturn')
  assert.equal(verify(s).career.kettle,'returned')
  move(s,'home','room');sleep(s);move(s,'home','station','town','street')
  act(s,'hardware');read(s,'hardware')
  assert.equal(read(s,'mendAgain').open,'bench')
  assert.equal(verify(s).career.apprentice,true)
})
test('农业搭架验收与护套节力同时生效，读档保留精力余量',()=>{
  const s=careerStart('craft')
  const p=s.plots[0]
  Object.assign(p,{stage:'growing',crop:lessonCrop,wet:false,age:0,stake:false})
  const original=structuredClone(s)
  s.career.kettle='returned';s.career.apprentice=true;s.career.plans=['wedge','grip'];s.career.made={wedge:1,grip:1}
  act(s,'plot0');act(original,'plot0')
  assert.ok((s.energy-original.energy)*10000+original.workRemainder-s.workRemainder>0)
  verify(s)
  assert.ok(useItem(s,'stake','',0))
  p.stage='ripe'
  const result=act(s,'plot0')
  assert.ok(result.message.includes(ct('notePrize',{amount:farmRule.stakeBonus})))
  assert.equal(verify(s).career.stakeHarvest,true)
})
