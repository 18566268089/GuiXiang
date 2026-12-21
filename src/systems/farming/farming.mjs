import {feedback} from '../../data/feedback.mjs'
import {careerRule,ct} from '../../data/career.mjs'
import {cropCatalog as crops,lessonCrop,farmRule,basket} from '../../data/catalog.mjs'
import {lifeEvents} from '../../data/goals.mjs'
import {opening} from '../../data/data.mjs'
import {labor,enabled,mealText} from '../life/diet.mjs'
import {record,reflect} from '../life/life.mjs'

export const emptyPlot=()=>({stage:'wild',crop:null,age:0,wet:false,stake:false})
export const full=b=>Object.values(b).reduce((a,v)=>a+v,0)
export const quote=b=>Object.keys(crops).reduce((a,n)=>a+b[n]*crops[n].price,0)
export const nextJob=p=>({wild:feedback('till'),dug:feedback('sow'),growing:p.wet?feedback('inspect'):feedback('water'),ripe:feedback('harvest')})[p.stage]

function say(s,key){s.talk=key;s.line=0}

export function settleFarm(s){
  for(const p of s.plots){
    if(p.stage!=='growing'||!p.wet)continue
    p.wet=false
    if(++p.age>=crops[p.crop].nights)p.stage='ripe'
  }
  s.paid=quote(s.crate)
  if(full(s.crate)){
    s.trip.sale={day:s.day,goods:{...s.crate}}
    s.trip.saleAmount=s.paid
    s.trip.readSale=false
  }
  s.cash+=s.paid;s.sales+=s.paid;s.crate=basket()
  if(s.paid)record(s,feedback('saleJournal',{cash:s.paid}))
  const ripe=s.plots.filter(p=>p.stage==='ripe').length
  return [s.paid?feedback('income',{cash:s.paid}):'',ripe?feedback('ripe',{count:ripe}):feedback('morning')].filter(Boolean).join('  ·  ')
}
function work(s,event){
  if(!enabled(s)){reflect(s,event);return true}
  const effect=lifeEvents[event]
  const saving=event==='water'&&s.career.made.grip?careerRule.gripPercent:0
  if(!labor(s,-effect.energy*(100-saving)/100))return false
  s.mood=Math.max(0,Math.min(opening.maxMood,s.mood+effect.mood))
  return true
}
export function farm(s,i){
  const tired=()=>({message:mealText('noEnergy')})
  const p=s.plots[i],lesson=s.phase==='lesson'
  if(s.talk||s.trip.pending||s.zone!=='farm'||(!lesson&&s.phase!=='free')||!p)return {}
  if(lesson&&i!==0)return {message:feedback('chiefPlot')}
  if(p.stage==='wild'){
    if(!work(s,'hoe'))return tired()
    p.stage='dug'
    if(lesson)say(s,'seed')
    return {message:feedback('dug'),sound:'hoe',animation:'hoe'}
  }
  if(p.stage==='dug'){
    const n=lesson?lessonCrop:s.seed
    if(!s.seeds[n])return {open:'seeds'}
    if(!work(s,'sow'))return tired()
    s.seeds[n]--;p.stage='growing';p.crop=n
    record(s,feedback('plantJournal',{plot:i+1,crop:n}))
    if(lesson)say(s,'water')
    const teach=!lesson&&s.seedShop.orders&&!s.career.stakeHarvest&&s.bamboo>=farmRule.stakeCost&&!s.plots.some(x=>x.stake)
    return {message:feedback('planted',{crop:n})+(teach?' · '+ct('noteSow',{cost:farmRule.stakeCost}):''),sound:'letter',animation:'sow'}
  }
  if(p.stage==='growing'){
    if(p.wet)return {message:feedback('wet',{crop:p.crop,days:crops[p.crop].nights-p.age})+(p.stake?' · '+feedback('stakeReady'):'')}
    if(!work(s,'water'))return tired()
    p.wet=true
    if(lesson)say(s,'taught')
    return {message:feedback('watered'),sound:'water',animation:'water'}
  }
  const n=p.crop,amount=crops[n].yield+(p.stake?farmRule.stakeBonus:0),staked=p.stake
  if(!work(s,'harvest'))return tired()
  s.produce[n]+=amount;s.seeds[n]+=farmRule.seedReturn;Object.assign(p,emptyPlot())
  const saved=farmRule.seedReturn
  record(s,feedback('harvestJournal',{amount,crop:n})+(saved?feedback('saveJournal',{count:saved===1?'一':saved}):'。'))
  if(++s.harvests===1)say(s,'first')
  let extra=''
  if(staked&&!s.career.stakeHarvest){
    s.career.stakeHarvest=true
    extra=ct('notePrize',{amount:farmRule.stakeBonus})
    record(s,extra)
  }
  return {message:feedback('picked',{crop:n,amount})+(saved?'  ·  '+feedback('saved',{count:saved}):'')+(extra?' · '+extra:''),sound:'harvest',animation:'harvest',crop:n}
}
