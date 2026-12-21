import {bus,showTime} from './trip.mjs'
import {record} from '../life/life.mjs'
import {exits,footways,isTown,locations,mapText,visits,zones} from '../../data/maps.mjs'

export const lanes=Object.fromEntries(Object.keys(footways).filter(isTown).map(key=>[key,footways[key]]))
export const inTown=isTown
export const onBus=(from,to)=>exits[from]?.some(route=>route.to===to&&route.passage==='bus')??false
export const places=Object.fromEntries(Object.entries(visits).map(([id,v])=>[id,[v.area,v.label,v.journal]]))
export const pointArea=id=>id==='ownShop'?'street':places[id]?.[0]||'town'

// 每次只走到最近的出口。距离相同时按出口表优先级选择，班车能否乘坐仍由剧情与时间决定。
export function nextHop(from,to){
  if(from===to)return from
  const queue=[{zone:from}],seen=new Set([from])
  for(let i=0;i<queue.length;i++){
    const {zone,first}=queue[i]
    for(const route of exits[zone]??[]){
      if(seen.has(route.to))continue
      if(route.to===to)return first??to
      queue.push({zone:route.to,first:first??route.to})
      seen.add(route.to)
    }
  }
}
export const placeCount=Object.keys(places).length
function progress(zone,walks){
  return mapText('progress',{zone:locations[zone],seen:walks.seen.length,count:placeCount})
}
export function townGuide(s){
  const returnSoon=s.minute>=bus.warn
  const {zone,walks}=s
  const explore=Object.keys(places).filter(k=>!walks.seen.includes(k))
  const target=returnSoon?'go-station':explore.find(k=>pointArea(k)===zone)||explore[0]||'go-station'
  const dest=pointArea(target)
  const id=zone===dest?target:'go-'+nextHop(zone,dest)
  if(target==='go-station')return {id,zone:dest,target,title:mapText('returnGuide'),detail:mapText('returnDetail',{time:showTime(bus.lastBack)})}
  return {id,zone:dest,target,title:visits[target].guide??mapText('exploreGuide',{place:visits[target].label}),
    detail:progress(dest,walks)}
}
export const walkDefaults=()=>({visited:[],seen:[],rubber:false})
export function visitArea(s,from){
  if(!inTown(s.zone))return
  if(lanes[from]?.[s.zone])s.dir=lanes[from][s.zone]
  if(!s.walks.visited.includes(s.zone)){
    s.walks.visited.push(s.zone)
    const {name,firstVisit}=zones[s.zone]
    if(firstVisit)record(s,mapText('firstVisit',{zone:name,note:firstVisit}))
  }
}
export function walkAction(s,id){
  if(!Object.hasOwn(places,id)||s.zone!==pointArea(id)||s.trip.stage!=='done')return
  s.talk=id;s.line=0
  return {sound:visits[id].sound}
}
export function finishWalk(s,id){
  if(s.walks.seen.includes(id))return
  s.walks.seen.push(id)
  if(id==='hardware')s.walks.rubber=true
  record(s,visits[id].journal)
  if(s.walks.seen.length===placeCount){
    record(s,mapText('allSeen'))
    return visits[id].lastNotice??mapText('allNotice')
  }
  return visits[id].notice??progress(s.zone,s.walks)
}

export function loadWalk(s){
  if(!Object.hasOwn(s,'walks')){
    s.walks=walkDefaults()
    if(inTown(s.zone)||['back','home','done'].includes(s.trip.stage))s.walks.visited.push('town')
  }
  const w=s.walks
  const setOf=(array,known)=>Array.isArray(array)&&new Set(array).size===array.length&&array.every(k=>typeof k==='string'&&known(k))
  if(!w||typeof w.rubber!=='boolean'||!setOf(w.visited,inTown)||!setOf(w.seen,k=>Object.hasOwn(places,k)&&w.visited.includes(pointArea(k))))return false
  if(inTown(s.zone)&&!w.visited.includes(s.zone))return false
  if(s.trip.stage!=='done'&&(w.visited.some(k=>k!=='town')||w.seen.length||inTown(s.zone)&&s.zone!=='town'))return false
  if((w.rubber||s.trip.foot==='rubber')!==w.seen.includes('hardware')||w.rubber&&s.trip.foot==='rubber')return false
  if(Object.hasOwn(places,s.talk)&&pointArea(s.talk)!==s.zone)return false
  return true
}
