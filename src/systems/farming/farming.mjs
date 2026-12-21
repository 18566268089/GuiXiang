import {cropCatalog as crops,lessonCrop,farmRule,basket} from '../../data/catalog.mjs'
import {record,reflect} from '../life/life.mjs'

export const emptyPlot=()=>({stage:'wild',crop:null,age:0,wet:false,stake:false})
export const full=b=>Object.values(b).reduce((a,v)=>a+v,0)
export const quote=b=>Object.keys(crops).reduce((a,n)=>a+b[n]*crops[n].price,0)
export const nextJob=p=>({wild:'翻土',dug:'播种',growing:p.wet?'查看':'浇水',ripe:'收获'})[p.stage]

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
  if(s.paid)record(s,'清早收到了竹筐里的菜钱，共 '+s.paid+' 元。')
  const ripe=s.plots.filter(p=>p.stage==='ripe').length
  return [s.paid?'昨晚卖菜收入 '+s.paid+' 元':'',ripe?ripe+' 垄菜可以收了':'新的一天，去田边走走吧。'].filter(Boolean).join('  ·  ')
}
export function farm(s,i){
  const p=s.plots[i],lesson=s.phase==='lesson'
  if(s.talk||s.zone!=='farm'||(!lesson&&s.phase!=='free')||!p)return {}
  if(lesson&&i!==0)return {message:'村长指了指左上角那一垄。'}
  if(p.stage==='wild'){
    p.stage='dug'
    reflect(s,'hoe')
    if(lesson)say(s,'seed')
    return {message:'土翻松了',sound:'hoe',animation:'hoe'}
  }
  if(p.stage==='dug'){
    const n=lesson?lessonCrop:s.seed
    if(!s.seeds[n])return {open:'seeds'}
    s.seeds[n]--;p.stage='growing';p.crop=n
    reflect(s,'sow','在第 '+(i+1)+' 垄种下了'+n+'。')
    if(lesson)say(s,'water')
    return {message:n+'种子入土了',sound:'letter',animation:'sow'}
  }
  if(p.stage==='growing'){
    if(p.wet)return {message:p.crop+' · 已浇水，还要 '+(crops[p.crop].nights-p.age)+' 晚'+(p.stake?' · 已搭架':'')}
    p.wet=true
    reflect(s,'water')
    if(lesson)say(s,'taught')
    return {message:'泥土浸透了',sound:'water',animation:'water'}
  }
  const n=p.crop,amount=crops[n].yield+(p.stake?farmRule.stakeBonus:0)
  s.produce[n]+=amount;s.seeds[n]+=farmRule.seedReturn;Object.assign(p,emptyPlot())
  const saved=farmRule.seedReturn
  reflect(s,'harvest','收了 '+amount+' 份'+n+(saved?'，留了'+(saved===1?'一':saved)+'份种子。':'。'))
  if(++s.harvests===1)say(s,'first')
  return {message:n+' +'+amount+(saved?'  ·  留种 +'+saved:''),sound:'harvest',animation:'harvest',crop:n}
}
