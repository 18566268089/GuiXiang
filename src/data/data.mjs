import {farmRule,iconOf,stakeItem} from './catalog.mjs'
import {rows,get,related} from './tables.mjs'
export {basket,cropCatalog as crops} from './catalog.mjs'
export {locations} from './maps.mjs'

export const opening=get('opening',1)
export const initialCash=opening.cash
export const pace=get('clockRule',1)
export const plotCount=farmRule.plotCount
export const saveKey='guixiang.village.1'
export const pondText=rows('pond').map(row=>row.text)
export const belongings=Object.freeze(Object.fromEntries(rows('belonging').map(b=>[b.key,b])))
export const gatherItems=Object.freeze(Object.fromEntries(rows('gather').map(r=>[r.point,get('belonging',r.belongingId)])))
export const materials=Object.freeze(Object.keys(gatherItems))
const stakeText=related('itemHint','itemId',stakeItem.id)[0].desc
export const itemInfo=Object.freeze({
  ...Object.fromEntries(rows('belonging').map(b=>[b.name,[b.art,b.desc]])),
  [stakeItem.name]:[iconOf(stakeItem),stakeText.replaceAll('{名称}',stakeItem.name)
    .replaceAll('{消耗}',String(farmRule.stakeCost)).replaceAll('{增产}',String(farmRule.stakeBonus))]
})
