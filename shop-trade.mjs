import {date,spend} from './engine.mjs'
import {world} from './world-data.mjs'
import {goods,routes} from './business-data.mjs'
import {catalog,lockFor,baseCount} from './shop-catalog.mjs'

// 所有批次从实际经过的营业时间计算，等待不生成钱物。档案里只保存已成交量和占用的桌位。
export const rules={
  gap:{food:120,garden:85,inn:115,craft:120,flower:105}, earliest:420, gapMin:45,
  flowBonus:6, scoreStart:20, scoreCap:100, scoreRepeat:2, rush:15, reservationBonus:12,
  repeatAfter:3, dineTime:45, clearTime:5, tableTime:95, reportDays:7, maxSeats:2, maxAppointments:3,
  expansion:{garden:[145,260,450],inn:[280,470]}, required:[1,4,9], expandTime:40,
  extraTime:15, extraEnergy:2, customTip:23, rotationTime:15, rotationYield:1,
}
export const clockText=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
export function price(s,key){
  const pct=s.days?Math.max(50,Math.min(160,s.town?.prices?.[key]??100)):100
  return Math.max(1,Math.round(goods[key].price*pct/100))
}
export const flow=(s,id)=>s.days?Math.min(2,Math.max(-1,s.town?.flow?.[id]??0)):0
export const score=shop=>shop?.trade?.score??Math.min(rules.scoreCap,rules.scoreStart+(shop?.count||0)*rules.scoreRepeat)
export const size=shop=>1+(shop?.trade?.bays?.length||0)
export const bay=(shop,n=0)=>n===0?shop:shop?.trade?.bays?.[n-1]
export const bays=shop=>shop?[shop,...shop.trade?.bays||[]]:[]
export const occupied=shop=>bays(shop).some(u=>u.room||u.crop)
export function trade(shop){
  return shop.trade??={score:score(shop),menu:[],bays:[],bookings:[],tables:[],reports:[],counts:{},
    openedAt:shop.received,spentAt:shop.paid,service:[],firstScore:score(shop)}
}
export function menuOf(id,shop){
  const fixed=Array.from({length:baseCount(id)},(_,i)=>i)
  return shop?.trade?.menu?.length?shop.trade.menu:fixed
}
export const due=(s,shop,index)=>shop?.trade?.bookings?.find(b=>b.day===s.days&&(index===undefined||index===b.index))
export const freeAt=(s,shop,n)=>shop?.trade?.tables?.find(t=>t.table===n&&t.day===s.days&&t.until>s.minute)
export function tableNo(s,shop){
  if(s.home?.service?.fresh)return s.home.service.table||1
  if(!shop?.served)return 1
  const preferred=shop.served%rules.maxSeats+1
  return !freeAt(s,shop,preferred)?preferred:!freeAt(s,shop,3-preferred)?3-preferred:0
}
export function seats(s,shop){
  return [1,2].map(n=>{
    const active=freeAt(s,shop,n)
    return active?{...active,ready:false,canClear:s.minute>=active.until-rules.tableTime+rules.dineTime}:{table:n,ready:true,canClear:false,guest:'',person:'',until:0,label:''}
  })
}
export function seat(s,dish){
  const shop=s.business.shops.food,t=trade(shop)
  const table=dish.table||1
  t.tables=t.tables.filter(a=>a.table!==table&&a.day===s.days&&a.until>s.minute)
  t.tables.push({table,day:s.days,until:s.minute+rules.tableTime,guest:dish.guest,person:dish.person,label:dish.label})
}
export function traffic(s,id){
  const shop=s.business.shops[id], n=shop?.served||0
  const mood=flow(s,id)
  const festive=date(s).day===world.fairDay
  const gap=Math.max(rules.gapMin,rules.gap[id]-mood*rules.rush-(festive?10:0)-Math.floor(score(shop)/25)*10)
  const elapsed=Math.max(0,s.minute-rules.earliest)
  const visits=1+Math.floor(elapsed/gap)
  const reservations=shop?.trade?.bookings?.filter(b=>b.day===s.days).length||0
  const ordinary=Math.max(0,visits-(n-(shop?.trade?.honoured||0)))
  const table=id==='food'?tableNo(s,shop):1
  const waiting=ordinary+reservations
  const opening=rules.earliest+Math.max(0,n-(shop?.trade?.honoured||0))*gap
  const release=table?s.minute:Math.min(...seats(s,shop).map(t=>t.until))
  const next=Math.max(waiting?s.minute:opening,release)
  const accepting=!!shop&&!shop.scene?.retired&&waiting>0&&!!table&&s.minute<world.bedtime&&!(id==='food'&&s.home?.service)
  return {waiting,ordinary,reservations,accepting,table,gap,mood,next,
    explain:!table?'两桌都有人，'+clockText(release)+' 先腾一桌':!waiting?
      (next>=world.bedtime?'今晚来客都散了':clockText(next)+' 前后还有客人'):'还有 '+waiting+' 批客人'}
}
export function waitNext(s,id){
  const v=traffic(s,id)
  if(s.event||s.ended||v.next<=s.minute||v.next>=world.bedtime||s.home?.service||!s.business.shops[id]||s.business.shops[id].scene?.retired)return {error:'现在不用等客。'}
  const err=spend(s,{time:v.next-s.minute})
  return err?{error:err}:{line:clockText(s.minute)+'，整理好工位，门口又有人了。'}
}
export function planMenu(s,id,index){
  const shop=s.business.shops[id], row=catalog(id)?.[index]
  if(!Number.isSafeInteger(index)||!shop||lockFor(shop,row)||shop.scene?.retired||s.event||s.ended)return {error:'这项还没有学会。'}
  const list=menuOf(id,shop)
  const t=trade(shop)
  t.menu=[index,...list.filter(n=>n!==index)].slice(0,3)
  return {line:row.label+'写在招牌头一行。'}
}
export function book(s,id,index,custom=false){
  const shop=s.business.shops[id],row=catalog(id)?.[index]
  if(!Number.isSafeInteger(index)||!shop||shop.scene?.retired||lockFor(shop,row)||s.event||s.ended)return {error:'暂时不能订这项。'}
  const ahead=shop.trade?.bookings||[]
  if(ahead.some(a=>a.day===s.days+1&&a.index===index))return {error:'明天已经有人订过了。'}
  if(ahead.filter(a=>a.day===s.days+1).length>=rules.maxAppointments)return {error:'明天的预订已经排满。'}
  if(['inn','garden'].includes(id)){
    const space=bays(shop).filter(u=>(u.room?.left??u.crop?.left??0)<=1).length
    if(space<=ahead.filter(a=>a.day===s.days+1).length)return {error:'明天还腾不出位置，先把手里的活做完。'}
  }
  trade(shop).bookings.push({index,day:s.days+1,guest:row.guest||'预订的街坊',custom:!!custom,auto:false})
  return {line:'已记下明天的'+row.label+'。没有收定金，不营业也不罚款。'}
}
export function unbook(s,id,index){
  const shop=s.business.shops[id]
  const list=shop?.trade?.bookings||[]
  const i=list.findIndex(v=>v.index===index&&v.day===s.days+1)
  if(i<0||s.event||s.ended)return {error:'明日没有这笔预订。'}
  list.splice(i,1)
  return {line:'撤掉了明日的'+catalog(id)[index].label+'，未扣钱物。'}
}
export function expansion(s,id){
  const shop=s.business.shops[id],n=size(shop)-1,cost=rules.expansion[id]?.[n]
  if(!shop||!cost||shop.scene?.retired)return null
  const day=s.days,minute=s.minute
  const left=rules.required[n]-shop.count,label=(id==='inn'?'添客房':'开新田')
  const disabled=left>0?'还需完成 '+left+' 单':''
  return {option:{label,confirm:'花 '+cost+' 元，另用 '+rules.expandTime+' 分钟增加一处独立的'+(id==='inn'?'客房':'田块')+'？',
    desc:'独立接单、使用和结算，已有项目保持原样。',cost,time:rules.expandTime,disabled},
    blocked:disabled|| (s.money<cost?'余额不足':s.minute+rules.expandTime>world.bedtime?'今晚时间不够':''),
    finish(){
      if(disabled||s.days!==day||s.minute!==minute||s.event||s.ended||s.business.shops[id]!==shop||size(shop)!==n+1||shop.scene?.retired)return {error:'工位已经变化。'}
      const error=spend(s,this.option)
      if(error)return {error}
      trade(shop).bays.push({scene:{}})
      shop.paid+=cost
      return {line:'第 '+(n+2)+(id==='inn'?' 间房挂好钥匙。':' 块田通上了水。')}
    }}
}
export function addExperience(s,id,shop,row){
  const t=trade(shop)
  const index=row.index??catalog(id).findIndex(r=>r.label===row.label)
  const reserved=due(s,shop,index)
  if(reserved){
    t.bookings.splice(t.bookings.indexOf(reserved),1)
    t.honoured=(t.honoured||0)+1
  }
  const special=!!(row.when?.includes(date(s).season)||row.when?.includes(date(s).weather))
  t.score=Math.min(rules.scoreCap,t.score+rules.scoreRepeat+Number(!!reserved)+Number(!!row.custom)+Number(special))
  t.counts[index]=(t.counts[index]||0)+1
  t.service.push({index,custom:!!row.custom,booked:!!reserved,auto:row.staff===true})
}
export function summaryToday(s,shop,day=s.days){
  const t=shop.trade
  const income=shop.received-(t?.openedAt??shop.received)
  const costs=shop.paid-(t?.spentAt??shop.paid)
  return {day,orders:shop.served,income,costs,change:score(shop)-(t?.firstScore??score(shop)),
    booked:t?.honoured||0,extras:t?.service.filter(a=>a.custom).length||0,managed:!shop.served&&shop.auto&&income>0}
}
export function closeDay(s,id,shop,notes){
  const t=shop.trade
  if(!t)return
  const report=summaryToday(s,shop,s.days-1)
  if(report.orders||report.income||report.costs){
    t.reports.unshift(report)
    t.reports.length=Math.min(t.reports.length,rules.reportDays)
    if(report.orders)notes.push(routes[id].name+' · 昨日 '+report.orders+' 单，进账 '+report.income+' 元，支出 '+report.costs+' 元。')
  }
  t.bookings=t.bookings.filter(b=>b.day>=s.days)
  if(!shop.scene?.retired&&id==='food'&&shop.scene?.yanVisits>=2&&s.generation===1&&!s.social.byId.yan.arrival&&
    !t.bookings.length&&s.days%rules.repeatAfter===0){
    const index=shop.scene.broth?2:0
    t.bookings.push({day:s.days,index,guest:'周砚',custom:false,auto:true})
  }else if(!shop.scene?.retired&&shop.count>=rules.repeatAfter&&!t.bookings.length&&t.service.length&&
    t.service.some(a=>t.counts[a.index]>=rules.repeatAfter)&&!occupied(shop)){
    const repeat=t.service.find(a=>t.counts[a.index]>=rules.repeatAfter)
    t.bookings.push({day:s.days,index:repeat.index,guest:'回头客',custom:repeat.custom,auto:true})
  }
  if(t.bookings.length)notes.push(routes[id].name+'今日预订 · '+t.bookings.map(b=>b.guest+'要'+catalog(id)[b.index].label).join('、'))
  t.tables=[]
  t.honoured=0
  t.service=[]
  t.firstScore=t.score
  t.openedAt=shop.received
  t.spentAt=shop.paid
}
