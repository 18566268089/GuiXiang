import {basket,cropName,cropCatalog,stakeItem,itemSlot} from '../data/catalog.mjs'
import {morningNodes} from '../systems/story/morning.mjs'
import {dietDefaults,foodInfo} from '../systems/life/diet.mjs'
import {initialCash} from '../data/data.mjs'
import {get} from '../data/tables.mjs'

// village-1 的历史快照。不能随工作簿排序、增删或调价一起变化。
const oldNodes=[5001,5002,5003,5004,5005,5006,5007]
const oldCrops={菜心:1001,萝卜:1002,南瓜:1003}
const oldPrices={菜心:4,萝卜:7,南瓜:14}
const integer=n=>Number.isSafeInteger(n)&&n>=0
const dictionary=value=>value!==null&&typeof value==='object'&&!Array.isArray(value)
const cropIds=()=>Object.fromEntries(Object.entries(cropCatalog).map(([name,crop])=>[name,crop.id]))

export function configDefaults(){
  return {format:'village-2',cropIds:cropIds(),stakeItemId:stakeItem.id,items:{},claimedRewards:[],morningNodeId:null}
}

function migrateV1(s){
  const atDoor=s.talk==='morning'
  const received=atDoor?s.line>=3:['lesson','free'].includes(s.phase)
  const goods=s.trip?.sale?.goods
  if(goods)s.trip.saleAmount=Object.entries(oldPrices).reduce((sum,[name,price])=>sum+goods[name]*price,0)
  Object.assign(s,{
    format:'village-2',cropIds:oldCrops,stakeItemId:2201,items:{},
    claimedRewards:received?[3001]:[],morningNodeId:atDoor?oldNodes[s.line]:null
  })
}

// 同一存档格式的增量字段。只给确实没有饮食数据的旧档加默认值。
function restoreMeals(s,mapped){
  const defaults=dietDefaults()
  if(!Object.keys(defaults).some(k=>Object.hasOwn(s,k))){
    Object.assign(s,defaults,{sales:Math.max(0,s.cash-initialCash)})
    return true
  }
  if(!Number.isFinite(s.satiety)||s.satiety<0||s.satiety>100||
     !integer(s.workRemainder)||s.workRemainder>=10000||!integer(s.sales)||!integer(s.spent))return false
  for(const key of ['foragedDay','hungerHintDay','lowHintDay','feastDay','sharedBoxDay'])if(!integer(s[key])||s[key]>s.day)return false
  for(const key of ['food','cooked']){
    if(!dictionary(s[key]))return false
    const next={}
    for(const [name,count] of Object.entries(s[key])){
      const crop=Object.hasOwn(mapped,name)
      const current=crop?mapped[name]:name
      const food=foodInfo(current)
      if(!food||!integer(count)||count>=Number.MAX_SAFE_INTEGER)return false
      if(food.dishId){
        if(!Array.isArray(s.career?.recipes)||!s.career.recipes.includes(current))return false
      }else if(!crop&&(key==='cooked'||!['berry','cake'].includes(name)))return false
      next[current]=count
    }
    s[key]=next
  }
  return true
}
function remapInventory(s){
  const ids=s.cropIds
  if(!dictionary(ids)||!Object.keys(ids).length)return false
  const names=Object.keys(ids),known=name=>typeof name==='string'&&Object.hasOwn(ids,name)
  if(new Set(Object.values(ids)).size!==names.length||Object.values(oldCrops).some(id=>!Object.values(ids).includes(id)))return false
  if(!known(s.seed)||s.lastGift!==''&&!known(s.lastGift))return false
  if(s.plots.some(p=>p.crop!==null&&!known(p.crop)))return false
  const mapped=Object.fromEntries(names.map(name=>[name,cropName(ids[name])]))
  for(const [obj,key] of [[s,'seeds'],[s,'produce'],[s,'crate'],...(s.trip?.sale?[[s.trip.sale,'goods']]:[])]){
    const saved=obj[key],next=basket()
    if(!dictionary(saved)||Object.keys(saved).length!==names.length)return false
    for(const name of names){
      if(!Object.hasOwn(saved,name)||!integer(saved[name]))return false
      next[mapped[name]]=saved[name]
    }
    obj[key]=next
  }
  if(!restoreMeals(s,mapped))return false
  s.seed=mapped[s.seed]
  if(s.lastGift)s.lastGift=mapped[s.lastGift]
  for(const p of s.plots)if(p.crop!==null)p.crop=mapped[p.crop]
  s.cropIds=cropIds()
  return true
}

// 只处理 JSON.parse 后的副本。节点恢复绝不执行入场逻辑，不会补发已用完的物品。
export function loadConfigState(s){
  if(s.format==='village-1')migrateV1(s)
  if(s.format!=='village-2'||s.stakeItemId!==stakeItem.id||!dictionary(s.items))return false
  if(!Array.isArray(s.claimedRewards)||new Set(s.claimedRewards).size!==s.claimedRewards.length)return false
  for(const id of s.claimedRewards)get('reward',id)
  for(const [key,count] of Object.entries(s.items)){
    const item=get('item',Number(key))
    if(String(item.id)!==key||!integer(count)||itemSlot(s,item.id)[0]!==s.items)return false
  }
  if(s.talk==='morning'){
    if(s.phase!=='morning'||s.zone!=='home')return false
    s.line=morningNodes.findIndex(n=>n.id===s.morningNodeId)
    if(s.line<0)return false
  }else if(s.morningNodeId!==null)return false
  return remapInventory(s)
}
