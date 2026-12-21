import {dietDefaults,enabled,foragePoint,forage,fairTable,lunchChoices,setMinute,overnight,mealText} from '../systems/life/diet.mjs'
import {canDine,diningDefaults} from '../systems/travel/noodle.mjs'
import {seedShopDefaults,canShopSeeds,canRepay,repaySeeds,canRescue,seedText} from '../systems/farming/seed-shop.mjs'
import {feedback} from '../data/feedback.mjs'
import {configDefaults} from '../save/config-save.mjs'
import {lessonCrop,basket} from '../data/catalog.mjs'
import {morning,morningNodes} from '../systems/story/morning.mjs'
import {grant} from '../systems/reward/rewards.mjs'
import {emptyPlot,full,nextJob,settleFarm,farm} from '../systems/farming/farming.mjs'
export {farm,nextJob,quote,full} from '../systems/farming/farming.mjs'
export {useItem} from '../systems/inventory/inventory.mjs'
export {restore} from '../save/restore.mjs'
import {scenes} from '../world/geography.mjs'
import {dialogue} from '../systems/story/story.mjs'
import {selectedEffect,careerDialogue} from '../systems/story/conversations.mjs'
import {careerDefaults,beginCareer,careerVisit,finishCareer,approachNoodles} from '../systems/career/introductions.mjs'
import {careerRule,ct} from '../data/career.mjs'
import {materials,pace,plotCount,initialCash,pondText,gatherItems,opening} from '../data/data.mjs'
import {lifeDefaults,reflect,rise,dateOf,record} from '../systems/life/life.mjs'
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
    intro:false,harvests:0,paid:0,lastMeal:0,trip:tripDefaults(),walks:walkDefaults(),...lifeDefaults(),...dietDefaults(),dining:diningDefaults(),
    seedShop:seedShopDefaults(),career:careerDefaults()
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
  if(Object.hasOwn(careerDialogue,name)){
    if(lines[s.line][2]&&choice!==0&&choice!==1)return
    if(s.line+1<lines.length){s.line++;return}
    say(s,'')
    return finishCareer(s,name,choice)
  }
  if(lines[s.line][2]){
    const result=selectedEffect(s,choice)
    if(name==='seedReturn'&&(result==='returnSeed'||result==='waitSeed')){
      say(s,'')
      if(result==='waitSeed')return talkToChief(s)
      if(!repaySeeds(s))return seedText('seedTipLater')
      say(s,'seedThanks')
      return
    }
    if(result==='truth'||result==='away')s.trip.city=result
    else if(result==='holiday'||result==='unsure')s.answer=result==='holiday'?0:1
    else return
  }
  if(s.line+1<lines.length){
    if(name==='morning')return enterMorning(s,s.line+1)
    s.line++
    return
  }
  say(s,'')
  if(Object.hasOwn(places,name)){
    const result=finishWalk(s,name)
    return careerVisit(s,name)??result
  }
  reflect(s,name,name==='morning'?morning.journal:undefined)
  switch(name){
    case 'arrival':s.phase='door';break
    case 'door':s.phase='gather';record(s,ct('noteWelcome'));return ready(s)?feedback('repairReady'):feedback('repairHint')
    case 'morning':s.phase=morning.finishPhase;return morning.hint
    case 'taught':s.phase='free';s.minute=pace.freeStart;return feedback('villageOpen')+' '+mealText('freeHint')
    case 'teacher':s.met=true;s.meetDay=s.day;return feedback('boatPacked')
    case 'echo':s.echo=true;break
    default:{
      const result=afterTripLine(s,name,enter,sleep)
      if(!s.talk&&!s.trip.pending)careerVisit(s,name)
      return result
    }
  }
}
export function block(s,to){
  if(inTown(s.zone)&&inTown(to))return s.trip.stage==='done'||to===s.zone?'':feedback('townLocked')
  if(inTown(to))return tripBlock(s,'town')
  if(inTown(s.zone))return tripBlock(s,'station')
  if(s.day===1){
    if(to==='farm'||to==='center')return feedback('repairFirst')
    if(s.night)return s.phase==='dinner'?feedback('nightCook'):feedback('nightSleep')
    if(to==='room'&&s.phase!=='gather')return feedback('chiefFirst')
    if(to==='room'&&!ready(s))return feedback('boardsShort')
  }
  if(s.day>=2&&s.phase!=='free'&&['station','center','hill'].includes(to))return feedback('lessonFirst')
  return ''
}
export function visible(s,id){
  if(id==='ownShop')return s.trip.stage==='done'
  if(id==='lamp')return ['home','done'].includes(s.trip.stage)
  if(id==='rod')return canScoop(s)
  if(id===foragePoint&&enabled(s))return s.foragedDay!==s.day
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
    s.phase='dinner';s.night=true;s.minute=pace.dinner;enter(s,'room','start');say(s,'hungry')
    reflect(s,'repair',feedback('repairJournal'))
  }else if(kind==='cook'&&s.phase==='dinner'&&s.zone==='room'){
    s.phase='sleep';s.lastMeal=1;say(s,'night')
    reflect(s,'meal',feedback('dinnerJournal'))
  }
}
export function tick(s,seconds){
  if(s.phase!=='free'||s.talk||s.trip.pending)return
  setMinute(s,Math.min(inTown(s.zone)?bus.lastBack:pace.dayEnd,s.minute+seconds*pace.dayRate))
  evening(s)
}
export function sleep(s){
  if(s.talk||s.trip.pending||s.zone!=='room'||s.trip.stage==='home'||!['sleep','free'].includes(s.phase))return
  if(evening(s,true))return
  s.day++;s.minute=pace.dayStart;s.night=false
  enter(s,'room','bed')
  if(s.day===2){rise(s);s.phase='morning';say(s,'dawn');return}
  const warning=overnight(s)
  const report=settleFarm(s)
  const festival=dateOf(s).fair
  const invite=festival&&s.trip.chiefPhone?mealText('fairNotice',{festival}):''
  const seed=s.day===careerRule.seedDay&&!s.seedShop.orders?ct('noteThird'):''
  if(seed)record(s,seed)
  return [warning,report,seed,invite].filter(Boolean).join(' ')
}
// 先不递种子仍可留电话、吃百家饭或闲聊。
function talkToChief(s){
  const next=tripAction(s,'chief')
  if(next)return
  if(fairTable(s))return {open:'feast'}
  if(s.phase==='lesson')return {message:feedback('firstPlot',{job:nextJob(s.plots[0])})}
  say(s,s.zone==='farm'?'farmer':'door')
}
export function act(s,id){
  if(s.talk||s.trip.pending||!visible(s,id)||!scenes[s.zone].points.some(p=>p.id===id))return {}
  if(id.startsWith('go-'))return cross(s,id.slice(3))||{}
  if(id.startsWith('plot'))return farm(s,Number(id.slice(4)))
  if(id===foragePoint&&enabled(s))return forage(s)||{}
  if(id==='noodles'&&canDine(s))return approachNoodles(s)?{}:{open:'noodle'}
  if(id==='seedShop'&&canShopSeeds(s))return {open:'seedShop'}
  if(id==='ownShop'&&s.trip.stage==='done')return {open:'lease'}
  if(id==='chief'){
    if(canRepay(s))say(s,'seedReturn')
    else if(canRescue(s))say(s,'seedRescue')
    else return talkToChief(s)||{}
    return {}
  }
  if(materials.includes(id)){
    s.picked.push(id)
    reflect(s,'gather',ready(s)?feedback('gatherJournal'):'')
    return {message:feedback('gathered',{item:gatherItems[id].name})+(ready(s)?'  ·  '+feedback('goBack'):''),sound:'wood',animation:'gather'}
  }
  if(id==='hardware'&&s.walks.seen.includes(id)&&s.career.apprentice)return {open:'bench'}
  if(id==='teacher'&&beginCareer(s,'cookXu'))return {}
  const trip=walkAction(s,id)||tripAction(s,id)
  if(trip)return trip
  switch(id){
    case 'stove':
      if(s.phase==='dinner')return {open:'cook'}
      if(s.day===1&&s.lastMeal===s.day)return {open:'meal',message:feedback('stoveCold')}
      return full(s.produce)?{open:'meal'}:{open:'meal',message:feedback('stoveHint')}
    case 'bed':
      if(s.phase==='sleep'){sleep(s);return {sound:'sleep'}}
      if(s.phase==='free')return {open:'sleep'}
      return {message:s.phase==='dinner'?feedback('hungry'):feedback('wake')}
    case 'teacher':
      if(!s.met)say(s,'teacher')
      else if(!s.echo&&s.day>s.meetDay)say(s,'echo')
      else if(s.giftDay>0&&s.giftDay<s.day&&!s.replied){grant(s,opening.replyId);s.replied=true;say(s,'reply')}
      else if((full(s.produce)&&s.giftDay!==s.day)||lunchChoices(s).length)return {open:'gift'}
      else say(s,'chat')
      break
    case 'crate':return s.phase==='free'?{open:'crate'}:{message:feedback('finishPlot')}
    case 'pond':return {message:pondText[s.day%pondText.length],sound:'water'}
  }
  return {}
}
