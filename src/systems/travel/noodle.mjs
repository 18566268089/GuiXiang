import {actorName} from '../../data/actors.mjs'
import {enabled,foodInfo,canEat,consume,mealText} from '../life/diet.mjs'
import {record} from '../life/life.mjs'
import {tripAction} from './trip.mjs'

export const bowls=Object.freeze(['noodles','eggNoodles'])
export const diningDefaults=()=>({orders:0,last:'',sharedDay:0})

export function loadDining(s){
  if(!Object.hasOwn(s,'dining'))s.dining=diningDefaults()
  const d=s.dining
  if(!d||!Number.isSafeInteger(d.orders)||d.orders<0)return false
  if(!Number.isSafeInteger(d.sharedDay)||d.sharedDay<0||d.sharedDay>s.day)return false
  if(!d.orders)return d.last===''&&!d.sharedDay
  return s.trip?.stage==='done'&&bowls.includes(d.last)&&(!d.sharedDay||d.sharedDay>s.trip.noticeDay)
}

// 首次进镇仍走取件、写地址和后厨的原剧情。点亮窗灯后才开桌。
export const canDine=s=>s.zone==='town'&&s.trip.stage==='done'&&enabled(s)&&!s.talk&&!s.trip.pending
export function chatAtShop(s){
  if(!canDine(s))return false
  tripAction(s,'noodles')
  return Boolean(s.talk)
}

// 菜单与上桌都只是报价。第一次同桌试汤由陈川请客，此后只结自己的面钱。
export function orderBowl(s,key,social=false){
  if(!canDine(s)||!bowls.includes(key)||typeof social!=='boolean')return
  const {orders,sharedDay}=s.dining
  const taste=social&&!sharedDay
  const price=taste?0:foodInfo(key).price
  const reason=social&&sharedDay===s.day?mealText('noodleTomorrow'):
    price>s.cash?mealText('noodleShort',{cost:price-s.cash}):social?'':canEat(s,key)
  return {day:s.day,orders,key,social,taste,price,reason}
}

export function finishBowl(s,bill){
  if(!bill||bill.reason||bill.day!==s.day||bill.orders!==s.dining.orders)return false
  const fresh=orderBowl(s,bill.key,bill.social)
  if(!fresh||fresh.reason||fresh.price!==bill.price||!Number.isSafeInteger(fresh.orders+1)||!Number.isSafeInteger(s.spent+fresh.price))return false
  const {key,social,taste,price}=fresh
  if(!consume(s,key,{social}))return false
  s.cash-=price
  s.spent+=price
  s.dining.orders++
  s.dining.last=key
  if(social)s.dining.sharedDay=s.day
  record(s,mealText(taste?'noodleLogTaste':social?'noodleLogShare':'noodleLog',{
    chef:actorName('noodles'),dish:foodInfo(key).name,price
  }))
  return true
}
