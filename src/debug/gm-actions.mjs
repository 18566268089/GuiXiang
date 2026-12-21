import {mealText} from '../systems/life/diet.mjs'
import {byKey,get} from '../data/tables.mjs'
import {world} from '../data/world-data.mjs'
import {crops,locations,materials,pace} from '../data/data.mjs'
import {act,ready,restore,sleep,tick} from '../core/state.mjs'
import {encodeProgress} from '../save/dialogue-save.mjs'
import {bus,showTime} from '../systems/travel/trip.mjs'
import {inTown,nextHop,onBus} from '../systems/travel/town-walk.mjs'

// 只供调试面板使用，不限制正常游戏里的收入和背包容量。
const {cashMax,bundle,firstHarvestDay}=get('gmRule',1)
export {cashMax}
const freeOnly='请先学完种地，或在「剧情」里选自由行动后的节点。'
const invalid='进度校验失败，请重新选择剧情节点或读入存档。'
const ok=(state,message)=>({state,message})
const fail=message=>({message})
const latest=s=>inTown(s.zone)?bus.lastBack:pace.dayEnd
function syncTime(s,minute){
  s.minute=minute
  tick(s,0) // 由正常时钟更新昼夜和取件通知。
}
function setTime(s,minute){
  if(s.phase!=='free')return fail(freeOnly)
  if(!Number.isSafeInteger(minute)||minute<pace.dayStart||minute>latest(s))
    return fail('当前地点可调时间为 '+showTime(pace.dayStart)+' 至 '+showTime(latest(s))+'。')
  syncTime(s,minute)
  return ok(s,s.talk?'取件通知到了，请先读消息。':'时间已调至 '+showTime(minute)+'。')
}

function warp(s,to){
  if(typeof to!=='string'||!Object.hasOwn(locations,to))return fail('请选择地图上的地点。')
  if(s.phase!=='free')return fail(freeOnly)
  if(s.zone===to)return fail('已经在'+locations[to]+'了。')
  if(inTown(to)&&to!=='town'&&s.trip.stage!=='done')
    return fail('老屋亮灯后才能来这里。可在「剧情」里选重游柳溪镇。')
  // 每一段都走正式出入口。遇到第一次见面、搭车等剧情时停下来，让玩家作答。
  const minute=s.minute,visited=new Set()
  while(s.zone!==to){
    if(visited.has(s.zone))return fail('没有通往这里的路，请换一个地点。')
    visited.add(s.zone)
    const next=nextHop(s.zone,to)
    const shuttle=s.trip.stage==='done'&&onBus(s.zone,next)
    // 点灯后的调试传送不耗乘车时间，晚间进镇最多回拨到末班车。
    if(shuttle&&next==='town')s.minute=Math.min(minute,bus.lastOut)
    const result=act(s,'go-'+next)
    if(s.talk)return ok(s,'到了'+locations[s.zone]+'，先看完这里的剧情。')
    if(s.zone!==next)return fail((result.message||'暂时无法前往。')+'也可在「剧情」里切换进度。')
    if(shuttle)syncTime(s,Math.min(minute,latest(s)))
  }
  return ok(s,'已到'+locations[to]+'。'+(minute>latest(s)?'时间调至末班车 '+showTime(bus.lastBack)+'。':''))
}

function tomorrow(s){
  if(!['sleep','free'].includes(s.phase))return fail('先完成当天的教学，再过夜。')
  if(!['start','notice','done'].includes(s.trip.stage))return fail('先把行李取回老屋、点亮台灯，再过夜。')
  if(s.zone!=='room'){
    const move=warp(s,'room')
    if(!move.state||s.talk)return move
  }
  const day=s.day
  const report=sleep(s)
  if(s.talk==='notice')return ok(s,'读完取件消息就会睡到明早。')
  if(s.day!==day+1)return fail('暂时不能过夜，请先完成眼前的事。')
  return ok(s,'第 '+s.day+' 天清晨。'+(report||''))
}

function field(s,command){
  if(s.phase!=='free')return fail(freeOnly)
  const growing=s.plots.filter(p=>p.stage==='growing')
  if(!growing.length)return fail('没有生长中的作物，请先播种。')
  if(command==='water'){
    const dry=growing.filter(p=>!p.wet)
    if(!dry.length)return fail('今天已经全部浇过水了。')
    for(const p of dry)p.wet=true
    return ok(s,'已浇水 '+dry.length+' 垄。')
  }
  // trip-save 规定首张取件通知最早在第三天，不能让第二天的收获提前触发它。
  if(s.day<firstHarvestDay)return fail('第'+(firstHarvestDay===3?'三':firstHarvestDay)+'天起才能催熟。先过一晚，或在「剧情」里选第一茬菜。')
  for(const p of growing){
    p.age=crops[p.crop].nights
    p.wet=false
    p.stage='ripe'
  }
  return ok(s,'已催熟 '+growing.length+' 垄。去田里亲手收菜吧。')
}

function apply(s,command,value){
  if(s.talk||s.trip.pending)return fail('先完成当前对话或物件操作，再使用调试命令。')
  switch(command){
    case 'warp':return warp(s,value)
    case 'time':return setTime(s,value)
    case 'tomorrow':return tomorrow(s)
    case 'cash':
      if(!Number.isSafeInteger(value)||value<0||value>cashMax)return fail('请填写 0 到 '+cashMax+' 之间的整数。')
      s.cash=value
      return ok(s,'钱袋里有 '+value+' 元。')
    case 'appetite':{
      if(s.phase!=='free')return fail(freeOnly)
      let level
      try{level=byKey('satietyBand',value)}catch{return fail(invalid)}
      s.satiety=level.min
      return ok(s,mealText('gmSat'))
    }
    case 'exhaust':
      if(s.phase!=='free')return fail(freeOnly)
      s.energy=0
      return ok(s,mealText('gmZero'))
    case 'recover':
      if(s.phase==='free')s.satiety=100
      s.energy=world.opening.energy
      s.mood=world.maxMood
      return ok(s,mealText('gmRecover'))
    case 'stock':
      if(value==='bamboo'){
        s.bamboo+=bundle
        return ok(s,'收好 '+bundle+' 截竹材。')
      }
      if(!['produce','seeds'].includes(value))return fail('请选择收成、种子或竹材。')
      for(const name of Object.keys(crops))s[value][name]+=bundle
      return ok(s,'每种'+(value==='produce'?'收成':'种子')+'增加 '+bundle+' 份。')
    case 'water':case 'ripe':return field(s,command)
    case 'materials':
      if(s.day!==1||s.phase!=='gather')return fail('请在第一天跟村长说完话、修窗前使用。')
      if(ready(s))return fail('材料已齐，直接去老屋修窗吧。')
      s.picked.push(...materials.filter(id=>!s.picked.includes(id)))
      return ok(s,'木板和藤条已齐，回老屋修窗吧。')
    default:return fail('请选择有效的调试命令。')
  }
}

// 先从存档还原一份副本，只把能再次读入的结果交还给调用方。
export function gmAction(state,command,value){
  let copy
  try{copy=restore(encodeProgress(state))}catch{return fail(invalid)}
  if(!copy)return fail(invalid)
  const result=apply(copy,command,value)
  if(result.state&&!restore(encodeProgress(copy)))return fail(invalid)
  return result
}
