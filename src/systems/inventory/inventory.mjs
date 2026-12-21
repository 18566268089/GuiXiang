import {feedback} from '../../data/feedback.mjs'
import {recipes,available} from '../cooking/recipes.mjs'
import {cropCatalog as crops,farmRule,choy} from '../../data/catalog.mjs'
import {record,reflect} from '../life/life.mjs'

export function useItem(s,mode,n,i){
  if(s.talk||s.trip.pending||s.phase!=='free')return
  if(mode==='stake'){
    const p=s.plots[i]
    if(s.zone!=='farm'||s.bamboo<farmRule.stakeCost||!p||p.stage!=='growing'||p.stake)return
    s.bamboo-=farmRule.stakeCost;p.stake=true
    return feedback('addStake',{amount:farmRule.stakeBonus===1?'一':farmRule.stakeBonus})
  }
  if(!Object.hasOwn(crops,n))return
  if(mode==='seed'&&s.seeds[n]>0){s.seed=n;return feedback('nextSeed',{crop:n})}
  if(mode==='unpack'&&s.zone==='farm'&&s.crate[n]>0){s.crate[n]--;s.produce[n]++;return feedback('unpack',{crop:n})}
  if(!s.produce[n])return
  if(mode==='pack'&&s.zone==='farm'){s.crate[n]++;s.produce[n]--;return feedback('pack',{crop:n})}
  if(mode==='gift'&&s.zone==='center'&&s.met&&s.giftDay!==s.day){
    record(s,feedback('giftJournal',{crop:n}))
    s.produce[n]--;s.giftDay=s.day;s.lastGift=n;s.replied=false;s.talk='gift';s.line=0;return feedback('gift',{crop:n})
  }
  if(mode==='meal'&&s.zone==='room'&&s.lastMeal!==s.day){
    const recipe=recipes.find(r=>r.id===n)
    if(!recipe||available(s,n))return
    if(n===choy)s.trip.fried=true
    for(const [ingredient,amount] of Object.entries(recipe.needs))s.produce[ingredient]-=amount
    s.lastMeal=s.day
    reflect(s,'meal',feedback('mealJournal',{crop:n}))
    return feedback('ate',{dish:recipe.label})
  }
}
