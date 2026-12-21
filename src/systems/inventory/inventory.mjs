import {recipes} from '../cooking/recipes.mjs'
import {cropCatalog as crops,farmRule,choy} from '../../data/catalog.mjs'
import {record,reflect} from '../life/life.mjs'

export function useItem(s,mode,n,i){
  if(s.talk||s.trip.pending||s.phase!=='free')return
  if(mode==='stake'){
    const p=s.plots[i]
    if(s.zone!=='farm'||s.bamboo<farmRule.stakeCost||!p||p.stage!=='growing'||p.stake)return
    s.bamboo-=farmRule.stakeCost;p.stake=true
    return '搭好了竹架，收成会多'+(farmRule.stakeBonus===1?'一':farmRule.stakeBonus)+'份。'
  }
  if(!Object.hasOwn(crops,n))return
  if(mode==='seed'&&s.seeds[n]>0){s.seed=n;return '下一垄种'+n}
  if(mode==='unpack'&&s.zone==='farm'&&s.crate[n]>0){s.crate[n]--;s.produce[n]++;return '拿回一份'+n}
  if(!s.produce[n])return
  if(mode==='pack'&&s.zone==='farm'){s.crate[n]++;s.produce[n]--;return '装进一份'+n}
  if(mode==='gift'&&s.zone==='center'&&s.met&&s.giftDay!==s.day){
    record(s,'送了一份自家种的'+n+'给许老师。')
    s.produce[n]--;s.giftDay=s.day;s.lastGift=n;s.replied=false;s.talk='gift';s.line=0;return '送出一份'+n
  }
  if(mode==='meal'&&s.zone==='room'&&s.lastMeal!==s.day){
    const recipe=recipes.find(r=>r.id===n)
    if(!recipe)return
    if(n===choy)s.trip.fried=true
    s.produce[n]--;s.lastMeal=s.day
    reflect(s,'meal','用自家的'+n+'做了一顿饭。')
    return '吃了一碗'+recipe.label+'，浑身都暖了。'
  }
}
