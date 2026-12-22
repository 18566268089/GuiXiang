import {careerDishes} from '../../data/career.mjs'
import {ingredient} from '../../data/free-cook.mjs'
import {get} from '../../data/tables.mjs'
import {serviceSetup} from './free-service.mjs'
import {knownDishes,nextGuest,quoteTable,serveTable,shiftIssue} from './shop.mjs'
import {assess,studio} from './workmanship.mjs'

// 常客点的是学来的四道手艺菜。报价只收原菜谱里的作物，面食、米饭与调料由店里配给。
const pairs={
  xuDish:['radish','flour','salt'],
  chenDish:['greens','noodles','soy'],
  bookDish:['pumpkin','flour','sugar'],
  homeDish:['radish','rice','soy']
}
export const regularDishes=Object.fromEntries(careerDishes.map(d=>{
  const [main1,main2,seasoning]=pairs[d.key]
  return [d.key,{...d,main1,main2,seasoning,kind:d.key==='xuDish'?'cake':'rice'}]
}))

function tableMenu(s,{methods,issue}){
  if(issue)return []
  return knownDishes(s).filter(d=>methods.includes('rice')||d.key==='xuDish'&&methods.includes('cake'))
}

export function tableOrder(s,own,key,buy){
  if(shiftIssue(s,own))return
  const {guest,name,favorite,wish}=nextGuest(s,own)
  const setup=serviceSetup(s,own),menu=tableMenu(s,setup)
  const pick=id=>menu.find(d=>d.key===id)
  const dish=key?pick(key):pick(favorite?.key)||pick(studio(s,'cook').special)||menu[0]
  if(!dish)return
  const home=quoteTable(s,own,dish.key,false)
  const bill=(buy??(home.have<home.amount))?quoteTable(s,own,dish.key,true):home
  const {main1,main2}=regularDishes[dish.key]
  const method=dish.key==='xuDish'&&setup.methods.includes('cake')?'cake':'rice'
  return {id:guest.id,who:name,guestKey:get('actor',guest.actorId).key,no:1,
    dish:dish.key,label:dish.label,method,line:wish,bill,menu,
    stock:{[main1]:1,[main2]:1,salt:1,soy:1,chili:1,sugar:1}}
}

// 沿用手艺账本的备料、火候、调味三项。熟度由锅具判断，烧糊或缺主材不能上桌。
export function tableWork(s,key,meal){
  const d=regularDishes[key]
  const fail=reason=>({ok:false,title:'这份要重做',reason})
  if(!d||!Array.isArray(meal?.items)||meal.kind!==d.kind)return fail('这份菜的做法不对。')
  if(meal.burnt)return fail(meal.reason||'火候过了，锅底已经糊了。')
  const ids=meal.items.map(it=>it?.id)
  const spice=id=>ingredient[id]?.kind==='spice'
  if(new Set(ids).size!==ids.length||ids.filter(spice).length>2||
     ids.some(id=>id!==d.main1&&id!==d.main2&&!spice(id)))return fail('请按这道菜重新备料。')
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
  if(!serveTable(s,bill,result.work))return
  return {grade,price:bill.price+delta,net:bill.net+delta,reason:bill.matched?guest.thanks:'今天换了道菜，下次再来尝尝。'}
}
