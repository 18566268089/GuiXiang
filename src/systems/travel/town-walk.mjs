import {bus,showTime} from './trip.mjs'
import {record} from '../life/life.mjs'
import {locations} from '../../data/data.mjs'

// 手绘地图上的邻接关系也用于指引和跨街区步行。只有站前街能乘车。
export const lanes={
  town:{street:'right',wharf:'down'},
  street:{town:'left',school:'down'},
  school:{street:'up',wharf:'left'},
  wharf:{school:'right',town:'up'}
}
export const inTown=zone=>Object.hasOwn(lanes,zone)
export const onBus=(from,to)=>from==='station'&&to==='town'||from==='town'&&to==='station'
export const places={
  hardware:['street','五金铺','拿到一小块橡胶皮，回老屋能给台灯换个脚。'],
  tailor:['street','裁缝铺','裁缝铺的小布头在檐下排成了一道彩虹。'],
  tea:['street','茶摊','东门老街的茶摊，收摊前还会给赶车的人留壶水。'],
  bell:['school','旧校舍','老校舍的铃声没变，变的是我已经不用赶着进教室了。'],
  books:['school','旧书摊','一本书在书摊等了好些年，才等到下一位读者。'],
  mail:['school','绿邮筒','书院巷有个绿邮筒。开口矮，是给孩子留的。'],
  ferry:['wharf','渡口','船靠岸前，船工先找水面上那一小片平静的地方。'],
  cargoShed:['wharf','货栈','原来货栈的空箱要按远近码，最先下船的装在最上面。'],
  pier:['wharf','木栈桥','在柳溪河上听见木板响了两声，像有人在脚底下敲门。']
}
export const pointArea=id=>places[id]?.[0]||'town'
export function nextHop(from,to){
  if(from===to)return from
  if(inTown(from)){
    if(from==='town'&&!inTown(to))return 'station'
    const dest=inTown(to)?to:'town'
    if(lanes[from][dest])return dest
    return Object.keys(lanes[from]).find(n=>lanes[n][dest])
  }
  if(inTown(to))return from==='station'?'town':from==='home'?'station':'home'
  return from==='home'?to:'home'
}
export const placeCount=Object.keys(places).length
export function townGuide(s){
  const returnSoon=s.minute>=bus.warn
  const {zone,walks}=s
  const explore=Object.keys(places).filter(k=>!walks.seen.includes(k))
  const target=returnSoon?'go-station':explore.find(k=>pointArea(k)===zone)||explore[0]||'go-station'
  const dest=pointArea(target)
  const id=zone===dest?target:'go-'+nextHop(zone,dest)
  if(target==='go-station')return {id,zone:dest,target,title:'去客运站坐车',detail:'回柳溪村 · 末班 '+showTime(bus.lastBack)}
  return {id,zone:dest,target,title:target==='hardware'?'去五金铺找橡胶皮':'去'+places[target][1]+'看看',
    detail:locations[dest]+' · '+walks.seen.length+'/'+placeCount+' 处见闻'}
}
export const walkDefaults=()=>({visited:[],seen:[],rubber:false})
export function visitArea(s,from){
  if(!inTown(s.zone))return
  if(lanes[from]?.[s.zone])s.dir=lanes[from][s.zone]
  if(!s.walks.visited.includes(s.zone)){
    s.walks.visited.push(s.zone)
    if(s.zone!=='town')record(s,'头一回来'+locations[s.zone]+'。'+({
      street:'好几家的招牌都晒褪色了。',school:'从巷口就听见翻书声。',wharf:'远远就闻到了河水的味道。'
    })[s.zone])
  }
}
export function walkAction(s,id){
  if(!Object.hasOwn(places,id)||s.zone!==pointArea(id)||s.trip.stage!=='done')return
  s.talk=id;s.line=0
  return {sound:({bell:'confirm',pier:'water',ferry:'water',books:'letter',mail:'letter',hardware:'wood'})[id]||'tap'}
}
export function finishWalk(s,id){
  if(s.walks.seen.includes(id))return
  s.walks.seen.push(id)
  if(id==='hardware')s.walks.rubber=true
  record(s,places[id][2])
  if(s.walks.seen.length===placeCount){
    record(s,'从车站走了一大圈。现在不看路牌，也知道哪条巷子通到河边了。')
    return id==='hardware'?'收好橡胶皮。九处见闻都记进了日记。':'九处见闻都记进了柳溪日记。'
  }
  return id==='hardware'?'收好橡胶皮，回屋点台灯垫上。':locations[s.zone]+' · '+s.walks.seen.length+'/'+placeCount+' 处见闻'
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
