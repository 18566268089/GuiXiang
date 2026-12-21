import {rows,byKey} from '../../data/tables.mjs'
import {cropCatalog,cropName,lessonCrop} from '../../data/catalog.mjs'
import {actorName} from '../../data/actors.mjs'
import {record} from '../life/life.mjs'

export const [seedRule]=rows('seedRule')
export const seedOffers=Object.freeze(rows('seedOffer').map(({cropId,price})=>{
  const name=cropName(cropId)
  return Object.freeze({...cropCatalog[name],name,price})
}))
const byName=new Map(seedOffers.map(item=>[item.name,item]))
const cropIds=new Set(rows('crop').map(c=>String(c.id)))
const cheapest=Math.min(...seedOffers.map(item=>item.price))
export const canAffordSeed=s=>s.cash>=cheapest
const integer=n=>Number.isSafeInteger(n)&&n>=0
const dictionary=o=>o!==null&&typeof o==='object'&&!Array.isArray(o)
export const seedText=(key,vars={})=>byKey('seedText',key).text.replace(/\{(\w+)\}/g,(token,k)=>Object.hasOwn(vars,k)?String(vars[k]):token)

// bought 按作物 ID 累计。历史花费不按今天的价格重算，种子钱和饭钱各记一笔。
export const seedShopDefaults=()=>({orders:0,spent:0,bought:{},loaned:false,debt:0,loanCropId:null,credit:0,repaid:0})
export const boughtSeeds=(s,name)=>s.seedShop.bought[cropCatalog[name]?.id]??0
export const loanCrop=s=>s.seedShop.loanCropId===null?lessonCrop:cropName(s.seedShop.loanCropId)
export const keptPurchase=s=>Object.values(s.seedShop.bought).reduce((sum,n)=>sum+n,0)>s.seedShop.repaid+s.seedShop.debt
export function loadSeedShop(s){
  if(!Object.hasOwn(s,'seedShop'))s.seedShop=seedShopDefaults()
  const m=s.seedShop
  if(!dictionary(m)||!dictionary(m.bought)||typeof m.loaned!=='boolean'||
    ![m.spent,m.orders,m.debt,m.credit,m.repaid].every(integer))return false
  let count=0
  for(const [id,n] of Object.entries(m.bought)){
    if(!cropIds.has(id)||!integer(n)||!n)return false
    count+=n
  }
  if(!integer(count)||m.orders>count||m.spent<count||Boolean(m.orders)!==Boolean(count)||
    Boolean(m.orders)!==Boolean(m.spent))return false
  if(m.orders&&!['out','box','met','back','home','done'].includes(s.trip?.stage))return false
  if(m.loaned!==Boolean(m.debt||m.repaid)||m.loaned&&(!s.harvests||s.phase!=='free'))return false
  if(!integer(m.repaid+m.debt)||m.repaid+m.credit>count)return false
  if(m.debt?!integer(m.loanCropId)||!cropIds.has(String(m.loanCropId)):m.loanCropId!==null)return false
  return m.credit<=m.debt&&m.credit<=boughtSeeds(s,loanCrop(s))
}

export const canShopSeeds=s=>s.phase==='free'&&s.zone==='town'&&!s.talk&&!s.trip.pending&&
  ['out','box','met','done'].includes(s.trip.stage)

// 只保存报价时的副本，付款时再验一次。本地换档、重复提交或改界面上的金额均不能沿用旧报价。
const tickets=new WeakMap()
function checkCart(s,cart){
  const bad=key=>({total:0,count:0,reason:seedText(key)})
  if(!canShopSeeds(s))return bad('seedCartAway')
  if(!dictionary(cart))return bad('seedCartChanged')
  let total=0,count=0
  const m=s.seedShop
  for(const [name,n] of Object.entries(cart)){
    const item=byName.get(name)
    if(!item||!integer(n))return bad('seedCartChanged')
    count+=n
    total+=n*item.price
    if(!integer(count)||!integer(total)||!integer(s.seeds[name]+n)||!integer(boughtSeeds(s,name)+n))return bad('seedCartFull')
  }
  const reason=!count?seedText('seedCartEmpty'):
    count>seedRule.orderLimit?seedText('seedCartLimit',{limit:seedRule.orderLimit}):
    !integer(m.spent+total)||!integer(m.orders+1)?seedText('seedCartFull'):
    total>s.cash?seedText('seedCartShort',{gap:total-s.cash}):''
  return {total,count,reason}
}
export function quoteSeeds(s,cart){
  const snapshot=dictionary(cart)?{...cart}:null
  const quote=checkCart(s,snapshot)
  if(!quote.reason)tickets.set(quote,{owner:s,day:s.day,orders:s.seedShop.orders,cart:snapshot})
  return quote
}
export function buySeeds(s,quote){
  const t=tickets.get(quote),m=s.seedShop
  if(!t||t.owner!==s||quote.reason||t.day!==s.day||t.orders!==m.orders)return false
  const {total,count,reason}=checkCart(s,t.cart)
  if(reason||total!==quote.total||count!==quote.count)return false
  const lines=[]
  for(const [name,n] of Object.entries(t.cart)){
    if(!n)continue
    const {id,seedName}=byName.get(name)
    m.bought[id]=boughtSeeds(s,name)+n
    s.seeds[name]+=n
    if(id===m.loanCropId)m.credit=Math.min(m.debt,m.credit+n)
    lines.push(seedText('seedBuyLine',{seed:seedName,count:n}))
  }
  s.cash-=total
  m.spent+=total
  m.orders++
  tickets.delete(quote)
  record(s,seedText('seedBuyLog',{goods:lines.join('、'),cost:total}))
  return true
}

const inField=s=>s.zone==='farm'&&s.phase==='free'&&s.harvests>0&&!s.trip.pending
const loanInfo=(name,count)=>({chief:actorName('chief'),seed:cropCatalog[name].seedName,count})
export const lowSeedStock=s=>Object.values(s.seeds).reduce((sum,n)=>sum+n,0)<=seedRule.lowStock
export const canBorrow=s=>inField(s)&&!s.trip.kettle&&!s.seedShop.loaned&&lowSeedStock(s)
export const needsRescue=s=>s.phase==='free'&&s.trip.kettle&&!canAffordSeed(s)&&
  [s.seeds,s.produce,s.crate].every(bag=>!Object.values(bag).some(Boolean))&&
  !s.plots.some(p=>p.stage==='growing'||p.stage==='ripe')
export const canRescue=s=>inField(s)&&needsRescue(s)

export function seedHint(s){
  if(needsRescue(s))return seedText('seedTipRescue')
  if(s.seedShop.debt){
    const missing=missingForLoan(s)
    return seedText(missing?'seedTipDue':'seedTipReady',{debt:s.seedShop.debt,seed:cropCatalog[loanCrop(s)].seedName,missing})
  }
  return seedText(!s.harvests?'seedTipEmpty':s.zone==='town'?'seedTipTown':'seedTipVillage')
}

function lend(s,n,log){
  const m=s.seedShop,name=loanCrop(s)
  if(!integer(m.repaid+m.debt+n)||!integer(s.seeds[name]+n))return false
  s.seeds[name]+=n
  if(!s.seeds[s.seed])s.seed=name
  m.loaned=true
  m.debt+=n
  m.loanCropId=cropCatalog[name].id
  // 救急时原库存已用尽。此前买过又种掉的部分不能拿刚借到的种子抵还。
  m.credit=0
  record(s,seedText(log,{...loanInfo(name,n),debt:m.debt}))
  return true
}
export const issueLoan=s=>!s.talk&&canBorrow(s)&&lend(s,seedRule.loanCount,'seedLoanLog')
export const rescueSeeds=s=>!s.talk&&canRescue(s)&&lend(s,seedRule.rescueCount,'seedRescueLog')

// 必须买过足量同种种子，并且眼下确实有货。可以买几次一起还。
export const missingForLoan=s=>s.seedShop.debt-Math.min(s.seedShop.credit,s.seeds[loanCrop(s)])
export const canRepay=s=>inField(s)&&s.seedShop.debt>0&&!missingForLoan(s)
export function repaySeeds(s){
  if(s.talk||!canRepay(s))return false
  const m=s.seedShop,name=loanCrop(s)
  s.seeds[name]-=m.debt
  record(s,seedText('seedRepaidLog',loanInfo(name,m.debt)))
  m.repaid+=m.debt
  m.debt=m.credit=0
  m.loanCropId=null
  return true
}
