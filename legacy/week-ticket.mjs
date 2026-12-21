import {routes} from './business-data.mjs'
import {inOpening} from './homecoming.mjs'
import {weekLength} from './week-state.mjs'

// 票背只记录玩家想去的地方。实际试工以工位的完成记录为准。
const available=s=>inOpening(s)&&!s.week&&!Object.keys(s.business.shops).length&&
 !Object.keys(s.business.trials||{}).length
const ticket=s=>s.weekTicket??={pick:'',deferDay:-1}

export function offerTicket(s){
 if(!available(s)||!s.supper.seat||s.days<1||s.days>=weekLength)return false
 ticket(s)
 return ticketReady(s)
}
export function ticketReady(s){
 if(s.days<1||s.days>=weekLength||!available(s)||s.weekTicket?.pick||s.weekTicket?.deferDay===s.days)return false
 return s.weekTicket!==undefined||s.days>=2
}
export function deferTicket(s){
 if(!ticketReady(s))return false
 ticket(s).deferDay=s.days
 return true
}
export function pickTicket(s,id){
 if(!available(s)||typeof id!=='string'||!Object.hasOwn(routes,id))return false
 Object.assign(ticket(s),{pick:id,deferDay:-1})
 return true
}
export function validTicket(s){
 const t=s.weekTicket
 if(t===undefined)return true
 return !!t&&typeof t==='object'&&!Array.isArray(t)&&
  typeof t.pick==='string'&&(!t.pick||Object.hasOwn(routes,t.pick))&&
  Number.isInteger(t.deferDay)&&t.deferDay>=-1&&t.deferDay<=s.days&&(!t.pick||t.deferDay===-1)
}
