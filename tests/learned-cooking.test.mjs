import test from 'node:test'
import assert from 'node:assert/strict'
import {act,advance,restore} from '../src/core/state.mjs'
import {eat} from '../src/core/commands.mjs'
import {chapter} from '../src/debug/gm-chapters.mjs'
import {rows} from '../src/data/tables.mjs'
import {cropName} from '../src/data/catalog.mjs'
import {loadConfigState} from '../src/save/config-save.mjs'
import {available,cookTime,knownRecipes,packLimit,recipeById,recipes} from '../src/systems/cooking/recipes.mjs'
import {cookMeal} from '../src/systems/inventory/inventory.mjs'
import {dietRule,eatCarried,foodInfo,lunchChoices,shareLunch} from '../src/systems/life/diet.mjs'

const dishes=rows('careerDish')
function kitchen(){
  const s=chapter('town')
  act(s,'go-station');act(s,'go-home');act(s,'go-room')
  assert.equal(s.zone,'room')
  s.satiety=0
  return s
}

test('只给学过的菜挂签，手上有主料也不能提前烹饪或装盒',()=>{
  assert.deepEqual(dishes.map(d=>d.key).sort(),['bookDish','chenDish','homeDish','xuDish'])
  const s=kitchen()
  for(const d of dishes)s.produce[cropName(d.cropId)]=d.amount
  assert.deepEqual(knownRecipes(s),recipes.filter(r=>r.id!=='egg'))
  const before=structuredClone(s)
  for(const {key} of dishes){
    assert.ok(available(s,key))
    assert.equal(packLimit(s,key),0)
    assert.equal(cookMeal(s,key,1),undefined)
    assert.equal(eat(s,key),false)
    for(const field of ['cooked','food'])assert.equal(restore(JSON.stringify({...s,[field]:{[key]:1}})),undefined)
  }
  assert.deepEqual(s,before)
})

for(const d of dishes)test(d.label+'按配置消耗主料，能趁热吃、打包、带走和分享',()=>{
  const s=kitchen(),ingredient=cropName(d.cropId)
  s.career={...s.career,recipes:[d.key]}
  const recipe=recipeById(d.key)
  assert.deepEqual(knownRecipes(s).filter(r=>r.learnable),[recipe])
  assert.deepEqual(recipe.needs,{[ingredient]:d.amount})
  assert.equal(recipe.task,d.method)
  assert.equal(recipe.tile,d.tile)
  assert.equal(foodInfo(d.key).name,d.label)
  s.produce[ingredient]=d.amount*3
  const minute=s.minute
  assert.ok(eat(s,d.key).includes(d.label))
  assert.equal(s.satiety,d.fullness)
  assert.equal(s.lastMeal,s.day)
  s.satiety=100
  assert.ok(available(s,d.key))
  assert.equal(packLimit(s,d.key),Math.min(2,dietRule.batch))
  const before=structuredClone(s)
  assert.equal(cookMeal(s,d.key,3),undefined)
  assert.deepEqual(s,before)
  assert.ok(cookMeal(s,d.key,2))
  assert.equal(s.minute,minute+cookTime(1)+cookTime(2))
  assert.equal(s.produce[ingredient],0)
  assert.equal(s.cooked[d.key],2)
  assert.equal(s.food[d.key],2)
  assert.equal(s.cooked[ingredient],before.cooked[ingredient])
  assert.equal(s.food[ingredient],before.food[ingredient])
  const copy=JSON.parse(JSON.stringify(s))
  assert.ok(loadConfigState(copy))
  assert.deepEqual(copy,s)
  assert.equal(eatCarried(s,d.key),undefined)
  s.satiety=0
  assert.ok(eatCarried(s,d.key).includes(d.label))
  assert.equal(s.food[d.key],1)
  act(s,'go-home');act(s,'go-center')
  while(s.talk)advance(s,0)
  assert.ok(lunchChoices(s).includes(d.key))
  assert.ok(shareLunch(s,d.key))
  assert.equal(s.food[d.key],undefined)
  assert.equal(shareLunch(s,d.key),undefined)
})
