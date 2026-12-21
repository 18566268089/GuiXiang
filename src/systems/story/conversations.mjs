import {rows,get,related} from '../../data/tables.mjs'
import {careerRule} from '../../data/career.mjs'
import {actor,actorName} from '../../data/actors.mjs'
import {lessonCrop,cropCatalog,pumpkin,radish,choy} from '../../data/catalog.mjs'
import {bus} from '../../data/travel.mjs'
import {seedRule,canBorrow,loanCrop,boughtSeeds,keptPurchase} from '../farming/seed-shop.mjs'

// 表中只填写条件标识，判断规则留在程序里。一个次序可放多个互斥版本。
const seen=(s,key)=>s.walks.seen.includes(key)
const choyOnly=s=>{
  const goods=s.trip.sale?.goods
  return goods?.[choy]===1&&Object.values(goods).filter(Boolean).length===1
}
const conditions={
  需要借种:canBorrow, 自有余种:s=>!canBorrow(s),
  种子待还:s=>s.seedShop.debt>0, 没有借种:s=>s.seedShop.debt===0,
  买过南瓜籽:s=>boughtSeeds(s,pumpkin)>0,
  另买种子:s=>!boughtSeeds(s,pumpkin)&&keptPurchase(s),
  只还种子:s=>!boughtSeeds(s,pumpkin)&&!keptPurchase(s),
  待取件:s=>s.trip.stage==='notice', 非待取件:s=>s.trip.stage!=='notice',
  已吃晚饭:s=>s.lastMeal===s.day, 没吃晚饭:s=>s.lastMeal!==s.day,
  向陈川坦白:s=>s.trip?.city==='truth', 向陈川回避:s=>s.trip?.city!=='truth',
  炒过菜心:s=>s.trip.fried, 未炒菜心:s=>!s.trip.fried,
  只卖一把菜心:choyOnly, 其他交易:s=>!choyOnly(s),
  取件后重游:s=>s.trip.stage==='done', 初次进镇:s=>s.trip.stage!=='done',
  村长接站:s=>s.trip.pickup==='chief', 老师接站:s=>s.trip.pickup==='xu',
  自己回去:s=>!['chief','xu'].includes(s.trip.pickup),
  车票垫灯:s=>s.trip.foot==='ticket', 纸片垫灯:s=>s.trip.foot!=='ticket',
  初访:(s,key)=>!seen(s,key), 重访:seen,
  重访带橡胶皮:(s,key)=>seen(s,key)&&s.walks.rubber,
  重访已用橡胶皮:(s,key)=>seen(s,key)&&!s.walks.rubber,
  重访未到傍晚:(s,key)=>seen(s,key)&&s.minute<bus.teaWarn,
  重访已到傍晚:(s,key)=>seen(s,key)&&s.minute>=bus.teaWarn,
  初访纸船到岸:(s,key)=>!seen(s,key)&&s.echo,
  初访纸船未到岸:(s,key)=>!seen(s,key)&&!s.echo,
  一晚成熟:()=>cropCatalog[lessonCrop].nights===1, 多晚成熟:()=>cropCatalog[lessonCrop].nights>1,
  答假期:s=>s.answer!==1, 答迷茫:s=>s.answer===1,
  隔天再见:s=>s.day===s.meetDay+1, 多日再见:s=>s.day!==s.meetDay+1,
  赠南瓜:s=>s.lastGift===pumpkin, 赠萝卜:s=>s.lastGift===radish,
  赠其他菜:s=>s.lastGift!==pumpkin&&s.lastGift!==radish,
  纸船未到岸:s=>!s.echo,
  闲谈甲:s=>s.echo&&s.day%3===0, 闲谈乙:s=>s.echo&&s.day%3===1, 闲谈丙:s=>s.echo&&s.day%3===2,
  日序甲:s=>s.day%3===0, 日序乙:s=>s.day%3===1, 日序丙:s=>s.day%3===2,
  第三天:s=>s.day===3, 第三天后:s=>s.day!==3,
  遇见老师:s=>s.met, 未遇老师:s=>!s.met
}
const substitutions={
  fee:()=>careerRule.repairFee,share:()=>rows('shopRule')[0].partnerFee,
  loanCount:()=>seedRule.loanCount,lessonSeed:s=>cropCatalog[loanCrop(s)].seedName,
  seedDebt:s=>s.seedShop.debt,rescueCount:()=>seedRule.rescueCount,
  playerName:()=>actor('player').fullName,chief:()=>actorName('chief'),
  teacher:()=>actorName('teacher'),noodles:()=>actorName('noodles'),
  lessonCrop:()=>lessonCrop,lessonNights:()=>cropCatalog[lessonCrop].nights,
  lastMeeting:s=>s.day===s.meetDay+1?'昨天':'上回',lastGift:s=>s.lastGift,
  pumpkin:()=>pumpkin,radish:()=>radish,choy:()=>choy,pumpkinSeed:()=>cropCatalog[pumpkin].seedName
}
const format=(text,s)=>text.replace(/\{(\w+)\}/g,(_,key)=>substitutions[key](s))
const segments=new Map()
const options=new Map()
for(const {id,key,partnerId} of rows('dialogueSegment')){
  const lines=[...related('dialogueLine','segmentId',id)].sort((a,b)=>a.step-b.step)
  segments.set(key,{lines,partner:partnerId===null?null:get('actor',partnerId).key})
  for(const line of lines){
    const list=related('dialogueChoice','lineId',line.id)
    if(list.length)options.set(line.id,[...list].sort((a,b)=>a.position-b.position))
  }
}
// 手艺对白沿用现有翻页、立绘和稳定行号。每段末尾最多一次二选一。
const careerKeys=new Set(rows('careerLine').map(line=>line.scene))
for(const key of careerKeys){
  const lines=[...related('careerLine','scene',key)].sort((a,b)=>a.step-b.step)
  const other=lines.find(line=>line.actorId&& !['player','thought'].includes(get('actor',line.actorId).key))
  segments.set(key,{lines,partner:other?get('actor',other.actorId).key:null})
  for(const line of lines)if(line.yes)options.set(line.id,[{label:line.yes},{label:line.no}])
}
export const careerDialogue=Object.fromEntries([...careerKeys].map(key=>[key,s=>activeLines(s,key).map(row=>words(row,s))]))
export function activeLines(s,key=s.talk){
  const segment=segments.get(key)
  if(!segment)return []
  return segment.lines.filter(line=>!line.condition||conditions[line.condition](s,key))
}
export const currentCue=s=>activeLines(s)[s.line]?.cue
export const hasCue=(s,cue)=>activeLines(s).some((row,i)=>i<=s.line&&row.cue===cue)
export const partnerOf=key=>key==='morning'?'chief':segments.get(key)?.partner
export function selectedEffect(s,position){
  if(!Number.isInteger(position)||position<0)return
  return options.get(activeLines(s)[s.line]?.id)?.[position]?.effect
}
function words(row,s){
  const name=row.actorId===null?'':get('actor',row.actorId).name
  const answers=options.get(row.id)
  return answers?[name,'',answers.map(a=>a.label)]:[name,format(row.text,s)]
}
export function chapterDialogue(chapter){
  return Object.freeze(Object.fromEntries(rows('dialogueSegment')
    .filter(row=>row.chapter===chapter)
    .map(({key})=>[key,s=>activeLines(s,key).map(row=>words(row,s))])))
}
