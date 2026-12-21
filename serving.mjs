import {catalog} from './shop-catalog.mjs'
import {rules} from './shop-trade.mjs'
import { balance,goods } from './business-data.mjs'

// 最后两级分别有帮手和店长。请人临时代办沿用镇上跑腿费标准。
const hasHelp = shop => shop.level >= balance.levels.length - 2
const tip = balance.rushFee

// 读档与收款共用验证。保留成交时的金额，之后升级厨艺或换天气均不重算。
export function validService(s) {
  const dish=s?.home?.service
  if(dish==null)return true
  const shop=s.business?.shops?.food
  if(!shop || !(shop.count>0) || !balance.levels[shop.level])return false
  if(dish.table!==undefined&&(!dish.fresh||![1,2].includes(dish.table)))return false
  if(dish.fresh!==undefined) {
    if(dish.fresh!==true || dish.step!=='carry' || !shop.served ||
      !['','yan'].includes(dish.person) || typeof dish.guest!=='string' || !dish.guest ||
      dish.guest.length>30 || dish.person==='yan' && dish.guest!=='周砚')return false
  } else if(hasHelp(shop)) return false
  if(!['carry','tidy'].includes(dish.step) || !Number.isSafeInteger(dish.cash))return false
  const row=catalog('food').find(r=>r.label===dish.label)
  if(!row)return false
  const low=row.pay+balance.levels[shop.level].pay
  const high=low+(balance.skillSteps.length-1)*balance.skillPay+
    balance.seasonalBonus+balance.busyBonus+balance.bloomBonus+rules.flowBonus*2+
    rules.customTip+Math.round(goods[row.part].price*1.6)+rules.reservationBonus
  return dish.cash>=low-rules.flowBonus && dish.cash<=high
}

export function promisedMeal(s){
  const dish=s.home?.service,a=s.arcs?.food
  if(!dish?.fresh||dish.person!=='yan'||a?.phase!=='work')return ''
  if(!a.choice)return '周砚要赶去换班，把'+dish.label+'放进门边矮柜。'
  return '周砚在窗边等你，把'+dish.label+'端到'+(dish.table===2?'右边二号桌':'左边客桌')+'。'
}

// 调用前由主程序完成 spend。原订单负责不可重放、技能、进货和当日订单计数。
export function holdDish(s,option) {
  if(s.walk?.room!=='street' || option?.play!=='cook' || !option.dish)return null
  const shop=s.business.shops.food
  if(!shop || hasHelp(shop)&&!option.fresh)return null
  if(s.home.service)return '上一桌还没收好，先去照看一下吧。'
  if(option.disabled || s.event || s.ended)return '这份订单已经失效了。'
  const before=shop.received
  option.run()
  const cash=shop.received-before
  if(!(cash>0))return '这份订单已经处理过了。'
  shop.received=before
  s.money-=cash
  s.home.service={step:'carry',label:option.dish,cash}
  if(option.fresh){
    Object.assign(s.home.service,{fresh:true,person:option.person,guest:option.guest,table:option.table||1})
    const promise=promisedMeal(s)
    if(promise)return promise+'交接收 '+cash+' 元。'
    return option.guest+'在等'+option.dish+'。端到'+(option.table===2?'右边二号桌':'左边客桌')+'，或放进门边饭盒。交接收 '+cash+' 元。'
  }
  return `${option.dish}出锅了，端到客桌。清台收 ${cash} 元，提前离店要付 ${tip} 元小费。`
}

function checkout(s,fee) {
  const {cash,label}=s.home.service
  const net=cash-fee
  delete s.home.service
  s.money+=net
  s.business.shops.food.received+=net
  return fee ? `熟人帮忙收了尾。付 ${fee} 元小费，${label}到账 ${net} 元。` :
    `收好碗筷，抹净桌子。${label}到账 ${net} 元。`
}

export function serve(s) {
  if(s.walk?.room!=='street' || !s.home.service || s.event || s.ended || !validService(s))return ''
  if(s.home.service.fresh)return checkout(s,0)
  if(s.home.service.step==='carry') {
    s.home.service.step='tidy'
    return `${s.home.service.label}见了底，客人把空碗推到桌边。再互动一次清台收款。`
  }
  return checkout(s,0)
}

// 允许在切换房间后兜底。即便同时触发出门和就寝，只有第一次能结账。
export function closeService(s) {
  if(!s.home.service || !validService(s))return ''
  if(s.home.service.fresh&&hasHelp(s.business.shops.food)){
    const {label,cash}=s.home.service
    checkout(s,0)
    return '帮手招呼客人吃过了。'+label+'到账 '+cash+' 元。'
  }
  return checkout(s,Math.min(tip,s.home.service.cash))
}
