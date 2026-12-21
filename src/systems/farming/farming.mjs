import {feedback} from '../../data/feedback.mjs'
import {cropCatalog as crops,lessonCrop,farmRule,basket} from '../../data/catalog.mjs'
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
  s.cash+=s.paid;s.crate=basket()
  if(s.paid)record(s,feedback('saleJournal',{cash:s.paid}))
  const ripe=s.plots.filter(p=>p.stage==='ripe').length
  return [s.paid?feedback('income',{cash:s.paid}):'',ripe?feedback('ripe',{count:ripe}):feedback('morning')].filter(Boolean).join('  ·  ')
}
export function farm(s,i){
  const p=s.plots[i],lesson=s.phase==='lesson'
  if(s.talk||s.zone!=='farm'||(!lesson&&s.phase!=='free')||!p)return {}
  if(lesson&&i!==0)return {message:feedback('chiefPlot')}
  if(p.stage==='wild'){
    p.stage='dug'
    reflect(s,'hoe')
    if(lesson)say(s,'seed')
    return {message:feedback('dug'),sound:'hoe',animation:'hoe'}
  }
  if(p.stage==='dug'){
    const n=lesson?lessonCrop:s.seed
    if(!s.seeds[n])return {open:'seeds'}
    s.seeds[n]--;p.stage='growing';p.crop=n
    reflect(s,'sow',feedback('plantJournal',{plot:i+1,crop:n}))
    if(lesson)say(s,'water')
    return {message:feedback('planted',{crop:n}),sound:'letter',animation:'sow'}
  }
  if(p.stage==='growing'){
    if(p.wet)return {message:feedback('wet',{crop:p.crop,days:crops[p.crop].nights-p.age})+(p.stake?' · '+feedback('stakeReady'):'')}
    p.wet=true
    reflect(s,'water')
    if(lesson)say(s,'taught')
    return {message:feedback('watered'),sound:'water',animation:'water'}
  }
  const n=p.crop,amount=crops[n].yield+(p.stake?farmRule.stakeBonus:0)
  s.produce[n]+=amount;s.seeds[n]+=farmRule.seedReturn;Object.assign(p,emptyPlot())
  const saved=farmRule.seedReturn
  reflect(s,'harvest',feedback('harvestJournal',{amount,crop:n})+(saved?feedback('saveJournal',{count:saved===1?'一':saved}):'。'))
  if(++s.harvests===1)say(s,'first')
  return {message:feedback('picked',{crop:n,amount})+(saved?'  ·  '+feedback('saved',{count:saved}):''),sound:'harvest',animation:'harvest',crop:n}
}
