import {get,rows} from './tables.mjs'

export const zones=Object.freeze(Object.fromEntries(rows('zone').map(area=>[area.key,area])))
export const locations=Object.freeze(Object.fromEntries(rows('zone').map(area=>[area.key,area.name])))
const areaOf=id=>get('zone',id).key

// 热点、出口、地图和见闻共用交互点记录，短键保留在动作接口和存档中。
const points=new Map(),signs=new Map(),stages=new Map()
for(const point of rows('mapPoint')){
  points.set(areaOf(point.zoneId)+'/'+point.key,point)
}
for(const sign of rows('mapSign'))signs.set(sign.pointId+'/'+sign.when,sign.label)
for(const stage of rows('mapStage')){
  const key=areaOf(stage.zoneId)+'/'+get('actor',stage.actorId).key+'/'+stage.talk
  stages.set(key,stage)
}
export const stageAt=(zone,actor,talk)=>stages.get(zone+'/'+actor+'/'+talk)
export function pointLabel(zone,id,when=''){
  const point=points.get(zone+'/'+id)
  if(!point)return
  return signs.get(point.id+'/'+when)??point.label??(point.toId?get('zone',point.toId).name:undefined)
}

const prioritized=name=>[...rows(name)].sort((a,b)=>a.priority-b.priority)
export const exits=Object.freeze(Object.fromEntries(rows('zone').map(({key,id})=>{
  const links=[]
  for(const exit of prioritized('mapExit')){
    const point=get('mapPoint',exit.pointId)
    if(point.zoneId===id)links.push(Object.freeze({...exit,to:areaOf(point.toId)}))
  }
  return [key,Object.freeze(links)]
})))
export const isTown=zone=>zones[zone]?.region==='town'
export const footways=Object.freeze(Object.fromEntries(Object.entries(exits).map(([zone,links])=>
  [zone,Object.freeze(Object.fromEntries(links.filter(link=>link.passage==='foot').map(link=>[link.to,link.direction])))]
)))
export const visits=Object.freeze(Object.fromEntries(prioritized('townVisit').map(visit=>{
  const point=get('mapPoint',visit.pointId)
  return [point.key,Object.freeze({...visit,area:areaOf(point.zoneId),label:point.label})]
})))
export const districts=Object.freeze(Object.fromEntries(rows('zone').filter(z=>isTown(z.key)).map(z=>{
  const stops=[]
  for(const {pointId,label} of prioritized('townStop')){
    const point=get('mapPoint',pointId)
    if(point.zoneId===z.id)stops.push(Object.freeze([point.key,label]))
  }
  return [z.key,Object.freeze(stops)]
})))

const copy=new Map(rows('townCopy').map(item=>[item.key,item.text]))
export function mapText(key,params={}){
  const text=copy.get(key)
  if(!text)throw new Error('缺少地图文案 '+key)
  return text.replace(/\{(\w+)\}/g,(_,field)=>{
    if(!Object.hasOwn(params,field))throw new Error('缺少地图文案参数 '+key+'.'+field)
    return params[field]
  })
}
