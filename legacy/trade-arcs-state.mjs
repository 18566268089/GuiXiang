import {paths,tradeTuning as T} from './trade-arcs-data.mjs'
import {catalog} from './shop-catalog.mjs'
import {world} from './world-data.mjs'

// 只在真实交付、播种、入住或修理后写入。旧存档不会因为已经有店而补发首单回忆。
const stages={tomorrow:1,letter:1,work:2,echo:3,returned:3,done:4}
const record=v=>v&&typeof v==='object'&&!Array.isArray(v)
const nat=n=>Number.isSafeInteger(n)&&n>=0
const pair=n=>n===0||n===1
const original=(s,id)=>s.generation===1&&s.social?.byId?.[paths[id].friend]?.arrival===0
const stamp=s=>[s.days,s.minute]
const echo=a=>a?.phase==='echo'||a?.phase==='returned'||a?.phase==='done'
export const describes=(id,a,key)=>id==='food'?paths[id][key][a.first]:paths[id][key]
export const branch=a=>a.actual??a.choice
export const working=(s,id)=>s.arcs?.[id]?.phase==='work'&&original(s,id)
export const needsKitchen=s=>working(s,'food')
export const needsRepair=s=>working(s,'craft')
export const currentArcs=s=>Object.entries(s?.arcs||{}).filter(([id])=>
  Object.hasOwn(paths,id)&&original(s,id)&&!s.business?.shops?.[id]?.scene?.retired)

export function validArcs(s){
  if(s?.arcs===undefined)return true
  if(!record(s.arcs))return false
  return Object.entries(s.arcs).every(([id,a])=>{
    if(!Object.hasOwn(paths,id)||!record(a)||!Object.hasOwn(stages,a.phase)||
      !nat(a.day)||!nat(a.index)||!catalog(id)[a.index]||!s.business?.shops?.[id]?.count||
      !pair(a.first)||id!=='food'&&a.first!==0||!Array.isArray(a.dates)||
      Object.keys(a).some(k=>!['phase','day','index','first','choice','actual','crop','dates'].includes(k)))return false
    const n=stages[a.phase]
    if(a.dates.length!==n||!a.dates.every((v,i)=>Array.isArray(v)&&v.length===2&&nat(v[0])&&v[0]<=s.days&&
      nat(v[1])&&v[1]>=world.wake&&v[1]<=world.bedtime&&(!i||v[0]>a.dates[i-1][0]||
        i===2&&v[0]===a.dates[i-1][0]&&v[1]>=a.dates[i-1][1]))||a.day!==a.dates[0][0])return false
    if(n<2?a.choice!==undefined:!pair(a.choice))return false
    if(id==='food'&&n>=3?!pair(a.actual):a.actual!==undefined)return false
    if(id==='garden'&&n>=3&&a.choice===0?!nat(a.crop)||!catalog(id)[a.crop]:a.crop!==undefined)return false
    if(id==='food'){
      const shop=s.business.shops.food
      if(!shop.scene?.yanVisits||!(a.first?shop.scene.radio:shop.scene.box))return false
      if(n>=3&&(shop.scene.yanVisits<2||!(a.actual?shop.scene.radio:shop.scene.box)))return false
    }
    return (a.phase!=='letter'||s.days>a.day)&&(a.phase!=='returned'||s.days>a.dates[2][0])
  })
}
export function startTrade(s,id,index,first=0){
  if(!original(s,id)||s.arcs?.[id]||!s.business.shops[id]?.count||!catalog(id)[index])return ''
  const a={phase:'tomorrow',day:s.days,index,first,dates:[stamp(s)]}
  ;(s.arcs??={})[id]=a
  return describes(id,a,'opening')
}
export function arcMorning(s){
  const notes=[]
  for(const [id,a] of currentArcs(s)){
    if(s.days<=a.dates.at(-1)[0])continue
    if(a.phase==='tomorrow'){
      a.phase='letter'
      notes.push(describes(id,a,'morning'))
    }else if(a.phase==='echo'){
      a.phase='returned'
      notes.push(paths[id].echo[branch(a)])
    }
  }
  return notes
}
export function promiseTrade(s,id,choice){
  const a=s.arcs?.[id]
  if(!pair(choice)||a?.phase!=='letter'||!original(s,id))return ''
  a.phase='work';a.choice=choice;a.dates.push(stamp(s))
  if(id==='garden')for(const [key,n] of Object.entries(T.gift))s.bag[key]=(s.bag[key]||0)+n
  return paths[id].choices[choice][2]
}
export function finishTradeWork(s,id,value){
  if(!working(s,id))return ''
  const a=s.arcs[id]
  if(id==='food'){
    if(!pair(value))return ''
    a.actual=value
  }
  if(id==='garden'&&a.choice===0){
    if(!nat(value)||!catalog(id)[value])return ''
    a.crop=value
  }
  a.phase='echo';a.dates.push(stamp(s))
  return workResult(id,a)+' '+paths[id].effect[branch(a)]
}
export function closeTrade(s,id){
  const a=s.arcs?.[id]
  if(a?.phase!=='returned'||!original(s,id))return ''
  a.phase='done';a.dates.push(stamp(s))
  return paths[id].memory[branch(a)]
}
function workResult(id,a){
  const lead=id==='garden'&&a.choice===0?'选了'+catalog('garden')[a.crop].item+'。':
    id==='food'&&a.actual!==a.choice?'临时换了个安排。':''
  return lead+paths[id].worked[branch(a)]
}
function recent(s,day){
  let line='',last=-1
  for(const [id,a] of Object.entries(s?.arcs||{})){
    if(!Object.hasOwn(paths,id)||!Array.isArray(a?.dates))continue
    a.dates.forEach(([d,m],i)=>{
      const at=d*1440+m
      if(day!==undefined&&d!==day||at<last)return
      last=at
      const p=paths[id]
      line=i===0?describes(id,a,'opening'):i===1?p.choices[a.choice][2]:
        i===2?workResult(id,a):p.memory[branch(a)]
    })
  }
  return line
}
export const tradeFeedback=(s,day=s.days)=>recent(s,day)
export const tradeMemory=s=>recent(s)

// 约定实做后传给报价。改变工序本身；不会在事后补发一笔与账本脱节的现金。
export function applyTradition(s,id,row,channel,notes){
  const a=s.arcs?.[id],p=paths[id]
  if(!echo(a))return
  const which=branch(a),first=which===0
  let applies=false
  if(id==='food')applies=channel===(first?'box':'local')
  if(id==='garden')applies=true
  if(id==='inn')applies=first?row.nights===1:row.nights>1
  if(id==='craft')applies=first?['cut','join'].includes(row.task):row.index===0||row.task==='stitch'
  if(id==='flower')applies=first?row.task==='wrap':['pot','arch'].includes(row.task)
  if(!applies)return
  if(id==='garden'&&first)row.partnerCrop=true
  else if(id==='food'||first&&['inn','craft'].includes(id)||id==='flower'&&!first)row.time-=T.minutes[id]
  else row.pay+=T.pay[id]
  notes.push(p.effect[which])
}
export function repairSpec(s){
  if(!needsRepair(s))return null
  const a=s.arcs.craft
  return {task:a.choice?'stitch':'cut',title:a.choice?'缝好软布套':'修圆旧提把',
    guest:'顾木生的纸条',words:a.choice?'旧布和线都放在盒子里，收好最后那个线头。':'照着我描的线下刀，别把提把削薄了。',
    summary:paths.craft.effect[a.choice],...T.repair}
}
