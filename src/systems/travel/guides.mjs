import {guides} from '../../data/goals.mjs'
import {phrase} from '../../data/travel.mjs'
import {gatherItems,materials,crops} from '../../data/data.mjs'
import {farmRule,lessonCrop} from '../../data/catalog.mjs'
import {full,nextJob} from '../farming/farming.mjs'
import {missingForLoan,loanCrop,needsRescue,canAffordSeed} from '../farming/seed-shop.mjs'
import {inTown,townGuide,nextHop} from './town-walk.mjs'
import {bus,canDepart,needNotice,promised,canScoop} from './trip.mjs'

// 条件只看当前进度。表内 rank 决定多个条件同时满足时跟进哪一件事。
function conditions(s,ripe,dry,missing){
  const {trip:t,zone:z,phase,day}=s
  const nearTeacher=z==='center'
  const atStation=z==='town'
  const beforeWarn=atStation&&s.minute<bus.warn
  const returnGift=s.giftDay>0&&s.giftDay<day&&!s.replied
  const depart=canDepart(s)&&s.minute<=bus.lastOut
  const need=needNotice(s)
  const lesson=phase==='lesson'&&z==='farm'
  const ready=phase==='gather'&&!missing
  const boat=nearTeacher&&canScoop(s)
  const invite=promised(s)
  const missingSeed=missingForLoan(s),empty=!full(s.seeds)
  const needSeed=missingSeed>0||empty
  const rescue=needsRescue(s)
  return {
    seedStall:beforeWarn&&needSeed&&canAffordSeed(s),
    paySeed:!inTown(z)&&s.seedShop.debt>0&&!missingSeed,
    stockSeed:!inTown(z)&&depart&&empty&&canAffordSeed(s)&&ripe<0&&dry<0,
    rescueSeed:rescue&&!inTown(z),
    takeParcel:atStation,readTickets:atStation&&t.city,requestHelp:atStation&&!t.city,
    visitChen:beforeWarn&&!t.visit,checkSale:beforeWarn&&t.sale&&!t.readSale,returnBus:atStation,
    carryBox:true,stabilize:t.opened,unbox:!t.opened&&s.night,untilNight:!t.opened&&!s.night,
    porridge:invite&&s.night,invite:invite&&!s.night,tomorrow:!depart,depart:depart&&!(nearTeacher&&returnGift),
    rubber:s.walks.rubber&&z==='room',revisit:!s.walks.seen.length&&s.minute<=bus.lastOut&&['home','room','station'].includes(z),
    nightNotice:need&&(z==='room'||s.night||t.legacy),boatHelp:need&&boat&&s.giftDay!==day,
    dayNotice:need&&s.met&&(s.echo||s.meetDay===day),emptyHands:boat&&!full(s.produce),
    doorNearby:phase==='door'&&z==='home',door:phase==='door'&&z!=='home',repair:ready,gather:phase==='gather'&&!ready,
    dinner:phase==='dinner',sleep:phase==='sleep',morning:phase==='morning',lesson:phase==='lesson'&&!lesson,
    hoe:lesson&&s.plots[0].stage==='wild',sow:lesson&&s.plots[0].stage==='dug',water:lesson&&s.plots[0].stage==='growing',
    teacher:!s.met,harvestSeed:ripe>=0&&farmRule.seedReturn,harvest:ripe>=0&&!farmRule.seedReturn,dry:dry>=0,
    echo:!s.echo&&day>s.meetDay,reply:returnGift,
    crate:full(s.produce)&&!full(s.crate)&&s.giftDay!==day&&z!=='room'&&!nearTeacher,
    plant:!empty&&s.plots.every(p=>p.stage==='wild'||p.stage==='dug')&&!full(s.crate)&&!s.night,
    sold:full(s.crate),rest:true
  }
}

export function goal(s){
  const walking=inTown(s.zone)&&s.trip.stage==='done'
  if(walking&&s.zone!=='town')return townGuide(s)
  const ripe=s.plots.findIndex(p=>p.stage==='ripe')
  const dry=s.plots.findIndex(p=>p.stage==='growing'&&!p.wet)
  const missing=materials.find(k=>!s.picked.includes(k))
  const gates=conditions(s,ripe,dry,missing)
  if(walking&&!gates.seedStall)return townGuide(s)
  const row=guides.find(r=>(r.tripPhase===null||r.tripPhase===s.trip.stage)&&gates[r.gate])
  const {zone,point}=row
  const targets={'@missing':missing,'@ripe':'plot'+ripe,'@dry':'plot'+dry}
  const target=Object.hasOwn(targets,point)?targets[point]:point
  const id=s.zone===zone?target:'go-'+nextHop(s.zone,zone)
  const count=(list,key)=>list.filter(point=>gatherItems[point].key===key).length
  const values={
    wood:count(s.picked,'wood'),vine:count(s.picked,'vine'),woodTotal:count(materials,'wood'),vineTotal:count(materials,'vine'),
    lessonSeed:crops[row.gate==='paySeed'?loanCrop(s):lessonCrop].seedName,job:nextJob(s.plots[0]),ripe:s.plots[ripe]?.crop,dry:s.plots[dry]?.crop
  }
  return {id,title:phrase(row.title,values),detail:phrase(row.detail,values),zone}
}
