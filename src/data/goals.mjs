import {get,rows} from './tables.mjs'
import {phrase} from './travel.mjs'

const ranked=name=>[...rows(name)].sort((a,b)=>a.rank-b.rank)
export const guides=Object.freeze(ranked('guide').map(row=>Object.freeze({...row,zone:get('zone',row.zoneId).key})))
export const villagePins=Object.freeze(rows('villagePin').map(row=>Object.freeze({...row,zone:get('zone',row.zoneId).key})))
export const [lifeRule]=rows('lifeRule')
export const lifeEvents=Object.freeze(Object.fromEntries(rows('lifeEvent').map(row=>[row.key,row])))
export const neighbors=Object.freeze(ranked('neighbor').map(row=>Object.freeze({
  ...row,name:get('actor',row.actorId).name,zone:row.zoneId===null?'':get('zone',row.zoneId).key
})))
const notes=new Map(rows('lifeNote').map(row=>[row.category+'.'+row.key,row.text]))
export function note(category,key,values){
  const id=category+'.'+key
  if(!notes.has(id))throw new Error('缺少生活手记 '+id)
  return phrase(notes.get(id),values)
}
const news=ranked('newsTip')
export const newsTip=day=>news[day%news.length].text
