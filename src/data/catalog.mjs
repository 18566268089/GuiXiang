import {get,rows} from './tables.mjs'

export const [farmRule]=rows('farmRule')
export const stakeItem=get('item',farmRule.stakeItemId)
export const cropName=id=>get('item',get('crop',id).produceId).name
// 旧剧情和三道菜谱绑定作物 ID，显示名和种子名都从本批物品取得。
export const choy=cropName(1001),radish=cropName(1002),pumpkin=cropName(1003)
export const lessonCrop=cropName(farmRule.lessonCropId)
const icons=Object.freeze(Object.fromEntries(rows('iconBinding').map(link=>[link.key,get('iconTile',link.tileId).key])))
export function iconOf(item){
  if(!Object.hasOwn(icons,item.bagIcon))throw new Error('物品图标未登记 item/'+item.id)
  return icons[item.bagIcon]
}

// 现有游戏以收成名索引菜筐。存档同时保留 ID，显示名更改后仍能还原对应的作物。
const slots=new Map([[stakeItem.id,['bamboo']]])
export const cropCatalog=Object.freeze(Object.fromEntries(rows('crop').map(crop=>{
  const seed=get('item',crop.seedId),produce=get('item',crop.produceId)
  const {name}=produce
  slots.set(seed.id,['seeds',name])
  slots.set(produce.id,['produce',name])
  return [name,Object.freeze({...crop,art:iconOf(produce),price:produce.sellPrice,seedName:seed.name,seedArt:iconOf(seed)})]
})))
export const basket=()=>Object.fromEntries(Object.keys(cropCatalog).map(name=>[name,0]))
export function itemSlot(s,itemId){
  const slot=slots.get(itemId)
  if(!slot)return [s.items,itemId]
  return slot.length===1?[s,slot[0]]:[s[slot[0]],slot[1]]
}
