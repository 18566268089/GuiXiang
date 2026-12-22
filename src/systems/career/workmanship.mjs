import {rows} from '../../data/tables.mjs'
import {dietRule} from '../life/diet.mjs'
import {record} from '../life/life.mjs'

const [rule]=rows('shopRule')
const labels=['欠佳','普通','优良','精品']
const recipes=new Set(rows('careerDish').map(r=>r.key))
const plans=new Set(rows('blueprint').map(r=>r.key))
const validKey=(trade,id)=>trade==='cook'?recipes.has(id):trade==='craft'&&plans.has(id)
const trades=['cook','craft']
const count=n=>Number.isSafeInteger(n)&&n>=0
export function experience(s,trade){
  const c=s.career
  return trade==='cook'?c.shop.served:Object.values(c.made).reduce((n,x)=>n+x,0)
}
export function studio(s,trade){
  const n=experience(s,trade),data=s.career.studios?.[trade],level=data?.level||0
  return {n,level,practice:dietRule.practice,fee:rule.serviceFee*(level+1),
    need:level?rule.practice:dietRule.practice,spent:data?.spent||0,
    special:data?.special,last:data?.last,best:data?.best||{},trained:data?.trained||0}
}
export function validStudios(s){
  const v=s.career.studios
  if(v===undefined)return true
  if(!v||typeof v!=='object'||Array.isArray(v))return false
  return Object.entries(v).every(([k,d])=>{
    if(!trades.includes(k)||!d||![0,1,2].includes(d.level)||!count(d.spent)||!count(d.trained)||
      !d.best||typeof d.best!=='object'||Array.isArray(d.best)||!d.last)return false
    const made=id=>validKey(k,id)&&(k==='cook'?s.career.recipes.includes(id):!!s.career.made[id])
    if(d.special!==undefined&&(k!=='cook'||!d.level||!validKey(k,d.special)||!s.career.recipes.includes(d.special)))return false
    if(d.level&&k==='cook'&&!s.career.shop.opened||!experience(s,k))return false
    return made(d.last.id)&&labels.indexOf(d.best[d.last.id])>=labels.indexOf(d.last.grade)&&labels.includes(d.last.grade)&&Number.isSafeInteger(d.last.net)&&
      d.trained<=experience(s,k)&&(!d.trained||d.level===2)&&!!d.level===!!d.spent&&
      Object.entries(d.best).every(([id,g])=>made(id)&&labels.includes(g))
  })
}
export function improve(s,trade){
  if(!trades.includes(trade))return false
  const d=s.career.studios?.[trade],a=studio(s,trade)
  if(!d||a.level>=2||a.n<a.need||s.cash<a.fee||!count(d.spent+a.fee)||
    (trade==='cook'?!s.career.shop.opened||s.zone!=='street':!s.career.apprentice||s.zone!=='street'))return false
  d.level++;d.spent+=a.fee;s.cash-=a.fee
  const msg=(trade==='cook'?'饭铺':'工坊')+(d.level===1?trade==='cook'?'挂上招牌':'添置工位':'招收帮手')+'，花了 '+a.fee+' 元。'
  record(s,msg)
  return msg
}

// 三道关键工序各记 0、1、2 分。结算始终从原始报价和工序结果重算。
export function assess(s,trade,id,work){
  if(!work)return {delta:0,fee:0}
  const {scores,rework,assist,custom}=work
  const d=studio(s,trade)
  if([assist,custom].some(flag=>flag!==undefined&&typeof flag!=='boolean'))return
  if(!Array.isArray(scores)||scores.length!==3||![...scores].every(x=>[0,1,2].includes(x))||
    !count(rework)||rework>1||(rework&&trade!=='craft')||assist&&d.level<2||
    custom&&(id!=='basket'||!d.level)||!(validKey(trade,id)||trade==='cook'&&id==='egg'))return
  const sum=scores.reduce((a,b)=>a+b,0)
  const rank=sum===6?3:sum>=4?2:sum>=2?1:0
  const paid=trade==='cook'||id==='basket'
  const fee=rework*rule.markup
  const delta=paid?[ -rule.regularBonus,0,rule.regularBonus,rule.favoriteBonus ][rank]+
    (custom&&rank>=2?rule.favoriteBonus:0):0
  return {grade:labels[rank],rank,delta,fee}
}
export function remember(s,trade,id,result,net,assist){
  if(!result.grade)return
  const all=s.career.studios??={}
  const d=all[trade]??={level:0,spent:0,best:{},trained:0}
  if(assist)d.trained++
  d.last={id,grade:result.grade,net}
  if(labels.indexOf(d.best[id])<result.rank)d.best[id]=result.grade
}

export function specialize(s,id){
  const d=s.career.studios?.cook
  if(!d?.level||!s.career.shop.opened||s.zone!=='street'||!s.career.recipes.includes(id))return false
  d.special=id
  return true
}
