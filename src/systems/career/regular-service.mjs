import {regularDishes} from '../../data/career.mjs'
import {slot} from '../cooking/free-cook.mjs'
import {portion} from './pantry.mjs'
import {ingredient,cutName} from '../../data/free-cook.mjs'
import {get} from '../../data/tables.mjs'
import {serviceSetup} from './free-service.mjs'
import {knownDishes,nextGuest,quoteTable,serveTable,shiftIssue} from './shop.mjs'
import {assess,studio} from './workmanship.mjs'

export {regularDishes}

function tableMenu(s,{methods,issue}){
  if(issue)return []
  return knownDishes(s).filter(d=>methods.includes('rice')||d.key==='xuDish'&&methods.includes('cake')).map(d=>regularDishes[d.key])
}

export function tableOrder(s,own,key){
  if(shiftIssue(s,own))return
  const {guest,name,favorite,wish}=nextGuest(s,own)
  const setup=serviceSetup(s,own),menu=tableMenu(s,setup)
  const pick=id=>menu.find(d=>d.key===id)
  // 已点名的菜缺对应厨具时，不拿另一道菜代替这桌的需求。
  if(favorite&&!pick(favorite.key))return
  const dish=key?pick(key):pick(favorite?.key)||pick(studio(s,'cook').special)||menu[0]
  if(!dish)return
  const bill=quoteTable(s,own,dish.key)
  const method=dish.key==='xuDish'&&setup.methods.includes('cake')?'cake':'rice'
  return {id:guest.id,who:name,guestKey:get('actor',guest.actorId).key,no:1,
    dish:dish.key,label:dish.label,requested:favorite?.label,method,line:wish,bill,menu}
}

// 沿用手艺账本的备料、火候、调味三项。熟度由锅具判断，烧糊或缺主材不能上桌。
export function tableWork(s,key,meal){
  const d=regularDishes[key]
  const fail=reason=>({ok:false,title:'这份要重做',reason})
  if(!d||!Array.isArray(meal?.items)||meal.kind!==d.kind)return fail('这份菜的做法不对。')
  if(meal.burnt)return fail(meal.reason||'火候过了，锅底已经糊了。')
  const ids=meal.items.map(it=>it?.id)
  const spice=id=>ingredient[id]?.kind==='spice'
  const counts=[0,0,0]
  if(!portion(s,meal.items))return fail('食材不足或重复取料，请检查备菜盘。')
  for(const {id,cut} of meal.items){
    if((cut&&!Object.hasOwn(cutName,cut))||++counts[slot(d,id)]>2)return fail('主材、配菜和调料各限两种。')
  }
  if(key!=='bookDish'&&ids.some(id=>ingredient[id].kind==='fruit'))return fail('这道菜不适合加水果。')
  if(key==='bookDish'?ids.includes('chili'):ids.includes('sugar'))return fail('这道菜的调味不合适。')
  const find=id=>meal.items.find(it=>it.id===id)
  if(!find(d.main1)||!find(d.main2))return fail('主材还没备齐，翻开菜谱看看做法吧。')
  const helper=studio(s,'cook'),assist=!!meal.assist
  if(assist&&helper.level<2)return fail('店里还没有帮厨。')
  const cut=find(d.main1).cut
  const prep=!cut?0:key==='xuDish'&&cut!=='strip'?1:2
  const season=find(d.seasoning)?ids.filter(spice).length===1?2:1:0
  const scores=assist?[2,helper.trained>=helper.practice?2:1,season]:
    [prep,meal.overheated?1:2,season]
  return {ok:true,work:{scores,rework:0,assist}}
}

export function deliverTable(s,order,meal){
  const {bill,dish}=order
  if(!meal||meal.dish!==dish||bill.key!==dish||bill.guestId!==order.id||
    !tableMenu(s,serviceSetup(s,bill.own)).some(d=>d.key===dish))return
  const result=tableWork(s,dish,meal)
  if(!result.ok)return
  const {guest}=nextGuest(s,bill.own)
  const {grade,delta}=assess(s,'cook',dish,result.work)
  if(!serveTable(s,bill,result.work,meal.items))return
  return {grade,price:bill.price+delta,net:bill.net+delta,reason:bill.matched?guest.thanks:'今天换了道菜，下次再来尝尝。'}
}
