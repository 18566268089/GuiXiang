import {ingredient} from '../../data/free-cook.mjs'

export const freeStock=s=>({...s.career.pantry?.stock})

// 先在副本里逐份核销。整张单据通过、成功上桌后才把余量写回存档。
export function portion(s,items){
  if(!Array.isArray(items)||!items.length)return
  const stock=freeStock(s),seen=new Set()
  let cost=0
  for(const item of items){
    const id=item?.id
    if(typeof id!=='string'||!Object.hasOwn(ingredient,id)||seen.has(id)||
       !Number.isSafeInteger(stock[id])||stock[id]<=0)return
    seen.add(id)
    cost+=ingredient[id].cost
    if(--stock[id]===0)delete stock[id]
  }
  return {stock,cost}
}
