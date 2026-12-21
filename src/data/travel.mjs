import {get,rows} from './tables.mjs'
import {cropCatalog,pumpkin} from './catalog.mjs'
import {actorName} from './actors.mjs'

export const [bus]=rows('coach')
export const showTime=m=>[Math.floor(m/60),Math.floor(m%60)].map(v=>String(v).padStart(2,'0')).join(':')

// 占位符只替换已登记的名称和数值，不解释表达式。
const common={
  teacher:actorName('teacher'),chief:actorName('chief'),noodles:actorName('noodles'),
  pumpkin,pumpkinSeed:cropCatalog[pumpkin].seedName,
  lastOut:showTime(bus.lastOut),lastBack:showTime(bus.lastBack)
}
export function phrase(pattern,values={}){
  return pattern?.replace(/\{(\w+)\}/g,(_,key)=>{
    if(Object.hasOwn(common,key))return common[key]
    if(Object.hasOwn(values,key))return values[key]
    throw new Error('任务文字缺少参数 '+key)
  })
}

const notices=new Map(rows('tripNote').map(row=>[row.key,phrase(row.text)]))
export function travelNote(key){
  if(!notices.has(key))throw new Error('缺少行程消息 '+key)
  return notices.get(key)
}

// 交互入口与存档检查读取同一份阶段和地图限制。
export const tripSteps=Object.freeze(Object.fromEntries(rows('tripStep').map(row=>[
  get('dialogueSegment',row.segmentId).key,Object.freeze({
    zone:get('zone',row.zoneId).key,stage:row.stage,nextStage:row.nextStage,
    action:row.actionId===null?null:get('tripAction',row.actionId).key,
    journal:phrase(row.journal),hint:phrase(row.hint)
  })
])))
export const tripObjects=Object.freeze(Object.fromEntries(rows('tripAction').map(row=>[
  row.key,Object.freeze({
    zone:get('zone',row.zoneId).key,stage:row.stage,follow:get('dialogueSegment',row.nextId).key
  })
])))
