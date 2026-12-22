import {dishes,orders,ingredients,methods,cutName} from '../../data/free-cook.mjs'
import {icon} from './ingredients.mjs'
import {art,plate} from './paint.mjs'
import {regularDishes} from '../../systems/career/regular-service.mjs'

export const names=Object.fromEntries(ingredients.map(i=>[i.key,i.label]))
Object.assign(names,{greens:'菜心',noodles:'面条'})
export const recipes=Object.fromEntries(dishes.map(d=>[d.key,{
  ...d,name:d.label,key:[d.main1,d.main2],need:d.cut?{[d.cutFood]:d.cut}:{}
}]))
// 常客菜使用同一套案板和锅具，单独按已学菜谱展示，不混入自由营业的配方。
export const tableRecipes=Object.fromEntries(Object.values(regularDishes).map(d=>[d.key,{
  ...d,name:d.label,key:[d.main1,d.main2],need:{},how:d.desc,go:d.key==='xuDish'?'拌匀面糊':'开火下锅'
}]))
export const tickets=Object.fromEntries(orders.map(o=>[o.id,{...o,recipe:o.dish}]))
export const firstOrder=key=>orders.find(o=>o.dish===key).id
export const byMethod=method=>dishes.filter(d=>d.method===method).map(d=>d.key)
export const allMeals=methods.flatMap(k=>byMethod(k).sort((a,b)=>Number(a===k)-Number(b===k)))
const others=orders.filter(o=>firstOrder(o.dish)!==o.id)
const orderKeys=allMeals.map(firstOrder).concat(others.map(o=>o.id))
export function nextOrder(id){
  return orderKeys[(orderKeys.indexOf(id)+1)%orderKeys.length]
}

export function portrait(o){
  const i=[0,5,1,7,3,6,2,4,7,3][o.face]
  return 'background-image:var(--faces);background-size:400% 200%;background-position:'+((i%4)*100/3)+'% '+(Math.floor(i/4)*100)+'%'
}

// 只读查阅与选单分开。营业时翻看本台的做法不会换单、切换灶具或向备菜盘填料。
export function menu({$,show,mode,cleared}){
  const practice=mode==='practice',meal=mode==='meal'
  function recipe(id){
    const r=recipes[id],taboo=r.sweet?'忌辣椒':r.allowSugar?'忌水果，可加糖':'忌水果和糖'
    const pair=r.key.map(key=>`<span>${art(key)}${names[key]}${r.need[key]?' · '+cutName[r.need[key]]:''}</span>`).join('＋')
    return `<article data-recipe="${id}">
      ${plate(id)}
      <div><h3>${r.name}${practice&&cleared.has(id)?'<small>已做成</small>':''}</h3>
        <div class="recipePair">${pair}</div></div>
      ${practice?`<button class="secondary" data-do="selectMeal" data-id="${firstOrder(id)}" aria-label="练习${r.name}">练这道</button>`:''}
      <p>${r.how}${meal?'':'<em>'+taboo+'</em>'}</p>
    </article>`
  }
  function book(key){
    const current=recipes[key],ways=practice?methods:[current.method]
    const pages=ways.map(method=>{
      const list=meal?[key]:practice?byMethod(method):[key,...byMethod(method).filter(id=>id!==key)]
      return `<section data-page="${method}" aria-label="${recipes[method].tool}" ${method===current.method?'':'hidden'}>
        ${list.map(recipe).join('')}
      </section>`
    }).join('')
    const tabs=practice?`<nav aria-label="烹饪方式">${methods.map(method=>
      `<button data-method="${method}" aria-pressed="${method===current.method}" aria-label="${recipes[method].way} · ${recipes[method].tool}">${recipes[method].way}</button>`
    ).join('')}</nav>`:''
    const orders=practice?`<section class="recipeOrders" hidden>${others.map(o=>
      `<button data-do="selectMeal" data-id="${o.id}"><i style="${portrait(o)}"></i>
        <span><b>${o.who} · ${recipes[o.dish].name}${o.regular?'（熟客）':''}</b>${o.line}</span></button>`
    ).join('')}</section>`:''
    const footer=practice?`<footer><span>已做成 ${cleared.size} / ${allMeals.length}</span>
      <button data-orders aria-pressed="false">街坊点单</button>
      <button data-do="random">${icon('swap')}随机练习</button></footer>`:''
    show(practice?'试菜手册':'手写菜谱 · '+current.tool,`<div class="recipeBook">${tabs}${pages}${orders}${footer}</div>`,'recipes')
    if(!practice)return
    const sheet=$('popup').querySelector('.recipeBook')
    const guests=sheet.querySelector('.recipeOrders'),toggle=sheet.querySelector('[data-orders]')
    let method=current.method
    sheet.onclick=e=>{
      const b=e.target.closest('button')
      if(!b||!(b.dataset.method||b===toggle))return
      if(b.dataset.method)method=b.dataset.method
      const showOrders=b===toggle&&guests.hidden
      toggle.setAttribute('aria-pressed',showOrders)
      toggle.textContent=showOrders?'回到菜谱':'街坊点单'
      guests.hidden=!showOrders
      for(const tab of sheet.querySelectorAll('[data-method]'))tab.setAttribute('aria-pressed',!showOrders&&method===tab.dataset.method)
      for(const page of sheet.querySelectorAll('[data-page]'))page.hidden=showOrders||method!==page.dataset.page
    }
  }
  return {book}
}
