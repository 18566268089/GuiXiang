import {tripDefaults,bus,canScoop} from './trip.mjs'
import {tripDialogue} from './trip-story.mjs'
import {crops} from './data.mjs'
import {inTown} from './town-walk.mjs'

// 旧版回村篇进度保留原有事件，不从累计收款反推已经卖出的菜。
const stages=['start','notice','out','box','met','back','home','done']
const objects={
  cargo:['town','out'],slips:['town','box'],phone:['town','met'],
  fold:['room','home'],unbox:['room','home'],pole:['center'],ledger:['town']
}
const at={
  kettle:'farm',chiefCall:'farm',rod:'center',wet:'center',porridge:'center',
  notice:'room',light:'room',lit:'room',outward:'station',reunion:'station',walkHome:'home',
  parcel:'town',request:'town',address:'town',kitchenVisit:'town',chenChat:'town',ledger:'town',bazaar:'town',returning:'town',call:'town'
}
const dialogueStage={
  notice:'start',outward:'notice',parcel:'out',request:'box',address:'box',returning:'met',call:'met',
  reunion:'back',walkHome:'back',light:'home',lit:'home'
}
const count=n=>Number.isSafeInteger(n)&&n>=0
export function loadTrip(s){
  if(!Object.hasOwn(s,'trip'))s.trip={...tripDefaults(),legacy:s.harvests>0}
  const t=s.trip
  if(!t||typeof t!=='object')return false
  for(const [k,v] of Object.entries(tripDefaults())){
    if(typeof t[k]!==typeof v)return false
  }
  const index=stages.indexOf(t.stage)
  if(index<0||!['','truth','away'].includes(t.city)||!['','chief','xu','self'].includes(t.pickup)||!['','ticket','paper','rubber'].includes(t.foot))return false
  if(!count(t.noticeDay)||!count(t.porridgeDay)||t.porridgeDay>s.day||t.noticeDay>s.day)return false
  if(t.xuPhone&&!s.echo||t.chiefPhone&&!t.kettle||t.pickup==='chief'&&!t.chiefPhone||t.pickup==='xu'&&!t.xuPhone)return false
  if((t.kettle||t.legacy||index>0)&&(!s.harvests||s.phase!=='free'))return false
  if((index===0)!==(t.noticeDay===0)||index>0&&t.noticeDay<3||index>1&&s.day<=t.noticeDay)return false
  if(index!==7&&((s.zone==='town')!==(index>=2&&index<=4)))return false
  if(inTown(s.zone)&&s.minute>bus.lastBack)return false
  if(index<3&&t.city||index>=4&&!t.city||index<5&&t.pickup&&s.talk!=='call'||index>=5&&!t.pickup)return false
  if(index<6&&(t.opened||t.foot||t.light)||index===7&&!t.opened||t.foot&&index!==7&&s.talk!=='lit')return false
  if(t.doze&&s.talk!=='notice'||s.talk==='call'&&!t.pickup||s.talk==='lit'&&!t.foot)return false
  if(Object.hasOwn(at,s.talk)&&(at[s.talk]!==s.zone||s.phase!=='free'))return false
  if(Object.hasOwn(dialogueStage,s.talk)&&dialogueStage[s.talk]!==t.stage)return false
  if(s.talk==='request'&&(s.line>tripDialogue.request(s).findIndex(row=>row[2]))!==Boolean(t.city))return false
  if(s.talk==='address'&&!t.city||t.pending==='pole'&&!canScoop(s))return false
  if(t.sale!==null){
    const {day,goods}=t.sale
    if(!count(day)||!day||day>s.day||!goods||Object.keys(goods).length!==3||
      !Object.keys(crops).every(n=>count(goods[n]))||!Object.values(goods).some(n=>n>0))return false
  }
  if((s.talk==='ledger'||t.pending==='ledger')&&!t.sale)return false
  if(t.pending){
    if(s.talk||!Object.hasOwn(objects,t.pending)||s.phase!=='free')return false
    const [zone,stage]=objects[t.pending]
    if(zone!==s.zone||stage&&stage!==t.stage||t.pending==='slips'&&!t.city||t.pending==='pole'&&!s.echo||
      t.pending==='fold'&&!t.opened||t.pending==='unbox'&&t.opened)return false
  }
  return true
}
