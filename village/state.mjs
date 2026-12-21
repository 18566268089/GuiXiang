import {scenes,passable} from './geography.mjs'
import {dialogue} from './story.mjs'
import {locations,crops,basket,materials,pace,plotCount,initialCash,pondText} from './data.mjs'
import {lifeDefaults,loadLife,record,reflect,rise} from './life.mjs'
import {tripDefaults,tripBlock,tripAction,tripMove,canScoop,reenter,afterTripLine,evening,bus} from './trip.mjs'
import {loadTrip} from './trip-save.mjs'
import {walkDefaults,visitArea,walkAction,places,finishWalk,loadWalk,inTown,onBus} from './town-walk.mjs'

const emptyPlot=()=>({stage:'wild',crop:null,age:0,wet:false,stake:false})
export const full=b=>Object.values(b).reduce((a,v)=>a+v,0)
export const ready=s=>s.picked.length===materials.length
export const quote=b=>Object.keys(crops).reduce((a,n)=>a+b[n]*crops[n].price,0)
export const nextJob=p=>({wild:'翻土',dug:'播种',growing:p.wet?'查看':'浇水',ripe:'收获'})[p.stage]
export const clock=s=>s.day===1?(s.night?'夜晚':'白天'):s.phase==='free'?String(Math.floor(s.minute/60)).padStart(2,'0')+'∶'+String(Math.floor(s.minute%60)).padStart(2,'0'):'清晨'
export function newGame(){
  return {
    format:'village-1',zone:'station',day:1,phase:'arrival',night:false,minute:pace.dayStart,
    pos:{...scenes.station.spawns.start},dir:'down',picked:[],plots:Array.from({length:plotCount},emptyPlot),
    cash:initialCash,produce:basket(),seeds:basket(),crate:basket(),bamboo:0,seed:'菜心',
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
function say(s,key){s.talk=key;s.line=0}
export const currentLine=s=>s.talk?dialogue[s.talk](s)[s.line]:null
export function advance(s,choice){
  if(!s.talk)return
  const name=s.talk, lines=dialogue[name](s)
  if(lines[s.line][2]){
    if(choice!==0&&choice!==1)return
    if(name==='request')s.trip.city=choice===0?'truth':'away'
    else s.answer=choice
  }
  if(++s.line<lines.length){
    if(name==='morning'&&s.line===3){
      for(const [n,c] of Object.entries(crops))s.seeds[n]=c.seeds
      s.bamboo=2
      return '收到三包种子和两截竹材'
    }
    return
  }
  say(s,'')
  if(Object.hasOwn(places,name))return finishWalk(s,name)
  reflect(s,name)
  switch(name){
    case 'arrival':s.phase='door';break
    case 'door':s.phase='gather';return ready(s)?'材料齐了，回门前修窗吧。':'去老屋上方的后山找木板和藤条。'
    case 'morning':s.phase='lesson';return '往下走，到田垄找村长。'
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
  if(s.phase==='morning'&&to==='home')say(s,'morning')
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
  for(const p of s.plots){
    if(p.stage!=='growing'||!p.wet)continue
    p.wet=false
    if(++p.age>=crops[p.crop].nights)p.stage='ripe'
  }
  if(full(s.crate)){
    s.trip.sale={day:s.day,goods:{...s.crate}}
    s.trip.readSale=false
  }
  s.paid=quote(s.crate);s.cash+=s.paid;s.crate=basket()
  if(s.paid)record(s,'清早收到了竹筐里的菜钱，共 '+s.paid+' 元。')
  const ripe=s.plots.filter(p=>p.stage==='ripe').length
  return [s.paid?'昨晚卖菜收入 '+s.paid+' 元':'',ripe?ripe+' 垄菜可以收了':'新的一天，去田边走走吧。'].filter(Boolean).join('  ·  ')
}
export function farm(s,i){
  const p=s.plots[i],lesson=s.phase==='lesson'
  if(s.talk||s.zone!=='farm'||(!lesson&&s.phase!=='free')||!p)return {}
  if(lesson&&i!==0)return {message:'村长指了指左上角那一垄。'}
  if(p.stage==='wild'){
    p.stage='dug'
    reflect(s,'hoe')
    if(lesson)say(s,'seed')
    return {message:'土翻松了',sound:'hoe',animation:'hoe'}
  }
  if(p.stage==='dug'){
    const n=lesson?'菜心':s.seed
    if(!s.seeds[n])return {open:'seeds'}
    s.seeds[n]--;p.stage='growing';p.crop=n
    reflect(s,'sow','在第 '+(i+1)+' 垄种下了'+n+'。')
    if(lesson)say(s,'water')
    return {message:n+'种子入土了',sound:'letter',animation:'sow'}
  }
  if(p.stage==='growing'){
    if(p.wet)return {message:p.crop+' · 已浇水，还要 '+(crops[p.crop].nights-p.age)+' 晚'+(p.stake?' · 已搭架':'')}
    p.wet=true
    reflect(s,'water')
    if(lesson)say(s,'taught')
    return {message:'泥土浸透了',sound:'water',animation:'water'}
  }
  const n=p.crop,amount=crops[n].yield+Number(p.stake)
  s.produce[n]+=amount;s.seeds[n]++;Object.assign(p,emptyPlot())
  reflect(s,'harvest','收了 '+amount+' 份'+n+'，留了一份种子。')
  if(++s.harvests===1)say(s,'first')
  return {message:n+' +'+amount+'  ·  留种 +1',sound:'harvest',animation:'harvest',crop:n}
}
export function useItem(s,mode,n,i){
  if(s.talk||s.trip.pending||s.phase!=='free')return
  if(mode==='stake'){
    const p=s.plots[i]
    if(s.zone!=='farm'||s.bamboo<2||!p||p.stage!=='growing'||p.stake)return
    s.bamboo-=2;p.stake=true;return '搭好了竹架，收成会多一份。'
  }
  if(!Object.hasOwn(crops,n))return
  if(mode==='seed'&&s.seeds[n]>0){s.seed=n;return '下一垄种'+n}
  if(mode==='unpack'&&s.zone==='farm'&&s.crate[n]>0){s.crate[n]--;s.produce[n]++;return '拿回一份'+n}
  if(!s.produce[n])return
  if(mode==='pack'&&s.zone==='farm'){s.crate[n]++;s.produce[n]--;return '装进一份'+n}
  if(mode==='gift'&&s.zone==='center'&&s.met&&s.giftDay!==s.day){
    record(s,'送了一份自家种的'+n+'给许老师。')
    s.produce[n]--;s.giftDay=s.day;s.lastGift=n;s.replied=false;say(s,'gift');return '送出一份'+n
  }
  if(mode==='meal'&&s.zone==='room'&&s.lastMeal!==s.day){
    if(n==='菜心')s.trip.fried=true
    s.produce[n]--;s.lastMeal=s.day
    reflect(s,'meal','用自家的'+n+'做了一顿饭。')
    return '吃了一碗'+({菜心:'清炒菜心',萝卜:'萝卜汤',南瓜:'南瓜粥'})[n]+'，浑身都暖了。'
  }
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
      else if(s.giftDay>0&&s.giftDay<s.day&&!s.replied){s.seeds.南瓜++;s.replied=true;say(s,'reply')}
      else if(full(s.produce)&&s.giftDay!==s.day)return {open:'gift'}
      else say(s,'chat')
      break
    case 'crate':return s.phase==='free'?{open:'crate'}:{message:'先跟村长把第一垄种好。'}
    case 'pond':return {message:pondText[s.day%pondText.length],sound:'water'}
  }
  return {}
}
export function restore(json){
  try{
    const s=JSON.parse(json),integer=n=>Number.isSafeInteger(n)&&n>=0
    if(!s||s.format!=='village-1'||!Object.hasOwn(scenes,s.zone)||!integer(s.day)||s.day<1||!integer(s.cash))return
    if(!passable(s.zone,s.pos.x,s.pos.y)||!Number.isFinite(s.minute)||!['up','down','left','right'].includes(s.dir))return
    const phases=s.day===1?['arrival','door','gather','dinner','sleep']:s.day===2?['morning','lesson','free']:['free']
    if(!phases.includes(s.phase)||s.day===1&&['farm','center'].includes(s.zone)||s.phase!=='free'&&s.zone==='center')return
    if(!Array.isArray(s.picked)||new Set(s.picked).size!==s.picked.length||s.picked.some(n=>!materials.includes(n)))return
    if(s.minute<pace.dayStart||s.minute>pace.dayEnd||![-1,0,1].includes(s.answer))return
    if([s.night,s.met,s.echo,s.intro,s.replied].some(n=>typeof n!=='boolean'))return
    if(s.night!==(s.minute>=pace.dusk)||s.met!==(s.meetDay>0)||s.meetDay>s.day||s.giftDay>s.day)return
    const zones={arrival:['station'],door:['station','home','hill'],gather:['station','home','hill'],dinner:['room'],sleep:['room'],morning:['room','home'],lesson:['room','home','farm']}
    if(zones[s.phase]&&!zones[s.phase].includes(s.zone))return
    if(s.day===1&&s.night!==(s.zone==='room')||s.phase==='arrival'&&s.talk!=='arrival'||s.phase==='morning'&&s.zone==='home'&&s.talk!=='morning')return
    if(!Array.isArray(s.plots)||s.plots.length!==plotCount||s.plots.some(p=>!['wild','dug','growing','ripe'].includes(p.stage)||typeof p.wet!=='boolean'||typeof p.stake!=='boolean'||!integer(p.age)||(['growing','ripe'].includes(p.stage)?!Object.hasOwn(crops,p.crop):p.crop!==null)))return
    if(!Object.hasOwn(crops,s.seed)||s.lastGift!==''&&!Object.hasOwn(crops,s.lastGift))return
    for(const b of [s.seeds,s.crate,s.produce])if(Object.keys(b).length!==3||Object.keys(crops).some(n=>!integer(b[n])))return
    if(![s.bamboo,s.line,s.harvests,s.meetDay,s.giftDay,s.paid,s.lastMeal].every(integer))return
    if(!loadTrip(s)||!loadWalk(s)||typeof s.talk!=='string'||s.talk&&(!Object.hasOwn(dialogue,s.talk)||!currentLine(s)))return
    if(!loadLife(s))return
    return s
  }catch{return}
}
