import assert from 'node:assert/strict'
import {fitout,saveFitout,inspect} from '../../src/systems/career/fitout.mjs'

// 多厨具订单测试也从空余位置真实购置，避免把未买的厨具视为已解锁。
export function equip(s,...tools){
  const draft=fitout(s)
  for(const [i,type] of tools.entries()){
    const [x,y]=[[14,0],[0,0],[22,0]][i]
    draft.items.push({id:100+i,type,x,y,rot:0,v:0})
  }
  assert.equal(saveFitout(s,draft),true)
  for(const type of tools)assert.ok(inspect(draft.items).methods.includes(type))
}
