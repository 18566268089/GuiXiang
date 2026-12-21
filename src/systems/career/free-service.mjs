import {ingredient,dishByKey,orderById} from '../../data/free-cook.mjs'
import {radish,pumpkin} from '../../data/catalog.mjs'
import {ct} from '../../data/career.mjs'
import {dietRule,labor,setMinute} from '../life/diet.mjs'
import {record} from '../life/life.mjs'
import {canMake,evaluateMeal} from '../cooking/free-cook.mjs'
import {shopRule,shiftIssue} from './shop.mjs'

const crops={radish,pumpkin}
const whole=n=>Number.isSafeInteger(n)&&n>=0
export const freeStock=s=>({...s.career.pantry?.stock})
export const freeIssue=(s,own)=>typeof own==='boolean'?shiftIssue(s,own,false):ct('shopAway')

// 报价只在本次操作中有效。换档、过夜、备货或完成另一桌后，旧报价都不能再用。
const pending=new WeakMap()
function quote(s,own,details){
  const bill=Object.freeze({day:s.day,own,...details})
  if(!bill.issue)pending.set(bill,{owner:s,pantry:s.career.pantry,minute:s.minute,energy:s.energy,served:s.career.shop.served})
  return bill
}
function current(s,bill){
  const q=pending.get(bill)
  return q?.owner===s&&q.pantry===s.career.pantry&&q.minute===s.minute&&q.served===s.career.shop.served&&
    bill.day===s.day&&q.energy===s.energy&&!freeIssue(s,bill.own)
}

// 数量指本次新增的份数。自家菜先移到厨房，只给不足的部分付钱。
export function quoteStock(s,own,quantities,useHome=true){
  const stock=freeStock(s),cart={},home={}
  let issue=freeIssue(s,own),cost=0,count=0
  if(!quantities||typeof quantities!=='object'||Array.isArray(quantities)||typeof useHome!=='boolean')
    issue='请重新选择食材。'
  if(!issue)for(const [id,n] of Object.entries(quantities)){
    if(!Object.hasOwn(ingredient,id)||!whole(n)||!whole((stock[id]??0)+n)){
      issue='请检查食材和份数。'
      break
    }
    if(!n)continue
    const take=useHome&&Object.hasOwn(crops,id)?Math.min(s.produce[crops[id]],n):0
    if(take)home[id]=take
    cart[id]=n
    count+=n
    cost+=(n-take)*ingredient[id].cost
  }
  if(!issue){
    if(!count)issue='先选要备的食材。'
    else if(![count,cost,s.career.shop.purchases+cost].every(whole))issue='这次备货太多了。'
    else if(cost>s.cash)issue=ct('shopLack',{gap:cost-s.cash})
  }
  return quote(s,own,{quantities:Object.freeze(cart),useHome,home:Object.freeze(home),count,cost,issue})
}

export function buyStock(s,bill){
  if(!current(s,bill)||!bill.quantities)return false
  const {own,quantities,useHome,cost,home}=bill
  const live=quoteStock(s,own,quantities,useHome)
  if(live.issue||live.cost!==cost||Object.keys(crops).some(id=>home[id]!==live.home[id]))return false
  const stock=freeStock(s)
  const lines=[]
  for(const [id,n] of Object.entries(quantities)){
    stock[id]=(stock[id]??0)+n
    if(home[id])s.produce[crops[id]]-=home[id]
    lines.push(ingredient[id].label+'×'+n)
  }
  pending.delete(bill)
  s.career.pantry={stock}
  s.cash-=cost
  s.career.shop.purchases+=cost
  record(s,'厨房备货花了 '+cost+' 元 · '+lines.join('、'))
  return true
}

export function quoteOrder(s,own,ticketId){
  const order=Number.isSafeInteger(ticketId)&&orderById[ticketId],dish=dishByKey[order?.dish]
  const minutes=shopRule.minutes+(s.energy<dietRule.low?dietRule.extraMinutes:0)
  const share=own?0:shopRule.partnerFee
  let issue=freeIssue(s,own)
  if(!issue){
    if(!dish)issue='找不到这份点单。'
    else if(!canMake(dish,freeStock(s)))issue=dish.label+'已售罄。'
  }
  return quote(s,own,{ticketId,dish:order?.dish,who:order?.who,minutes,share,issue})
}

// 上桌时按盘中的食材定餐费，开门前付过的采购款只记一次。
export function serveOrder(s,bill,meal){
  if(!current(s,bill)||!bill.ticketId||!Array.isArray(meal?.items))return false
  const {own,ticketId,dish,who,minutes,share}=bill
  const stock=freeStock(s)
  let cost=0
  for(const item of meal.items){
    const id=item?.id
    if(typeof id!=='string'||!Object.hasOwn(ingredient,id)||!whole(stock[id])||!stock[id])return false
    cost+=ingredient[id].cost
    if(--stock[id]===0)delete stock[id]
  }
  const {ok,grade}=evaluateMeal(ticketId,meal)
  if(!ok||!['满意','非常满意','完美'].includes(grade))return false
  const bonus=grade==='完美'?shopRule.favoriteBonus:grade==='非常满意'?shopRule.regularBonus:0
  const price=cost+shopRule.serviceFee+bonus,net=price-share
  const shop=s.career.shop,key=own?'own':'partner'
  const taken=shop[key+'Day']===s.day?shop[key+'Count']:0
  if(![price,net,s.cash+net,shop.receipts+net,shop.served+1,taken+1].every(whole))return false
  if(!labor(s,shopRule.labor))return false
  setMinute(s,s.minute+shopRule.minutes)
  pending.delete(bill)
  s.career.pantry={stock}
  s.cash+=net
  shop.receipts+=net
  shop.served++
  shop[key+'Day']=s.day
  shop[key+'Count']=taken+1
  record(s,ct(own?'shopOwn':'shopTogether')+'第 '+(taken+1)+' 桌 · '+who+'点了'+dishByKey[dish].label+
    '，'+grade+'。餐费 '+price+' 元，分成 '+share+' 元，到账 '+net+' 元。')
  return {grade,price,share,net,cost,bonus,minutes,dish,who}
}
