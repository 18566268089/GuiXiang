import {get,related} from '../../data/tables.mjs'
import {itemSlot} from '../../data/catalog.mjs'

// 先算完整组再入账，不能出现半组物品已发、领取记录却没写的状态。
export function grant(s,id){
  const group=get('reward',id)
  if(group.once&&s.claimedRewards.includes(id))return
  const changes=related('rewardLine','rewardId',id).map(({itemId,amount})=>{
    const [stock,key]=itemSlot(s,itemId)
    const value=group.mode==='add'?(stock[key]??0)+amount:amount
    if(!Number.isSafeInteger(value))throw new RangeError('库存数量越界 item/'+itemId)
    return {stock,key,value}
  })
  for(const {stock,key,value} of changes)stock[key]=value
  if(group.once)s.claimedRewards.push(id)
  return group.notice
}
