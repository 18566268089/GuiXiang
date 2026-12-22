import {validStudios} from './workmanship.mjs'
import {careerRule,careerDishes,ct} from '../../data/career.mjs'
import {record} from '../life/life.mjs'
import {scenes} from '../../world/geography.mjs'
import {shopDefaults,validShop} from './shop.mjs'
import {expandFitout} from './fitout-state.mjs'
import {validCraft} from './craft.mjs'

export function careerDefaults(){
  return {
    gifts:0,lastGiftDay:0,recipes:[],invited:false,leaveFirst:false,partner:false,
    kettle:'none',apprentice:false,plans:[],made:{},craftCost:0,craftSales:0,shop:shopDefaults(),stakeHarvest:false
  }
}
const dishScenes={cookXu:'xuDish',cookChen:'chenDish',cookBook:'bookDish',cookHome:'homeDish'}
const location={
  cookXu:'center',cookChen:'town',cookBook:'school',cookHome:'room',cookInvite:'town',cookAgain:'town',
  mendAsk:'farm',mendPay:'street',mendTeach:'street',mendAgain:'street',mendReturn:'farm'
}
const learned=(s,key)=>s.career.recipes.includes(key)
const enough=s=>s.career.recipes.length>=careerRule.inviteCount
const mended=c=>['fixed','returned'].includes(c.kettle)
const booth=scenes.town.points.find(p=>p.id==='noodles')
const near=s=>s.zone==='town'&&Math.hypot(s.pos.x-booth.x,s.pos.y-booth.y)<=careerRule.inviteRadius

// 每段剧情同时约束进入和读档。条件不依赖打开面板、过场回调或临时 UI 状态。
function eligible(s,key){
  const c=s.career
  if(s.phase!=='free'||s.zone!==location[key]||s.trip.pending)return false
  if(key==='cookXu')return s.met&&c.gifts>=careerRule.giftCount&&!learned(s,'xuDish')
  if(s.trip.stage!=='done')return false
  switch(key){
    case 'cookChen':return s.dining.sharedDay>0&&!learned(s,'chenDish')
    case 'cookBook':return s.walks.seen.includes('books')&&!learned(s,'bookDish')
    case 'cookHome':return !learned(s,'homeDish')
    case 'cookInvite':return enough(s)&&!c.invited&&!c.leaveFirst
    case 'cookAgain':return c.invited&&!c.partner
    case 'mendAsk':return s.trip.kettle&&c.kettle==='none'
    case 'mendReturn':return c.kettle==='fixed'
    case 'mendPay':return s.walks.seen.includes('hardware')&&c.kettle==='leak'
    case 'mendTeach':case 'mendAgain':return mended(c)&&!c.apprentice
    default:return false
  }
}
export function beginCareer(s,key){
  if(s.talk||!eligible(s,key))return false
  s.talk=key;s.line=0
  return true
}
export function loadCareer(s){
  if(!Object.hasOwn(s,'career')){
    const dates=[...new Set([s.giftDay,s.sharedBoxDay].filter(Boolean))]
    s.career={...careerDefaults(),gifts:dates.length,lastGiftDay:Math.max(0,...dates)}
  }
  const c=s.career
  if(!c||!Array.isArray(c.recipes)||new Set(c.recipes).size!==c.recipes.length||
    c.recipes.some(key=>!careerDishes.some(d=>d.key===key)))return false
  if(!['invited','partner','leaveFirst','stakeHarvest'].every(k=>typeof c[k]==='boolean')||
    !Number.isSafeInteger(c.lastGiftDay)||!Number.isSafeInteger(c.gifts)||c.gifts<0||
    c.gifts>c.lastGiftDay||c.lastGiftDay>s.day||!!c.lastGiftDay!==!!c.gifts)return false
  if(!['none','leak','fixed','returned'].includes(c.kettle)||!validCraft(c)||!validShop(s)||!validStudios(s))return false
  expandFitout(c.shop)
  if(![c.craftSales,c.craftCost].every(n=>Number.isSafeInteger(n)&&n>=0))return false
  if(c.craftSales&&!c.made.basket||c.craftCost&&!mended(c))return false
  if(c.apprentice&&!mended(c)||c.partner&&!c.invited||c.invited&&c.leaveFirst||
     c.invited&&!c.recipes.length||c.kettle!=='none'&&!s.trip.kettle)return false
  if(s.trip.stage!=='done'&&(c.kettle!=='none'||c.invited||c.recipes.some(key=>key!=='xuDish')))return false
  return !Object.hasOwn(location,s.talk)||eligible(s,s.talk)
}
export function approachNoodles(s){
  const c=s.career
  if(c.leaveFirst&&!near(s))c.leaveFirst=false
  if(s.talk||s.zone!=='town'||s.trip.stage!=='done'||!near(s))return false
  return beginCareer(s,'cookChen')||beginCareer(s,'cookInvite')
}
export function careerVisit(s,id){
  const c=s.career
  if(id==='books')beginCareer(s,'cookBook')
  if(id==='hardware'){
    if(c.apprentice)return {open:'bench'}
    if(!beginCareer(s,'mendPay'))beginCareer(s,'mendAgain')
  }
  if(['seedThanks','chiefCall','farmer'].includes(id)){
    if(!beginCareer(s,'mendAsk'))beginCareer(s,'mendReturn')
  }
  if(id==='gift')beginCareer(s,'cookXu')
}
export function finishCareer(s,name,choice){
  const c=s.career
  function note(key,params){
    const text=ct(key,params)
    record(s,text)
    return text
  }
  if(Object.hasOwn(dishScenes,name)){
    const key=dishScenes[name]
    if(learned(s,key))return
    c.recipes.push(key)
    if(enough(s)&&!c.invited)c.leaveFirst=near(s)
    const line=note('noteGet',{dish:careerDishes.find(d=>d.key===key).label})
    if(key==='xuDish'){
      s.food[key]=(s.food[key]||0)+1
      return line+' · '+ct('noteFood')
    }
    return line
  }
  switch(name){
    case 'cookInvite':case 'cookAgain':
      c.invited=true;c.partner=choice===0
      return note(c.partner?'noteJoin':'noteWait')
    case 'mendAsk':c.kettle='leak';return note('noteTake')
    case 'mendReturn':c.kettle='returned';return note('noteReturned')
    case 'mendPay':{
      if(choice!==0)return
      const fee=careerRule.repairFee
      if(s.cash<fee)return ct('noteShort',{gap:fee-s.cash})
      s.cash-=fee;c.craftCost+=fee;c.kettle='fixed'
      beginCareer(s,'mendTeach')
      return note('notePaid',{fee})
    }
    case 'mendTeach':case 'mendAgain':
      if(choice!==0)return note('noteLater')
      c.apprentice=true
      return {open:'bench'}
  }
}
