import {ct} from '../../data/career.mjs'
import {record} from '../life/life.mjs'
import {atOwnShop} from './shop.mjs'
import {validDraft,additions,layoutVersion} from './fitout-state.mjs'

export * from '../../data/fitout.mjs'
export * from './fitout-layout.mjs'
export {inspect} from './fitout-access.mjs'
export {fitout} from './fitout-state.mjs'

// 只接收草稿中的摆放与装修。价格、收纳数和旧账一律从当前游戏状态重新计算。
// 空铺和暂未打通动线的布局可以保存，营业时再由 inspect 核对。
export function quoteFitout(s,draft){
  if(!atOwnShop(s))return {cost:0,stored:{},buy:{},issue:ct('shopAway')}
  if(!validDraft(draft))return {cost:0,stored:{},buy:{},issue:ct('fitoutInvalid')}
  const shop=s.career.shop
  const {cost,stored,buy}=additions(shop,draft.items)
  if(!Number.isSafeInteger(s.cash)||!Number.isSafeInteger(shop.capital+cost))
    return {cost,stored,buy,issue:ct('fitoutInvalid')}
  return {cost,stored,buy,issue:s.cash<cost?ct('fitoutLack',{gap:cost-s.cash}):''}
}
export function saveFitout(s,draft){
  const {cost,issue,buy}=quoteFitout(s,draft)
  if(issue)return false
  const shop=s.career.shop
  const {wall,floor}=draft
  const items=draft.items.map(({id,type,x,y,v,rot=0})=>({id,type,x,y,v,rot}))
  const bought={...shop.fitout?.bought}
  for(const [type,n] of Object.entries(buy))bought[type]=(bought[type]??0)+n
  const spent=(shop.fitout?.spent??0)+cost
  s.cash-=cost
  shop.capital+=cost
  shop.fitout={grid:layoutVersion,items,wall,floor,bought,spent}
  record(s,ct(cost?'fitoutBought':'fitoutMoved',{cost}))
  return true
}
