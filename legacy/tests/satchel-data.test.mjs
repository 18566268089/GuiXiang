import test from 'node:test'
import assert from 'node:assert/strict'
import {goods} from '../business-data.mjs'
import {create} from '../engine.mjs'
import {artIndex,pockets,pocketItems} from '../satchel-data.mjs'

test('行囊图集覆盖 78 种商品，末两格单独留给种子袋和车钥匙',()=>{
  const names=Object.keys(goods)
  assert.equal(names.length,78)
  names.forEach((name,i)=>assert.equal(artIndex(name),i,name))
  assert.equal(artIndex('seed'),78)
  assert.equal(artIndex('bike'),79)
  assert.equal(artIndex('旧物'),-1)
})

test('每种商品恰好装进一个分袋，翻找时保留原有顺序和数量',()=>{
  const names=Object.keys(goods).reverse()
  const bag=Object.freeze(Object.fromEntries(names.map((name,i)=>[name,i+1])))
  assert.deepEqual(pocketItems(bag),names)
  const grouped=pockets.slice(1).flatMap(({id})=>pocketItems(bag,id))
  assert.deepEqual(grouped.sort(),names.slice().sort())
  const sample={竹篮:1,鲜鱼:3,竹材:2,野花:2,时蔬:1}
  assert.deepEqual(pocketItems(sample,'food'),['鲜鱼','时蔬'])
  assert.deepEqual(pocketItems(sample,'plants'),['野花'])
  assert.deepEqual(pocketItems(sample,'supply'),['竹材'])
  assert.deepEqual(pocketItems(sample,'craft'),['竹篮'])
})

test('新档按堆显示，空包、耗尽与未识别条目不会混淆',()=>{
  const {bag}=create('小满')
  assert.deepEqual(pocketItems(bag),['时蔬','糯米糕'])
  assert.equal(bag.时蔬,2)
  assert.deepEqual(pocketItems({}),[])
  const old={糯米糕:0,旧物:2,野花:1}
  assert.deepEqual(pocketItems(old,'all'),['旧物','野花'])
  assert.deepEqual(pockets.slice(1).flatMap(({id})=>pocketItems(old,id)),['野花'])
})
