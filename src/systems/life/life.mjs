import {cropCatalog,pumpkin} from '../../data/catalog.mjs'
// 仅沿用旧日历的时令、图章与节名。村里的收成和故事仍由回村篇独立推进。
import {world,seasons} from '../../data/world-data.mjs'
import {locations} from '../../data/data.mjs'

const {seasonDays,fairDay}=world,yearDays=seasonDays*world.seasons.length
const yearInfo={seasonDays,fairDay,seasons:world.seasons,titles:world.seasons.map(n=>seasons[n].fair.title)}
export function dateOf(s){
  const index=s.day-1,day=index%seasonDays+1,season=world.seasons[Math.floor(index%yearDays/seasonDays)]
  const skies=seasons[season].weather
  // 天气只取决于同一份存档里的日期，读档和切区不会重新抽取。
  const weather=s.day<3?'晴':skies[((Math.imul(s.day,0x9e3779b9)>>>0)>>>16)%skies.length]
  return {...yearInfo,season,day,year:Math.floor(index/yearDays)+1,weather,fair:day===fairDay?seasons[season].fair.title:''}
}
export const lifeDefaults=()=>({energy:world.opening.energy,mood:world.opening.mood,readDay:0,photos:0,entries:[]})
export function loadLife(s){
  const defaults=lifeDefaults()
  for(const key in defaults)if(!Object.hasOwn(s,key))s[key]=defaults[key]
  const whole=n=>Number.isSafeInteger(n)&&n>=0
  return whole(s.energy)&&s.energy<=world.opening.energy&&whole(s.mood)&&s.mood<=world.maxMood&&
    whole(s.readDay)&&s.readDay<=s.day&&whole(s.photos)&&Array.isArray(s.entries)&&s.entries.length<=world.journalLimit&&
    s.entries.every(e=>e&&whole(e.day)&&e.day>0&&e.day<=s.day&&typeof e.text==='string'&&e.text.length<=110)
}
export function record(s,text){
  if(!text)return
  const last=s.entries.at(-1)
  if(last?.day===s.day&&last.text===text)return
  s.entries.push({day:s.day,text})
  if(s.entries.length>world.journalLimit)s.entries.shift()
}
const memories={
  arrival:'趁着站台上没人，把票折起来，悄悄回了村。',
  door:'村长认出了我。我只说是回来放几天假。他扶着窗，让我上后山找木板。',
  taught:'第一垄菜浇透了。村长说，明早就来看看吧。',
  teacher:'和许知书在池塘边折了一只纸船。我们约好明天再见。',
  echo:'纸船漂到了对岸。我终于能跟人说说以后的打算了。',
  reply:'许老师替她母亲捎来了一包'+cropCatalog[pumpkin].seedName+'。'
}
const effects={
  gather:[-2,0],repair:[-8,4],meal:[12,4],
  hoe:[-2,0],sow:[-1,0],water:[-1,0],harvest:[-2,2],gift:[0,4],
  taught:[0,4],teacher:[0,4],echo:[0,4],reply:[0,2]
}
export function reflect(s,event,text=memories[event]){
  const [energy,mood]=effects[event]||[0,0]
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
  record(s,'在'+locations[s.zone]+'留了一张纪念照。')
}
