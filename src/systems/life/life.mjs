import {lifeRule,lifeEvents} from '../../data/goals.mjs'
import {phrase} from '../../data/travel.mjs'
// 仅沿用旧日历的时令、图章与节名。村里的收成和故事仍由回村篇独立推进。
import {world,seasons} from '../../data/world-data.mjs'
import {locations} from '../../data/data.mjs'

const {seasonDays,fairDay}=world,yearDays=seasonDays*world.seasons.length
const yearInfo={seasonDays,fairDay,seasons:world.seasons,titles:world.seasons.map(n=>seasons[n].fair.title)}
export function dateOf(s){
  const index=s.day-1,day=index%seasonDays+1,season=world.seasons[Math.floor(index%yearDays/seasonDays)]
  const skies=seasons[season].weather
  // 天气只取决于同一份存档里的日期，读档和切区不会重新抽取。
  const weather=s.day<=lifeRule.clearDays?lifeRule.openingWeather:skies[((Math.imul(s.day,0x9e3779b9)>>>0)>>>16)%skies.length]
  return {...yearInfo,season,day,year:Math.floor(index/yearDays)+1,weather,fair:day===fairDay?seasons[season].fair.title:''}
}
export const lifeDefaults=()=>({energy:world.opening.energy,mood:world.opening.mood,readDay:0,photos:0,entries:[]})
export function loadLife(s){
  const defaults=lifeDefaults()
  for(const key in defaults)if(!Object.hasOwn(s,key))s[key]=defaults[key]
  const whole=n=>Number.isSafeInteger(n)&&n>=0
  return whole(s.energy)&&s.energy<=world.opening.energy&&whole(s.mood)&&s.mood<=world.maxMood&&
    whole(s.readDay)&&s.readDay<=s.day&&whole(s.photos)&&Array.isArray(s.entries)&&s.entries.length<=world.journalLimit&&
    s.entries.every(e=>e&&whole(e.day)&&e.day>0&&e.day<=s.day&&typeof e.text==='string'&&e.text.length<=lifeRule.entryLength)
}
export function record(s,text){
  if(!text)return
  // 配表文案替换长名称后也要能再次读档。避免在表情等代理对中间截断。
  if(text.length>lifeRule.entryLength)text=text.slice(0,lifeRule.entryLength-1).replace(/[\uD800-\uDBFF]$/,'')+'…'
  const last=s.entries.at(-1)
  if(last?.day===s.day&&last.text===text)return
  s.entries.push({day:s.day,text})
  if(s.entries.length>world.journalLimit)s.entries.shift()
}
export function reflect(s,event,text=phrase(lifeEvents[event]?.journal)){
  const {energy=0,mood=0}=lifeEvents[event]||{}
  s.energy=Math.max(0,Math.min(world.opening.energy,s.energy+energy))
  s.mood=Math.max(0,Math.min(world.maxMood,s.mood+mood))
  record(s,text)
}
export function rise(s){
  s.energy=world.opening.energy
  s.mood=Math.min(world.maxMood,s.mood+world.nightlyRecovery)
}
export function rememberPhoto(s){
  s.photos++
  reflect(s,'photo',phrase(lifeEvents.photo.journal,{location:locations[s.zone]}))
}
