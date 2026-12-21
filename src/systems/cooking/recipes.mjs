import {enabled,dietRule,canEat,mealText} from '../life/diet.mjs'
import {feedback} from '../../data/feedback.mjs'
import {cropName} from '../../data/catalog.mjs'
import {get,rows,related} from '../../data/tables.mjs'

// 保持旧交互使用的菜名键，材料与食谱在表内通过固定 ID 引用。
function ingredientName(line){
  return line.itemId===null?get('belonging',line.belongingId).name:get('item',line.itemId).name
}
export const recipes=Object.freeze(rows('recipe').map(row=>{
  const id=row.cropId===null?'egg':cropName(row.cropId)
  const needs=Object.freeze(Object.fromEntries(related('ingredient','recipeId',row.id).map(line=>[ingredientName(line),line.amount])))
  const describe=text=>text.replaceAll('{主料}',id)
  return Object.freeze({id,needs,label:describe(row.label),desc:describe(row.desc),task:row.method,tile:row.tile,bowl:row.bowl})
}))
// 家常菜继续沿用旧档的收成名。传授的菜可与家常菜共用主料，按独立的菜谱键存熟练度和便当。
const cookbook=new Map(recipes.map(recipe=>[recipe.id,recipe]))
for(const row of rows('careerDish')){
  const needs=Object.freeze({[cropName(row.cropId)]:row.amount})
  cookbook.set(row.key,Object.freeze({
    id:row.key,needs,label:row.label,desc:row.desc,task:row.method,tile:row.tile,learnable:true
  }))
}
export const recipeById=id=>cookbook.get(id)
const learned=(s,recipe)=>!recipe.learnable||(enabled(s)&&s.career?.recipes?.includes(recipe.id))
export function knownRecipes(s){
  return [...cookbook.values()].filter(r=>(r.id!=='egg'||s.day===1)&&learned(s,r))
}
const carriedFood=recipes.find(r=>r.id==='egg').needs
export function ingredients(s){
  const carried=s.day===1&&s.phase!=='sleep'&&s.lastMeal!==1
  return {...s.produce,...Object.fromEntries(Object.entries(carriedFood).map(([key,amount])=>[key,carried?amount:0]))}
}
export const cookTime=(qty=1)=>dietRule.cookMinutes+(qty-1)*dietRule.extraCook
export const practiced=(s,id)=>(s.cooked[id]||0)>=dietRule.practice
export function packLimit(s,id){
  if(!enabled(s)||id==='egg'||s.zone!=='room'||s.talk||s.trip.pending)return 0
  const recipe=recipeById(id)
  if(!recipe||!learned(s,recipe))return 0
  return Math.min(dietRule.batch,...Object.entries(recipe.needs).map(([n,count])=>Math.floor((s.produce[n]||0)/count)))
}
export function available(s,id,qty=0){
  const recipe=recipeById(id)
  if(!recipe||!learned(s,recipe)||id==='egg'&&s.day!==1)return feedback('dishUnavailable')
  if(!Number.isSafeInteger(qty)||qty<0||qty>0&&id==='egg')return feedback('dishUnavailable')
  if(s.day===1&&s.lastMeal===s.day)return feedback('full')
  if(s.zone!=='room')return feedback('atHome')
  if(!['dinner','free'].includes(s.phase)||s.talk||s.trip.pending)return feedback('busy')
  if(qty>0)return qty<=packLimit(s,id)?'':mealText('shortBox')
  const reason=enabled(s)?canEat(s,id):''
  const stock=ingredients(s)
  const lack=Object.entries(recipe.needs).filter(([n,count])=>!(stock[n]>=count)).map(([n])=>n)
  if(lack.length)return reason+feedback('short',{items:lack.join('和')})
  return s.phase==='dinner'&&id!=='egg'?feedback('firstDinner'):reason
}
