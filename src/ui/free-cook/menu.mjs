import {dishes,orders,ingredients,methods,cutName} from '../../data/free-cook.mjs'
import {icon,foodArt} from './ingredients.mjs'

export const names=Object.fromEntries(ingredients.map(i=>[i.key,i.label]))
export const recipes=Object.fromEntries(dishes.map(d=>[d.key,{
  ...d,name:d.label,key:[d.main1,d.main2],need:d.cut?{[d.cutFood]:d.cut}:{}
}]))
export const tickets=Object.fromEntries(orders.map(o=>[o.id,{...o,recipe:o.dish}]))
export const firstOrder=key=>orders.find(o=>o.dish===key).id
export const byMethod=method=>dishes.filter(d=>d.method===method).map(d=>d.key)
export const allMeals=methods.flatMap(k=>byMethod(k).sort((a,b)=>Number(a===k)-Number(b===k)))
const others=orders.filter(o=>firstOrder(o.dish)!==o.id)
const orderKeys=allMeals.map(firstOrder).concat(others.map(o=>o.id))
export function nextOrder(id,canServe){
  const i=orderKeys.indexOf(id)
  return orderKeys.slice(i+1).concat(orderKeys.slice(0,i+1)).find(k=>canServe(tickets[k].dish))
}

export function portrait(o){
  const i=[0,5,1,7,3,6,2,4,7,3][o.face]
  return 'background-image:var(--faces);background-size:400% 200%;background-position:'+((i%4)*100/3)+'% '+(Math.floor(i/4)*100)+'%'
}

export function menu({$,media,show,cleared,mode,opened,canServe,stock}){
  const meal=mode==='meal',service=mode==='service'
  function platePic(id){
    return `<span class="platePic"><img alt="" class="porcelain" src="${media.bowl}"><img alt="" class="portion" src="${media[id+'Dish']}"></span>`
  }
  function mealTile(id){
    const r=recipes[id],sold=opened()&&!canServe(id),made=cleared.has(id)
    const tag=sold?'<small class="sold">售罄</small>':made?'<span class="achieved">✓</span>':''
    return `<button data-do="selectMeal" data-id="${firstOrder(id)}" class="mealPick" aria-label="${r.name}${sold?' 已售罄':made?' 已做成':''}" ${sold?'disabled':''}>
      ${platePic(id)}<span class="mealName">${r.name}</span>${tag}</button>`
  }
  function catalog(resume,summary){
    const preparing=service&&!opened()
    const button=resume?'<button class="tool" data-do="leaveMenu">继续制作</button>':preparing?
      '<button class="tool" data-do="stock">选购食材</button>':'<button class="tool" data-do="random">'+icon('swap')+'随机接单</button>'
    const catchline=preparing?'点一道菜，先备好主材':service?'点可售的菜接单，食材用完自动打烊':'点一道菜，接单试做 · 不扣食材'
    const root=$('catalog')
    root.innerHTML=`<div class="marketTop"><button class="logo" data-do="leave">
      <b>‹</b> ${service?(opened()?'打烊':'回饭铺'):'返回'}</button>
      <div class="marketTitle"><h2>${preparing?'开门备货':service?'今日菜单':'自由试菜'}</h2><span>${summary}</span></div>
      <div class="tools">${button}<button class="tool round" data-do="help" aria-label="玩法说明">${icon('help')}</button></div></div>
      <div class="mealRows">${methods.map(k=>`<section class="menuColumn" aria-label="${recipes[k].way}"><h3>${recipes[k].way}</h3>${allMeals.filter(id=>recipes[id].method===k).map(mealTile).join('')}</section>`).join('')}</div>
      <footer class="menuFoot"><span id="invitation" aria-live="polite">${catchline}</span>
      <button data-do="${preparing?'stock':'guests'}">${icon('book')}${preparing?'查看库存':'街坊点单'} ${icon('arrow')}</button></footer>`
    root.onpointerover=e=>{
      const el=e.target.closest('.mealPick')
      if(!el)return
      const o=tickets[el.dataset.id]
      $('invitation').textContent=preparing?recipes[o.dish].key.map(k=>names[k]+'（存 '+(stock()[k]||0)+'）').join(' ＋ '):o.who+'「'+o.line+'」'
    }
    root.onpointerout=e=>{
      if(e.target.closest('.mealPick')&&!e.relatedTarget?.closest?.('.mealPick'))$('invitation').textContent=catchline
    }
  }
  function chooseWay(i){
    const key=methods[i]
    show(recipes[key].way+' · 选一道菜',`<div class="chooseThree">${byMethod(key).map(mealTile).join('')}</div><button class="secondary" data-do="switch">查看全部 ${allMeals.length} 道</button>`,'three')
  }
  function chooseOrder(){
    show('街坊点单',`<p>同一道菜，换一位客人尝尝。</p>${others.map(o=>`<button class="step" data-do="selectMeal" data-id="${o.id}" ${canServe(o.dish)?'':'disabled'}>
      <i class="avatar" style="${portrait(o)}"></i><span>${o.who} · ${recipes[o.dish].name}${o.regular?'（熟客）':''}${canServe(o.dish)?'':' · 售罄'}<small>${o.line}</small></span></button>`).join('')}`,'specials')
  }
  function book(key){
    const r=recipes[key]
    const main=r.key.map(id=>`<span class="materialIcon">${foodArt(id)}<strong>${names[id]}</strong>${r.need[id]?'<small>'+cutName[r.need[id]]+'</small>':''}</span>`).join('<b>＋</b>')
    const taboo=r.sweet?'忌辣椒':r.allowSugar?'忌水果，可加糖':'忌水果和糖'
    const more=meal?'':`<h3 class="related">也能用${r.tool}做</h3><div class="otherCards">${byMethod(r.method).filter(k=>k!==key).map(mealTile).join('')}</div>`
    show('菜谱',`<div class="currentCard"><div class="recipeHead">${platePic(key)}<div><h3>${r.name}</h3><p>${r.way} · ${r.tool}</p></div></div>
      <div class="needed">${main}</div><p>${r.how}</p>${meal?'':'<p class="taboo">配菜和调料各可选两种。'+taboo+'。</p>'}</div>
      ${more}<button class="cta" data-do="close">继续制作</button>`,'single')
  }
  return {catalog,chooseWay,chooseOrder,book}
}
