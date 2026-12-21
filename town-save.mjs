import {entries,tunes} from './fieldbook.mjs'
import {projects,additions} from './town.mjs'
import {longStory} from './long-story.mjs'
import {flecks} from './flecks.mjs'
import {districtNames} from './lanes.mjs'
const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
const int=(n,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=0&&n<=max
const list=(a,max,valid)=>Array.isArray(a)&&a.length<=max&&a.every(valid)
const unique=(a,max,valid)=>list(a,max,valid)&&new Set(a).size===a.length
const dict=(x,valid)=>obj(x)&&Object.entries(x).every(([key,value])=>valid(value,key))
const area=v=>typeof v==='string'&&Object.hasOwn(districtNames,v)
const small=v=>typeof v==='string'&&v.length<=400
export function validTown(s){
 const t=s.town
 if(t===undefined)return true
 if(!obj(t)||!int(t.day,s.days)||!int(t.river,3)||!int(t.dry,6)||!small(t.bulletin)||
   !dict(t.prices,n=>int(n,160)&&n>=50)||!dict(t.flow,n=>int(n+1,3))||
   !dict(t.works,(b,k)=>b===true&&(Object.hasOwn(projects,k)||Object.hasOwn(additions,k)))||
   !dict(t.work,(n,k)=>Object.hasOwn(projects,k)&&int(n,projects[k][4]))||
   !dict(t.help,(d,k)=>Object.hasOwn(projects,k)&&int(d,s.days))||!dict(t.sold,n=>int(n))||
   !dict(t.chapters,(n,k)=>int(n,1)&&String(+k)===k&&int(+k,longStory.length-1)&&Math.floor(+k/10)<=s.stageIndex)||
   !list(t.choices,15,n=>n===null||int(n,4))||!list(t.history,8,small)||
   !unique(t.flecks,flecks.length,n=>int(n,flecks.length-1))||
   !unique(t.finds,entries.length,v=>entries.includes(v))||!int(t.matches)||!int(t.walks)||
   !unique(t.music,tunes.length,i=>int(i,tunes.length-1))||
   !list(t.album,8,p=>obj(p)&&int(p.day,s.days)&&area(p.area)&&typeof p.sketch==='boolean'&&typeof p.image==='string'&&p.image.length<=23500&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(p.image)))return false
 if(s.walk&&Object.hasOwn(additions,s.walk.room)&&!t.works[s.walk.room])return false
 const p=t.pets
 return p===null||obj(p)&&['cat','dog'].includes(p.type)&&typeof p.name==='string'&&!!p.name.trim()&&p.name.length<=16&&
   typeof p.follow==='boolean'&&int(p.fed+1,s.days+1)&&int(p.bond,100)&&unique(p.visited,23,area)
}
