import {rows,get,byKey} from '../../data/tables.mjs'
import {cropName} from '../../data/catalog.mjs'
import {opening,pace} from '../../data/data.mjs'
import {bus} from '../../data/travel.mjs'
import {isTown} from '../../data/maps.mjs'
import {actorName} from '../../data/actors.mjs'
import {record,dateOf} from './life.mjs'
import {gaveTeacher} from '../career/gifts.mjs'

export const [dietRule]=rows('dietRule')
export const foragePoint=get('mapPoint',dietRule.foragePointId).key
const bands=[...rows('satietyBand')].sort((a,b)=>b.min-a.min)
const foods=new Map()
for(const item of rows('mealFood')){
  const recipe=item.recipeId===null?null:get('recipe',item.recipeId)
  const key=recipe?cropName(recipe.cropId):item.key
  const name=recipe?recipe.label.replaceAll('{主料}',key):item.name
  foods.set(key,Object.freeze({...item,name,art:get('iconTile',item.iconId).key}))
}
for(const item of rows('careerDish')){
  foods.set(item.key,Object.freeze({...item,dishId:item.id,name:item.label,art:get('iconTile',item.iconId).key}))
}
const homeMeal=food=>food?.recipeId||food?.dishId
export const foodInfo=key=>foods.get(key)
export const mealText=(key,values={})=>byKey('mealText',key).text.replace(/\{(\w+)\}/g,(token,k)=>Object.hasOwn(values,k)?String(values[k]):token)
export const enabled=s=>s.phase==='free'&&s.day>=2
export const fullness=s=>Math.floor(s.satiety)
export const band=s=>bands.find(b=>s.satiety>=b.min)
export const dietDefaults=()=>({
  satiety:dietRule.start,workRemainder:0,food:{},cooked:{},foragedDay:0,spent:0,sales:0,
  hungerHintDay:0,lowHintDay:0,feastDay:0,sharedBoxDay:0
})

// 以走过的整分钟为准。保留不足一点的消耗，切区、存档或不同帧率都不会重算。
function drain(s,amount){
  s.satiety=Math.max(0,Math.round((s.satiety-amount)*1e6)/1e6)
}
export function setMinute(s,minute){
  if(enabled(s)){
    const elapsed=Math.max(0,Math.floor(minute)-Math.floor(s.minute))
    if(elapsed)drain(s,elapsed*dietRule.hourly/60)
  }
  s.minute=minute
  s.night=minute>=pace.dusk
}
export function overnight(s){
  const status=band(s)
  s.energy=Math.round(opening.energy*status.recovery/100)
  if(status.key==='empty')s.mood=Math.max(0,s.mood-dietRule.hungryMood)
  else s.mood=Math.min(opening.maxMood,s.mood+opening.recovery)
  drain(s,dietRule.night)
  return status.key==='empty'?mealText('nightEmpty'):''
}
export function workCost(s,base){
  // 精力仍存整数，万分位余量带到下一次劳动，避免每次取整吃掉饱足加成。
  const units=Math.round(base*dietRule.workScale*band(s).cost)+s.workRemainder
  return {energy:Math.floor(units/10000),remainder:units%10000}
}
export function labor(s,base){
  const {energy,remainder}=workCost(s,base)
  if(s.energy<=0)return false
  if(s.energy<dietRule.low)setMinute(s,Math.min(dayLimit(s),s.minute+dietRule.extraMinutes))
  const cost=Math.min(s.energy,energy)
  s.energy-=cost
  s.workRemainder=remainder
  drain(s,cost/dietRule.perWork)
  return true
}
function dayLimit(s){return isTown(s.zone)?bus.lastBack:pace.dayEnd}
export function stateHint(s){
  if(!enabled(s)||s.talk||s.trip.pending)return
  if(s.hungerHintDay!==s.day&&['hungry','empty'].includes(band(s).key)){
    s.hungerHintDay=s.day
    return mealText('hungryHint')
  }
  if(s.lowHintDay!==s.day&&s.energy<dietRule.low){
    s.lowHintDay=s.day
    return mealText(s.energy?'tiredHint':'noEnergy')
  }
}
export function restReason(s){
  if(!enabled(s)||s.talk||s.trip.pending)return mealText('busyMeal')
  if(s.energy>=opening.energy)return mealText('restFull')
  if(s.minute+dietRule.restMinutes>dayLimit(s))return mealText(isTown(s.zone)?'lastBus':'tooLate')
  return ''
}
export function rest(s){
  if(restReason(s))return
  const energy=Math.min(opening.energy-s.energy,dietRule.restEnergy)
  setMinute(s,s.minute+dietRule.restMinutes)
  s.energy+=energy
  return mealText('restDone',{minutes:dietRule.restMinutes,energy})
}
export function canEat(s,key){
  if(!enabled(s)||s.talk||s.trip.pending||!foods.has(key))return mealText('busyMeal')
  return band(s).key==='full'?mealText('tooFull'):''
}
export function consume(s,key,{social=false}={}){
  const food=foodInfo(key)
  if(!food||!enabled(s)||s.talk||s.trip.pending||(!social&&canEat(s,key)))return false
  // 吃饱后仍可陪人吃饭，只享受同桌的好心情。
  if(band(s).key!=='full'){
    s.satiety=Math.min(100,s.satiety+food.fullness)
    s.energy=Math.min(opening.energy,s.energy+food.energy)
  }
  s.mood=Math.min(opening.maxMood,s.mood+food.mood)
  if(homeMeal(food)||food.price||social)s.lastMeal=s.day
  return true
}
export const mealResult=(s,key)=>mealText('ateMeal',{dish:foodInfo(key).name,value:fullness(s),energy:s.energy})
export function eatCarried(s,key){
  if(!Object.hasOwn(s.food,key)||s.food[key]<=0||!consume(s,key))return
  if(!--s.food[key])delete s.food[key]
  record(s,mealText('eatLog',{dish:foodInfo(key).name}))
  return mealResult(s,key)
}
export function lunchChoices(s){
  if(!enabled(s)||s.zone!=='center'||!s.met||s.sharedBoxDay===s.day||s.talk||s.trip.pending)return []
  return Object.keys(s.food).filter(key=>s.food[key]&&homeMeal(foodInfo(key)))
}
export function shareLunch(s,key){
  if(!lunchChoices(s).includes(key)||!consume(s,key,{social:true}))return
  const teacher=actorName('teacher'),first=!s.sharedBoxDay
  s.sharedBoxDay=s.day
  if(!--s.food[key])delete s.food[key]
  record(s,mealText('sharedBox',{teacher,dish:foodInfo(key).name}))
  return mealText(first?'shareFirst':'shareLater',{teacher})+gaveTeacher(s)
}
export function fairTable(s){
  return enabled(s)&&s.zone==='farm'&&s.trip.chiefPhone&&s.feastDay!==s.day&&!s.talk&&!s.trip.pending&&dateOf(s).fair
}
export function joinFair(s){
  const festival=fairTable(s)
  if(!festival||!consume(s,'feast',{social:true}))return
  s.feastDay=s.day
  record(s,mealText('sharedFair',{festival}))
  return mealText('fairThanks')
}
export function forage(s){
  if(!enabled(s)||s.zone!=='hill'||s.foragedDay===s.day||s.talk||s.trip.pending)return
  s.foragedDay=s.day
  s.food.berry=(s.food.berry||0)+dietRule.berries
  return {message:mealText('gotBerry',{count:dietRule.berries}),animation:'gather',sound:'wood'}
}
