import {configDefaults} from '../save/config-save.mjs'
import {lessonCrop,basket,pumpkin} from '../data/catalog.mjs'
import {morning,morningNodes} from '../systems/story/morning.mjs'
import {grant} from '../systems/reward/rewards.mjs'
import {emptyPlot,full,nextJob,settleFarm,farm} from '../systems/farming/farming.mjs'
export {farm,nextJob,quote,full} from '../systems/farming/farming.mjs'
export {useItem} from '../systems/inventory/inventory.mjs'
export {restore} from '../save/restore.mjs'
import {scenes} from '../world/geography.mjs'
import {dialogue} from '../systems/story/story.mjs'
import {materials,pace,plotCount,initialCash,pondText} from '../data/data.mjs'
import {lifeDefaults,reflect,rise} from '../systems/life/life.mjs'
import {tripDefaults,tripBlock,tripAction,tripMove,canScoop,reenter,afterTripLine,evening,bus} from '../systems/travel/trip.mjs'
import {walkDefaults,visitArea,walkAction,places,finishWalk,inTown,onBus} from '../systems/travel/town-walk.mjs'


export const ready=s=>s.picked.length===materials.length
export const clock=s=>s.day===1?(s.night?'夜晚':'白天'):s.phase==='free'?String(Math.floor(s.minute/60)).padStart(2,'0')+'∶'+String(Math.floor(s.minute%60)).padStart(2,'0'):'清晨'
export function newGame(){
  return {
    ...configDefaults(),zone:'station',day:1,phase:'arrival',night:false,minute:pace.dayStart,
    pos:{...scenes.station.spawns.start},dir:'down',picked:[],plots:Array.from({length:plotCount},emptyPlot),
    cash:initialCash,produce:basket(),seeds:basket(),crate:basket(),bamboo:0,seed:lessonCrop,
    talk:'arrival',line:0,answer:-1,met:false,meetDay:0,echo:false,giftDay:0,lastGift:'',replied:false,
    intro:false,harvests:0,paid:0,lastMeal:0,trip:tripDefaults(),walks:walkDefaults(),...lifeDefaults()
  }
}
function enter(s,zone,from=s.zone){
  s.pos={...(scenes[zone].spawns[from]||scenes[zone].spawns.start)}
  s.dir=zone==='room'&&from==='home'?'up':zone==='home'&&from==='center'?'left':from==='station'||zone==='center'?'right':'down'
  s.zone=zone
  visitArea(s,from)
}
function say(s,key){s.talk=key;s.line=0;s.morningNodeId=null}
function enterMorning(s,line){
  const {id,rewardId}=morningNodes[line]
  const notice=rewardId===null?undefined:grant(s,rewardId)
  s.morningNodeId=id
  s.line=line
  return notice
}
export const currentLine=s=>s.talk?dialogue[s.talk](s)[s.line]:null
export function advance(s,choice){
  if(!s.talk)return
  const name=s.talk, lines=dialogue[name](s)
  if(lines[s.line][2]){
    if(choice!==0&&choice!==1)return
    if(name==='request')s.trip.city=choice===0?'truth':'away'
    else s.answer=choice
  }
  if(s.line+1<lines.length){
    if(name==='morning')return enterMorning(s,s.line+1)
    s.line++
    return
  }
  say(s,'')
  if(Object.hasOwn(places,name))return finishWalk(s,name)
  reflect(s,name,name==='morning'?morning.journal:undefined)
  switch(name){
    case 'arrival':s.phase='door';break
    case 'door':s.phase='gather';return ready(s)?'材料齐了，回门前修窗吧。':'去老屋上方的后山找木板和藤条。'
    case 'morning':s.phase=morning.finishPhase;return morning.hint
    case 'taught':s.phase='free';s.minute=pace.freeStart;return '全村都能去了。老屋右边是村中心。'
    case 'teacher':s.met=true;s.meetDay=s.day;return '纸船收进行囊了。'
    case 'echo':s.echo=true;break
    default:return afterTripLine(s,name,enter,sleep)
  }
}
export function block(s,to){
  if(inTown(s.zone)&&inTown(to))return s.trip.stage==='done'||to===s.zone?'':'先取回行李，点亮老屋的灯，下次再来逛吧。'
  if(inTown(to))return tripBlock(s,'town')
  if(inTown(s.zone))return tripBlock(s,'station')
  if(s.day===1){
    if(to==='farm'||to==='center')return '先修缮房屋吧。'
    if(s.night)return s.phase==='dinner'?'天黑了，先去灶台做晚饭吧。':'今晚先好好睡一觉。'
    if(to==='room'&&s.phase!=='gather')return '先跟门口的村长说说话。'
    if(to==='room'&&!ready(s))return '窗板没凑齐，去后山再找找。'
  }
  if(s.day>=2&&s.phase!=='free'&&['station','center','hill'].includes(to))return '先跟村长学完种地吧。'
  return ''
}
export function visible(s,id){
  if(id==='lamp')return ['home','done'].includes(s.trip.stage)
  if(id==='rod')return canScoop(s)
  if(materials.includes(id))return !s.picked.includes(id)&&s.day===1
  if(id==='chief')return s.zone==='farm'||s.phase==='door'||s.phase==='morning'
  return true
}
function cross(s,to){
  if(onBus(s.zone,to))return tripMove(s,to,enter)
  if(to==='room'&&s.day===1){
    if(s.phase==='door'){say(s,'door');return}
    if(ready(s))return {open:'repair'}
  }
  const why=block(s,to)
  if(why)return {message:why}
  const from=s.zone
  enter(s,to)
  reenter(s,from)
  if(s.phase==='morning'&&to==='home'){
    say(s,'morning')
    return {sound:'step',message:enterMorning(s,0)}
  }
  if(s.phase==='lesson'&&to==='farm'&&!s.intro){s.intro=true;say(s,'field')}
  if(to==='center'&&!s.met)say(s,'teacher')
  return {sound:'step'}
}
export function doWork(s,kind){
  if(s.talk)return
  if(kind==='repair'&&s.phase==='gather'&&s.zone==='home'&&ready(s)){
    s.phase='dinner';s.night=true;s.minute=1200;enter(s,'room','start');say(s,'hungry')
    reflect(s,'repair','把三块旧板嵌进窗框。外头起风，窗子没再响。')
  }else if(kind==='cook'&&s.phase==='dinner'&&s.zone==='room'){
    s.phase='sleep';s.lastMeal=1;say(s,'night')
    reflect(s,'meal','回村第一顿晚饭是蛋炒饭。摊开车票，用空碗压住了角。')
  }
}
export function tick(s,seconds){
  if(s.phase!=='free'||s.talk||s.trip.pending)return
  s.minute=Math.min(inTown(s.zone)?bus.lastBack:pace.dayEnd,s.minute+seconds*pace.dayRate)
  s.night=s.minute>=pace.dusk
  evening(s)
}
export function sleep(s){
  if(s.talk||s.trip.pending||s.zone!=='room'||s.trip.stage==='home'||!['sleep','free'].includes(s.phase))return
  if(evening(s,true))return
  s.day++;s.minute=pace.dayStart;s.night=false
  rise(s)
  enter(s,'room','bed')
  if(s.day===2){s.phase='morning';say(s,'dawn');return}
  return settleFarm(s)
}
export function act(s,id){
  if(s.talk||s.trip.pending||!visible(s,id)||!scenes[s.zone].points.some(p=>p.id===id))return {}
  if(id.startsWith('go-'))return cross(s,id.slice(3))||{}
  if(id.startsWith('plot'))return farm(s,Number(id.slice(4)))
  if(materials.includes(id)){
    s.picked.push(id)
    reflect(s,'gather',ready(s)?'三块木板和一捆藤条，修窗的材料齐了。':'')
    return {message:(id==='vine'?'藤条':'木板')+' +1'+(ready(s)?'  ·  齐了，回老屋吧。':''),sound:'wood',animation:'gather'}
  }
  const trip=walkAction(s,id)||tripAction(s,id)
  if(trip)return trip
  switch(id){
    case 'chief':
      if(s.phase==='lesson')return {message:'在左上角这垄地上'+nextJob(s.plots[0])+'。'}
      say(s,s.zone==='farm'?'farmer':'door');break
    case 'stove':
      if(s.phase==='dinner')return {open:'cook'}
      if(s.lastMeal===s.day)return {open:'meal',message:'吃得很饱，灶火也熄了。'}
      return full(s.produce)?{open:'meal'}:{open:'meal',message:'收了菜，带回家就能做饭。'}
    case 'bed':
      if(s.phase==='sleep'){sleep(s);return {sound:'sleep'}}
      if(s.phase==='free')return {open:'sleep'}
      return {message:s.phase==='dinner'?'肚子还空着呢，先做饭吧。':'天亮了，出门看看吧。'}
    case 'teacher':
      if(!s.met)say(s,'teacher')
      else if(!s.echo&&s.day>s.meetDay)say(s,'echo')
      else if(s.giftDay>0&&s.giftDay<s.day&&!s.replied){s.seeds[pumpkin]++;s.replied=true;say(s,'reply')}
      else if(full(s.produce)&&s.giftDay!==s.day)return {open:'gift'}
      else say(s,'chat')
      break
    case 'crate':return s.phase==='free'?{open:'crate'}:{message:'先跟村长把第一垄种好。'}
    case 'pond':return {message:pondText[s.day%pondText.length],sound:'water'}
  }
  return {}
}
