import {bus,tripSteps,tripObjects,travelNote} from '../../data/travel.mjs'
import {cropCatalog,pumpkin} from '../../data/catalog.mjs'
import {issueLoan,rescueSeeds,seedRule,seedText,loanCrop,missingForLoan} from '../farming/seed-shop.mjs'
export {bus,showTime} from '../../data/travel.mjs'
// 《回来的车》独立于种地教学的进度。读写原存档，所有分支都以玩家实际完成的动作推进。
import {pace} from '../../data/data.mjs'
import {consume,band,setMinute as time,mealText} from '../life/diet.mjs'
import {record} from '../life/life.mjs'

export const tripDefaults=()=>({
  stage:'start',noticeDay:0,legacy:false,doze:false,kettle:false,chiefPhone:false,xuPhone:false,
  city:'',pickup:'',foot:'',light:false,fried:false,sale:null,visit:false,readSale:false,
  opened:false,pending:'',porridgeDay:0,doorstep:false
})
export const canScoop=s=>s.echo&&!s.trip.xuPhone&&!(s.giftDay&&s.giftDay<s.day&&!s.replied)
export const promised=s=>s.giftDay===s.day&&s.lastGift===pumpkin&&s.trip.porridgeDay!==s.day
export const needNotice=s=>s.phase==='free'&&s.trip.stage==='start'&&s.harvests>0
export const canDepart=s=>['notice','done'].includes(s.trip.stage)&&s.day>s.trip.noticeDay
export function tripBlock(s,to){
  const t=s.trip
  if(to==='town'){
    if(s.day===1)return travelNote('repair')
    if(s.phase!=='free')return travelNote('lesson')
    if(t.stage==='start'){
      if(s.harvests)return travelNote('pending')
      return s.plots.some(p=>p.stage==='ripe')?travelNote('ripe'):travelNote('early')
    }
    if(['back','home'].includes(t.stage))return travelNote('lamp')
    if(s.day===t.noticeDay)return travelNote('notice')
    if(s.minute>bus.lastOut)return travelNote('late')
  }
  if(s.zone==='town'&&to==='station'){
    if(t.stage==='out')return travelNote('parcel')
    if(t.stage==='box')return travelNote('box')
  }
  return ''
}
function say(s,id){s.talk=id;s.line=0}
function hold(s,id){
  s.trip.pending=id
  return {open:'trip',key:id}
}
export function evening(s,bedtime=false){
  if(s.talk||s.zone!=='room'||s.trip.pending||!needNotice(s)||!(bedtime||s.night||s.trip.legacy))return false
  s.trip.doze=bedtime
  if(bedtime&&!s.night)time(s,pace.dusk)
  say(s,'notice')
  return true
}
export function reenter(s,from){
  const t=s.trip
  if(t.stage==='back'&&!t.doorstep&&from==='station'&&s.zone==='home')say(s,'walkHome')
  if(s.zone!=='room')return
  if(t.stage==='back'){
    t.stage='home'
    record(s,travelNote('home'))
  }
  evening(s)
}
export function tripMove(s,to,enter){
  if(to!=='town'&&s.zone!=='town')return
  const why=tripBlock(s,to)
  if(why)return {message:why}
  const t=s.trip
  if(t.stage==='done'){
    time(s,Math.min(s.minute+bus.ride,pace.dayEnd))
    enter(s,to)
    return {sound:'step'}
  }
  say(s,to==='town'?'outward':'returning')
  return {}
}
export function tripAction(s,id){
  const t=s.trip
  switch(id){
    case 'chief':
      if(s.phase!=='free'||!s.harvests||t.chiefPhone)return
      say(s,t.kettle?'chiefCall':'kettle')
      break
    case 'teacher':
      if(!promised(s))return
      if(!s.night)return {open:'invite'}
      say(s,'porridge')
      break
    case 'rod':
      if(!canScoop(s))return
      say(s,'rod')
      break
    case 'parcel':
      if(t.stage==='out')return hold(s,'cargo')
      return {message:t.stage==='box'?travelNote('counter'):travelNote('empty')}
    case 'noodles':
      if(t.stage==='out')return {message:travelNote('out')}
      if(t.stage==='box'){
        if(t.city)return hold(s,'slips')
        say(s,'request')
      }else say(s,t.visit?'chenChat':'kitchenVisit')
      break
    case 'market':
      if(t.sale)return hold(s,'ledger')
      say(s,'bazaar')
      break
    case 'lamp':
      if(t.stage==='home'){
        return hold(s,t.opened?'fold':'unbox')
      }
      if(t.stage==='done')return {open:'light'}
      return
    case 'bed':
      if(t.stage!=='home')return
      return {message:travelNote('bed')}
    default:return
  }
  return {}
}

export function meetAtDusk(s){
  if(!promised(s)||s.talk||s.trip.pending||s.zone!=='center')return false
  if(!s.night)time(s,pace.dusk)
  say(s,'porridge')
  return true
}

// 实物面板的提交点。关闭、刷新、重复点击不越过下一段对白。
export function finishObject(s,kind,value){
  const t=s.trip
  if(s.talk||!kind||t.pending!==kind)return false
  if(!Object.hasOwn(tripObjects,kind))return false
  if(kind==='phone'){
    if(!['self','chief','xu'].includes(value)||value==='chief'&&!t.chiefPhone||value==='xu'&&!t.xuPhone)return false
    t.pickup=value
  }
  if(kind==='unbox'){
    t.opened=true
    if(!s.night)time(s,pace.dusk)
  }
  if(kind==='fold'){
    if(!['paper','ticket'].includes(value))return false
    t.foot=value
    t.light=true
  }
  t.pending=''
  say(s,tripObjects[kind].follow)
  return true
}
export function adjustLamp(s,action){
  const t=s.trip
  if(s.zone!=='room'||t.stage!=='done'||s.talk)return
  if(action==='switch'){
    t.light=!t.light
    return t.light?travelNote('switchOn'):travelNote('switchOff')
  }
  if(action==='rubber'&&s.walks.rubber){
    const ticket=t.foot==='ticket'
    s.walks.rubber=false
    t.foot='rubber'
    record(s,travelNote(ticket?'ticketRecord':'rubberRecord'))
    return ticket?travelNote('ticket'):travelNote('rubber')
  }
  if(action==='take'&&t.foot==='ticket'){
    t.foot=''
    return travelNote('take')
  }
  if(action==='pad'&&!t.foot){
    t.foot='ticket'
    return travelNote('pad')
  }
}
export function afterTripLine(s,name,enter,sleep){
  const t=s.trip
  if(name==='seedRescue'&&rescueSeeds(s)){
    return seedText('seedTipRescued',{count:seedRule.rescueCount,seed:cropCatalog[loanCrop(s)].seedName})
  }
  if(name==='seedThanks')return seedText('seedTipReturned')
  if(name==='first'){
    if(!t.kettle)say(s,'kettle')
    return
  }
  if(!Object.hasOwn(tripSteps,name))return
  const step=tripSteps[name]
  if(step.nextStage)t.stage=step.nextStage
  if(step.action)return hold(s,step.action)

  // 事件改变存档；阶段、续接的实物、日记和提示由行程表决定。
  let journal=step.journal
  switch(name){
    case 'kettle':{
      const borrowed=issueLoan(s)
      t.kettle=true
      if(borrowed){
        record(s,journal)
        return seedText('seedTipLoan',{count:seedRule.loanCount,seed:cropCatalog[loanCrop(s)].seedName})
      }
      break
    }
    case 'chiefCall':
      t.chiefPhone=true
      s.food.cake=(s.food.cake||0)+1
      record(s,journal)
      record(s,mealText('cakeLog'))
      return [step.hint,mealText('giftCake')].filter(Boolean).join(' ')
    case 'wet':t.xuPhone=true;break
    case 'porridge':
      t.porridgeDay=s.day
      if(band(s).key==='full')journal=travelNote('company')
      consume(s,pumpkin,{social:true})
      break
    case 'notice':t.noticeDay=s.day;t.legacy=false;break
    case 'outward':
      time(s,s.minute+bus.ride)
      enter(s,'town')
      break
    case 'address':
      if(t.city!=='truth')journal=travelNote('away')
      break
    case 'kitchenVisit':t.visit=true;break
    case 'ledger':
      if(t.readSale)journal=null
      t.readSale=true
      break
    case 'call':
      time(s,Math.min(bus.lastBack,s.minute)+bus.ride)
      enter(s,'station')
      say(s,'reunion')
      break
    case 'walkHome':
      t.doorstep=true
      journal=travelNote(({chief:'pickupChief',xu:'pickupXu',self:'pickupSelf'})[t.pickup])
      break
  }
  record(s,journal)
  if(name==='ledger'&&t.stage==='met'&&s.minute<bus.warn&&missingForLoan(s))return seedText('seedAfter')
  if(name==='notice'&&t.doze){t.doze=false;return sleep(s)}
  return step.hint
}
