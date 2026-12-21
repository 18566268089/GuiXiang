import {feedback} from '../../data/feedback.mjs'
import {gaveTeacher} from '../career/gifts.mjs'
import {pace} from '../../data/data.mjs'
import {setMinute,consume,foodInfo,mealText} from '../life/diet.mjs'
import {recipeById,available,cookTime} from '../cooking/recipes.mjs'
import {cropCatalog as crops,farmRule,choy} from '../../data/catalog.mjs'
import {record} from '../life/life.mjs'

export function useItem(s,mode,n,i){
  if(s.talk||s.trip.pending||s.phase!=='free')return
  if(mode==='stake'){
    const p=s.plots[i]
    if(s.zone!=='farm'||s.bamboo<farmRule.stakeCost||!p||p.stage!=='growing'||p.stake)return
    s.bamboo-=farmRule.stakeCost;p.stake=true
    return feedback('addStake',{amount:farmRule.stakeBonus===1?'一':farmRule.stakeBonus})
  }
  if(mode==='meal')return cookMeal(s,n)
  if(!Object.hasOwn(crops,n))return
  if(mode==='seed'&&s.seeds[n]>0){s.seed=n;return feedback('nextSeed',{crop:n})}
  if(mode==='unpack'&&s.zone==='farm'&&s.crate[n]>0){s.crate[n]--;s.produce[n]++;return feedback('unpack',{crop:n})}
  if(!s.produce[n])return
  if(mode==='pack'&&s.zone==='farm'){s.crate[n]++;s.produce[n]--;return feedback('pack',{crop:n})}
  if(mode==='gift'&&s.zone==='center'&&s.met&&s.giftDay!==s.day){
    record(s,feedback('giftJournal',{crop:n}))
    s.produce[n]--;s.giftDay=s.day;s.lastGift=n;s.replied=false;s.talk='gift';s.line=0
    return feedback('gift',{crop:n})+gaveTeacher(s)
  }
}

// 只在成菜确认时结算。qty 为零表示趁热吃，正数表示全部打包。
export function cookMeal(s,id,qty=0){
  if(s.phase!=='free'||available(s,id,qty))return
  const recipe=recipeById(id),portions=qty||1
  if(id===choy)s.trip.fried=true
  for(const [ingredient,amount] of Object.entries(recipe.needs))s.produce[ingredient]-=amount*portions
  s.cooked[id]=(s.cooked[id]||0)+1
  setMinute(s,Math.min(pace.dayEnd,s.minute+cookTime(portions)))
  if(qty){
    s.food[id]=(s.food[id]||0)+qty
    const details={qty,dish:foodInfo(id).name}
    record(s,mealText('boxLog',details))
    return mealText('packed',details)
  }
  consume(s,id)
  record(s,recipe.learnable?mealText('eatLog',{dish:recipe.label}):feedback('mealJournal',{crop:id}))
  return feedback('ate',{dish:recipe.label})
}
