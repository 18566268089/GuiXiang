import {assess,remember} from './workmanship.mjs'
import {rows,get} from '../../data/tables.mjs'
import {ct} from '../../data/career.mjs'
import {ingredient} from '../../data/free-cook.mjs'
import {cropName,cropCatalog} from '../../data/catalog.mjs'
import {bus,showTime} from '../../data/travel.mjs'
import {record} from '../life/life.mjs'
import {enabled,labor,setMinute,workCost,dietRule} from '../life/diet.mjs'
import {validFitout} from './fitout-state.mjs'
import {inspect} from './fitout-access.mjs'

export const [shopRule]=rows('shopRule')
const guests=[...rows('shopGuest')].sort((a,b)=>a.id-b.id)
const dishes=rows('careerDish')
const whole=n=>Number.isSafeInteger(n)&&n>=0
export const shopDefaults=()=>({
  opened:false,capital:0,partnerDay:0,ownDay:0,partnerCount:0,ownCount:0,
  served:0,regulars:0,receipts:0,purchases:0,remembered:[]
})

// 自由烹饪先备货后接单。首桌上菜前也可有采购支出，但此时必须仍有备货。
function validPantry(s){
  const {pantry,shop,partner}=s.career
  if(pantry===undefined)return !!shop.served||!shop.purchases
  const stock=pantry?.stock
  if(!stock||typeof stock!=='object'||Array.isArray(stock)||(!shop.opened&&!partner)||s.trip?.stage!=='done')return false
  const goods=Object.entries(stock)
  if(!goods.length&&!shop.served)return false
  return goods.every(([id,count])=>whole(count)&&count>0&&Object.hasOwn(ingredient,id))
}

// 当日桌次分店保存。收入、购料、盘铺与家什均按成交时的实际金额记录。
export function validShop(s){
  const v=s.career?.shop
  if(!v||typeof v.opened!=='boolean'||!Array.isArray(v.remembered))return false
  // 只在谈过租约但尚未签下时保留标记，旧档无此字段。
  if(Object.hasOwn(v,'leaseSeen')&&(v.leaseSeen!==true||v.opened||s.trip?.stage!=='done'||
     !Array.isArray(s.walks?.visited)||!s.walks.visited.includes('street')))return false
  for(const key of Object.keys(shopDefaults())){
    if(key!=='opened'&&key!=='remembered'&&!whole(v[key]))return false
  }
  if(v.opened!==(v.capital>0)||v.regulars>v.served||v.partnerCount+v.ownCount>v.served)return false
  if(Object.hasOwn(v,'fitout')&&(!v.opened||!validFitout(v.fitout,v.capital)))return false
  if(new Set(v.remembered).size!==v.remembered.length||v.remembered.length>v.regulars||
     v.remembered.some(id=>!guests.some(g=>g.id===id)))return false
  if(!validPantry(s)||!v.served&&v.receipts||!!v.served!==!!(v.partnerDay||v.ownDay))return false
  if((v.opened||v.served)&&s.trip?.stage!=='done')return false
  if(v.ownDay&&!v.opened||v.partnerDay&&!s.career.partner)return false
  return ['partner','own'].every(key=>{
    const day=v[key+'Day']
    return !!day===!!v[key+'Count']&&(!day||day>s.trip.noticeDay&&day<=s.day)
  })
}

export const knownDishes=s=>dishes.filter(d=>s.career.recipes.includes(d.key))
export function readiness(s){
  return {
    recipes:knownDishes(s).length,count:rows('careerRule')[0].inviteCount,
    practice:Object.values(s.cooked).reduce((sum,n)=>sum+n,0),min:shopRule.practice
  }
}
const present=(s,own)=>enabled(s)&&!s.talk&&!s.trip.pending&&s.trip.stage==='done'&&s.zone===(own?'street':'town')
export const atOwnShop=s=>s.career.shop.opened&&present(s,true)

// 问话、租约和实际签字都按当前进度核对，不缓存第一次看铺时的条件。
export function leaseStatus(s){
  const x=readiness(s),cash=s.cash,cost=shopRule.openCost
  const missing={
    recipes:Math.max(0,x.count-x.recipes),
    practice:Math.max(0,x.min-x.practice),
    cash:Math.max(0,cost-cash)
  }
  const ready=!s.career.shop.opened&&Object.values(missing).every(n=>n===0)
  const late=s.minute>=bus.lastBack
  const canSign=ready&&!late&&present(s,true)
  return {...x,cash,cost,missing,ready,late,canSign,again:s.career.shop.leaseSeen===true}
}
export const canOpenShop=s=>leaseStatus(s).ready
export function rememberLease(s){
  const v=s.career.shop
  if(v.opened||v.leaseSeen||!present(s,true))return false
  v.leaseSeen=true
  return true
}
export function openShop(s){
  if(!leaseStatus(s).canSign)return false
  const v=s.career.shop
  s.cash-=shopRule.openCost
  v.capital=shopRule.openCost
  v.opened=true
  delete v.leaseSeen
  record(s,ct('shopOpenLog',{cost:v.capital}))
  return true
}

const shift=own=>own?'own':'partner'
export function nextGuest(s,own){
  const v=s.career.shop,shop=shift(own)
  const taken=v[shop+'Day']===s.day?v[shop+'Count']:0
  const guest=guests[(s.day%guests.length+taken+Number(own))%guests.length]
  const name=get('actor',guest.actorId).name
  const favorite=knownDishes(s).find(d=>d.key===guest.dishKey)
  const regular=v.remembered.includes(guest.id)
  const wish=favorite?guest.wish.replaceAll('{dish}',favorite.label):ct(regular?'shopGuestAgain':'shopGuestFree')
  return {guest,name,favorite,regular,wish,taken}
}

export function shiftIssue(s,own,limited=true){
  const v=s.career.shop
  if(!present(s,own)||!(own?v.opened:s.career.partner))return ct('shopAway')
  if(limited&&nextGuest(s,own).taken>=shopRule.servings)return ct('shopClosed')
  // 常客单在报价和上菜时都复核自营店的现有布局。自由营业另按实际座位与做法筛单。
  if(limited&&own&&v.fitout){
    const [problem]=inspect(v.fitout.items).checks
    if(problem)return problem.text
  }
  if(s.minute+shopRule.minutes+(s.energy<dietRule.low?dietRule.extraMinutes:0)>bus.lastBack)
    return ct('shopTime',{last:showTime(bus.lastBack)})
  if(!s.energy||s.energy<workCost(s,shopRule.labor).energy)return ct('shopTired')
  return ''
}

// 摆菜、看客人的请求与试装都不扣料。上桌那一刻才确认本桌的料钱和分成。
export function quoteTable(s,own,key,buy){
  if(typeof own!=='boolean'||typeof buy!=='boolean')return
  const dish=knownDishes(s).find(d=>d.key===key)
  if(!dish)return
  const {guest,name,favorite,regular,taken}=nextGuest(s,own)
  const crop=cropName(dish.cropId),amount=dish.amount,have=s.produce[crop]
  const value=cropCatalog[crop].price*amount
  const matched=favorite?.key===key
  const signature=own&&s.career.studios?.cook?.special===key?shopRule.regularBonus:0
  const price=signature+value+shopRule.serviceFee+(matched?shopRule.favoriteBonus:0)+(regular?shopRule.regularBonus:0)
  const share=own?0:shopRule.partnerFee
  const cost=buy?value+shopRule.markup*amount:0
  const net=price-share-cost
  const minutes=shopRule.minutes+(s.energy<dietRule.low?dietRule.extraMinutes:0)
  const issue=shiftIssue(s,own)||(!buy&&have<amount?ct('shopNeed',{crop,amount:amount-have}):
    s.cash<cost?ct('shopLack',{gap:cost-s.cash}):'')
  return {day:s.day,own,key,buy,guestId:guest.id,name,matched,taken,crop,amount,have,signature,price,share,cost,net,minutes,issue}
}

export function serveTable(s,bill,work){
  if(!bill||bill.issue)return false
  const live=quoteTable(s,bill.own,bill.key,bill.buy)
  if(!live||live.issue||Object.keys(live).some(k=>bill[k]!==live[k]))return false
  const {key,own,cost,share,taken,buy,crop,amount,matched,guestId,name}=live
  const result=assess(s,'cook',key,work)
  if(!result)return false
  const price=live.price+result.delta,net=live.net+result.delta
  const v=s.career.shop,shop=shift(own),cooked=(s.cooked[key]||0)+1
  if(![s.cash+net,v.receipts+price-share,v.purchases+cost,v.served+1,cooked].every(whole)||
     cooked===Number.MAX_SAFE_INTEGER)return false
  if(!labor(s,shopRule.labor))return false
  setMinute(s,s.minute+shopRule.minutes)
  if(!buy)s.produce[crop]-=amount
  s.cooked[key]=cooked
  s.cash+=net
  v[shop+'Day']=s.day
  v[shop+'Count']=taken+1
  v.receipts+=price-share
  v.purchases+=cost
  v.served++
  if(matched){
    v.regulars++
    if(!v.remembered.includes(guestId))v.remembered.push(guestId)
  }
  remember(s,'cook',key,result,net,work?.assist)
  record(s,(result.grade?result.grade+' · ':'')+ct('shopRecord',{
    shop:ct(own?'shopOwn':'shopTogether'),guest:name,dish:dishes.find(d=>d.key===key).label,
    price,share,cost,net
  }))
  return true
}
