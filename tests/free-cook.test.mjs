import assert from 'node:assert/strict'
import {test} from 'node:test'
import {orders,dishes} from '../src/data/free-cook.mjs'
import {piece,planStroke,summarize} from '../src/systems/cooking/cut.mjs'
import {canMake,evaluateMeal} from '../src/systems/cooking/free-cook.mjs'

function cut(parts,x,y,x2,y2){
  const {hits}=planStroke(parts,{x,y},{x:x2,y:y2})
  return parts.flatMap(p=>{
    const split=hits.find(hit=>hit.p===p)
    return split?[piece(split.pos),piece(split.neg)]:p
  })
}
test('刀口需贯穿食材，切法按实际形状识别，碎屑不凭数量改变整份切法',()=>{
  const whole=[piece([{x:160,y:160},{x:560,y:160},{x:560,y:320},{x:160,y:320}],false)]
  const half=cut(whole,360,270,360,360)
  assert.deepEqual(half,whole)
  const sliced=cut(whole,210,100,210,370)
  assert.deepEqual(sliced.map(it=>it.cut).sort(),['chunk','slice'])
  assert.equal(summarize(sliced).cut,'chunk')
  const strips=[200,240,280].reduce((p,y)=>cut(p,60,y,640,y),whole)
  assert.equal(summarize(strips).cut,'strip')
  const diced=[210,260,310,360,410,460,510].reduce((p,x)=>cut(p,x,80,x,390),strips)
  assert.equal(summarize(diced).cut,'dice')
  assert.ok(Math.abs(diced.reduce((total,p)=>total+p.area,0)-whole[0].area)<1e-6)
  assert.equal(summarize([{cut:'slice',area:50},...Array(5).fill({cut:'dice',area:10})]).cut,'mixed')
})
function cook(key,list=[],opts={}){
  const ticket=orders.find(t=>t.dish===key&&!!t.regular===!!opts.regular)
  const dish=dishes.find(d=>d.key===key)
  const items=[dish.main1,dish.main2,...list].map(id=>({id,cut:id===dish.cutFood?dish.cut:''}))
  return evaluateMeal(ticket.id,{items,kind:dish.method,...opts})
}
test('所有菜单以两项主材和正确做法为准，少料、错锅、烧焦和指定切法不对都不成菜',()=>{
  for(const dish of dishes){
    assert.equal(canMake(dish,{[dish.main1]:1,[dish.main2]:1}),true)
    assert.equal(canMake(dish,{[dish.main1]:3}),false)
    assert.equal(cook(dish.key).grade,'满意')
    assert.equal(cook(dish.key,[],{kind:'wrong'}).title,'奇怪的料理')
    assert.equal(cook(dish.key,[],{items:[]}).title,'奇怪的料理')
    assert.equal(cook(dish.key,[],{items:[],burnt:true}).title,'失败品')
    const items=[dish.main1,dish.main2].map(id=>({id,cut:'mixed'}))
    assert.equal(cook(dish.key,[],{items}).ok,!dish.cut,dish.label)
  }
})
test('食材禁忌优先于口味，普通点单与熟客按各自线索评价',()=>{
  assert.equal(cook('rice',['apple','sugar']).title,'奇怪的料理')
  assert.equal(cook('rice',['sugar']).title,'难吃的料理')
  assert.equal(cook('rice',['carrot','pea']).grade,'非常满意')
  assert.equal(cook('rice',['pea','chili']).grade,'完美')
  assert.equal(cook('rice',['chicken','chili'],{regular:true}).grade,'非常满意')
  assert.equal(cook('rice',['ham','chili'],{regular:true}).grade,'完美')
  assert.equal(cook('tomatoEgg',['sugar']).grade,'完美')
  assert.equal(cook('pumpkinCookie',['sugar','apple']).grade,'完美')
  assert.equal(cook('pumpkinCookie',['sugar','apple','chili']).title,'难吃的料理')
  assert.equal(cook('pumpkinPan',['sugar']).grade,'满意')
  assert.equal(cook('rice',['pea','pea']).ok,false)
  assert.equal(cook('rice',['pea','carrot','tomato']).ok,false)
})
