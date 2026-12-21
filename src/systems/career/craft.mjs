import {assess,remember} from './workmanship.mjs'
import {rows} from '../../data/tables.mjs'
import {ct} from '../../data/career.mjs'
import {bus} from '../../data/travel.mjs'
import {setMinute} from '../life/diet.mjs'
import {record} from '../life/life.mjs'

export const blueprints=rows('blueprint')
export const lessonPlan=blueprints.find(plan=>plan.lesson)
const byKey=new Map(blueprints.map(plan=>[plan.key,plan]))
const receipts=new WeakMap()

export function validCraft(c){
  if(typeof c?.apprentice!=='boolean'||!Array.isArray(c.plans)||!c.made||
    typeof c.made!=='object'||Array.isArray(c.made))return false
  const {plans,made}=c
  if(new Set(plans).size!==plans.length||plans.some(key=>!byKey.has(key)))return false
  if(plans.length&&(!c.apprentice||made[lessonPlan.key]!==1))return false
  return Object.entries(made).every(([key,count])=>plans.includes(key)&&
    Number.isSafeInteger(count)&&count>0&&(key==='basket'||count===1))
}

function check(s,plan,study){
  const c=s.career
  if(!plan||typeof study!=='boolean'||!c?.apprentice||s.phase!=='free'||s.zone!=='street'||s.talk||
    s.trip?.stage!=='done'||s.trip.pending)return ct('benchInvalid')
  if(!plan.lesson&&!c.made[lessonPlan.key])return ct('benchNeed')
  const learned=c.plans.includes(plan.key)
  if(study){
    if(learned||plan.lesson)return ct('benchInvalid')
  }else{
    if(!plan.lesson&&!learned)return ct('benchNeed')
    if(c.made[plan.key]&&plan.key!=='basket')return ct('benchInvalid')
    if(!Number.isSafeInteger((c.made[plan.key]||0)+1)||
      !Number.isSafeInteger(s.cash-plan.cost+plan.pay))return ct('benchInvalid')
  }
  const gap=(study?plan.fee:plan.cost)-s.cash
  if(gap>0)return ct('benchShort',{gap})
  if(!Number.isSafeInteger(c.craftCost+(study?plan.fee:plan.cost))||
     !Number.isSafeInteger(c.craftSales+(study?0:plan.pay)))return ct('benchInvalid')
  if(s.minute>=bus.lastBack||!study&&s.minute+plan.minutes>bus.lastBack)return ct('benchTime')
  return ''
}

// 学费只在学图纸时收，材料只在成品交付时结算。中途收起工作台不扣材料。
export function quoteCraft(s,key,study=false){
  const plan=byKey.get(key)
  const receipt=Object.freeze({plan,study,reason:check(s,plan,study)})
  if(!receipt.reason)receipts.set(receipt,{owner:s,day:s.day,minute:s.minute,cash:s.cash})
  return receipt
}

export function finishCraft(s,receipt,work){
  const quote=receipts.get(receipt)
  if(!quote||quote.owner!==s)return false
  receipts.delete(receipt)
  const {plan,study}=receipt
  if(quote.day!==s.day||quote.minute!==s.minute||quote.cash!==s.cash||check(s,plan,study))return false
  const c=s.career,{key}=plan
  const result=assess(s,'craft',key,work)
  if(!result||study&&work)return false
  const cost=plan.cost+result.fee,pay=plan.pay+result.delta
  if(!study&&(s.cash<cost||![c.craftCost+cost,c.craftSales+pay,s.cash+pay-cost].every(Number.isSafeInteger)))return false
  if(!c.plans.includes(key))c.plans.push(key)
  const log=study?'benchLearnt':{wedge:'benchWedgeLog',grip:'benchGripLog',basket:'benchBasketLog'}[key]
  c.craftCost+=study?plan.fee:cost
  if(study)s.cash-=plan.fee
  else{
    c.made[key]=(c.made[key]||0)+1
    c.craftSales+=pay
    s.cash+=pay-cost
    setMinute(s,s.minute+plan.minutes)
    remember(s,'craft',key,result,pay-cost,work?.assist)
  }
  const message=(result.grade?result.grade+' · ':'')+ct(log,{...plan,cost,pay,net:pay-cost})
  record(s,message)
  return message
}
