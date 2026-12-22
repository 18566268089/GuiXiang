import {dishes,orders,ingredients,methods,cutName} from '../../data/free-cook.mjs'
import {icon} from './ingredients.mjs'
import {art,plate,toolArt} from './paint.mjs'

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

export function menu({$,show,cleared,mode,opened,canServe,stock,tools=methods,initialTool}){
  const meal=mode==='meal',service=mode==='service'
  let way=tools.includes(initialTool)?initialTool:tools[0]
  function materials(r){
    return `<span class="foodPair">${r.key.map(id=>
      `<span>${art(id)}${names[id]}${r.need[id]?' · '+cutName[r.need[id]]:''}</span>`
    ).join('<em>＋</em>')}</span>`
  }
  function mealTile(id,detail=false){
    const r=recipes[id],sold=opened()&&!canServe(id),made=cleared.has(id)
    const tag=sold?'<small class="sold">售罄</small>':made?'<span class="achieved">✓</span>':''
    return `<button data-do="selectMeal" data-id="${firstOrder(id)}" class="mealPick" aria-label="${r.name}${sold?' 已售罄':made?' 已做成':''}" ${sold?'disabled':''}>
      ${plate(id)}<span class="mealName">${r.name}${tag}</span>${detail?materials(r):''}</button>`
  }
  function catalog(resume,summary){
    const root=$('catalog'),preparing=service&&!opened()
    const topAction=resume?'<button data-do="leaveMenu">继续制作</button>':preparing?
      '<button data-do="stock">选购食材</button>':'<button data-do="random">'+icon('swap')+'随机接单</button>'
    const title=preparing?'小馆菜簿':service?'今日菜单':'自由试菜'
    const action=preparing?'开门备货':service?'接下这单':'开始试菜'
    const hasOrders=k=>byMethod(k).some(canServe)
    if(!hasOrders(way))way=tools.find(hasOrders)||tools[0]
    root.innerHTML=`<div class="paperHead">
      <div><button class="goBack" data-do="leave" aria-label="${service?(opened()?'打烊回店':'回饭铺'):'返回'}">‹</button><h2>${title}</h2></div>
      <div class="tools"><span>菜单</span>${topAction}${preparing?'':'<button data-do="guests">街坊点单</button>'}</div>
      <div><span class="ledger">${summary}</span><button data-do="help" aria-label="玩法说明">${icon('help')}</button></div>
    </div>
    <div class="bookTable"><section class="cookPaper">
      <div class="cookWays" role="group" aria-label="烹饪方式">${tools.map(k=>
        `<button data-method="${k}" aria-label="${recipes[k].way} · ${recipes[k].tool}" aria-pressed="${way===k}">
          <span class="cookTool">${toolArt(k)}</span><span class="wayName">${recipes[k].way}</span>
          ${!hasOrders(k)?'<small>售罄</small>':byMethod(k).every(id=>cleared.has(id))?'<small>✓</small>':''}
        </button>`).join('')}</div>
      <div class="potName"></div>
      ${tools.map(k=>`<div class="dishPage" data-page="${k}" hidden>${allMeals.filter(id=>recipes[id].method===k).map(id=>mealTile(id,true)).join('')}</div>`).join('')}
    </section></div>
    <div class="paperFoot">
      <div class="brief"><h2></h2><p id="invitation" aria-live="polite"></p></div>
      <div class="paperActions"><button data-read>${icon('book')}菜谱</button><button class="cta" data-do="selectMeal">${action} ${icon('arrow')}</button></div>
    </div>`
    const buttons=root.querySelectorAll('[data-method]'),pages=root.querySelectorAll('[data-page]')
    const confirm=root.querySelector('.paperActions .cta')
    // 选中一道菜只更新纸签，购买、换单与恢复制作仍由灶间统一处理。
    function focusMeal(btn){
      if(!btn||btn.disabled&&hasOrders(way))return
      const o=tickets[btn.dataset.id],r=recipes[o.dish]
      root.querySelector('.currentMeal')?.classList.remove('currentMeal')
      btn.classList.add('currentMeal')
      root.querySelector('.brief h2').textContent=r.name
      const stores=r.key.map(id=>names[id]+'（存 '+(stock()[id]||0)+'）').join(' ＋ ')
      $('invitation').textContent=btn.disabled?'主材售罄，换一道菜吧。':
        preparing?stores+'，点菜可预选缺少的主材。':o.who+'「'+o.line+'」'
      confirm.dataset.id=o.id
      confirm.disabled=btn.disabled
    }
    function turn(method){
      way=method
      buttons.forEach(b=>b.setAttribute('aria-pressed',b.dataset.method===way))
      pages.forEach(page=>{page.hidden=page.dataset.page!==way})
      root.querySelector('.potName').textContent=recipes[way].tool
      const page=root.querySelector('[data-page]:not([hidden])')
      focusMeal(page.querySelector('.mealPick:enabled')||page.querySelector('.mealPick'))
    }
    root.onclick=e=>{
      const b=e.target.closest('button')
      if(b?.dataset.method)turn(b.dataset.method)
      if(b?.hasAttribute('data-read'))book(tickets[confirm.dataset.id].dish,id=>{
        focusMeal(root.querySelector(`.mealPick[data-id="${firstOrder(id)}"]`))
      })
    }
    root.onpointerover=e=>{
      if(e.pointerType==='mouse')focusMeal(e.target.closest('.mealPick'))
    }
    root.onfocusin=e=>focusMeal(e.target.closest('.mealPick'))
    turn(way)
  }
  function chooseWay(i){
    const key=methods[i]
    show(recipes[key].way+' · 选一道菜',`<div class="chooseThree">${byMethod(key).map(id=>mealTile(id)).join('')}</div><button class="secondary" data-do="switch">查看全部 ${allMeals.length} 道</button>`,'three')
  }
  function chooseOrder(){
    show('街坊点单',`<p>同一道菜，换一位客人尝尝。</p>${others.filter(o=>tools.includes(recipes[o.dish].method)).map(o=>`<button class="step" data-do="selectMeal" data-id="${o.id}" ${canServe(o.dish)?'':'disabled'}>
      <i class="avatar" style="${portrait(o)}"></i><span>${o.who} · ${recipes[o.dish].name}${o.regular?'（熟客）':''}${canServe(o.dish)?'':' · 售罄'}<small>${o.line}</small></span></button>`).join('')}`,'specials')
  }
  function book(key,onSelect){
    const r=recipes[key]
    function detail(id){
      const dish=recipes[id],taboo=dish.sweet?'忌辣椒':dish.allowSugar?'忌水果，可加糖':'忌水果和糖'
      return `${plate(id)}${materials(dish)}<p>${dish.how}</p>${meal?'':'<p class="taboo">配菜和调料各可选两种。'+taboo+'。</p>'}`
    }
    // 触屏上点菜直接进入备货，菜谱内可翻看同类三道菜。
    const tabs=onSelect?`<div class="recipeTabs">${allMeals.filter(id=>recipes[id].method===r.method).map(id=>
      `<button data-recipe="${id}" aria-pressed="${key===id}">${recipes[id].name}</button>`).join('')}</div>`:''
    const more=meal||onSelect?'':`<h3 class="related">也能用${r.tool}做</h3><div class="otherCards">${byMethod(r.method).filter(k=>k!==key).map(id=>mealTile(id)).join('')}</div>`
    show('手写菜谱',`${tabs}<div class="currentCard">${onSelect?'':'<h3>'+r.name+'</h3>'}${detail(key)}</div>
      ${more}<button class="cta" data-do="close">${onSelect?'收起菜谱':'继续制作'}</button>`,'single')
    if(onSelect){
      const tabs=$('popup').querySelector('.recipeTabs')
      tabs.onclick=e=>{
        const id=e.target.closest('button')?.dataset.recipe
        if(!id)return
        for(const tab of tabs.children)tab.setAttribute('aria-pressed',tab.dataset.recipe===id)
        $('popup').querySelector('.currentCard').innerHTML=detail(id)
        onSelect(id)
      }
    }
  }
  return {catalog,chooseWay,chooseOrder,book}
}
