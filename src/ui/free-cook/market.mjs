import {ingredients,dishes,ingredient} from '../../data/free-cook.mjs'
import {canMake} from '../../systems/cooking/free-cook.mjs'
import {freeStock,quoteStock,buyStock,freeIssue,serviceSetup} from '../../systems/career/free-service.mjs'
import {tableMenu} from '../../systems/career/regular-service.mjs'
import {showTime} from '../../data/travel.mjs'
import {art} from './paint.mjs'

// 开门前才提供采购。预选某道菜只把缺少的主材放进篮子，直到确认才扣钱或转入自家菜。
export function market({s,own,dish,show,pop,commit,openDay,store}){
  const stock=freeStock(s),cart={},filled=new Set()
  const setup=serviceSetup(s,own),daily=dishes.filter(d=>setup.methods.includes(d.method))
  const learned=store?tableMenu(s,setup):[],menu=[...daily,...learned]
  const title=store?'采购备货':'开门备货'
  const groupOptions=setup.methods.map(method=>{
    const group=menu.filter(d=>d.method===method)
    return `<optgroup label="${group[0].tool}">${group.map(d=>`<option value="${d.key}">${d.label}</option>`).join('')}</optgroup>`
  }).join('')
  const options=groupOptions+(learned.length?'<optgroup label="手艺菜" data-regular>'+
    learned.map(d=>`<option value="${d.key}">${d.label}</option>`).join('')+'</optgroup>':'')
  let home=true,bill
  const tile=({key,label,cost})=>`<div class="goods">
    <button data-add="${key}" aria-label="添加${label}">${art(key)}
      <span>${label}<small>${cost} 元${stock[key]?' · 存'+stock[key]:''}</small></span></button>
    <button data-less="${key}" aria-label="减少${label}" hidden>−</button><b hidden></b>
  </div>`
  const entry=({key,label})=>`<div class="buyRow" data-item="${key}" hidden>
    ${art(key)}<strong>${label}</strong>
    <button data-reduce="${key}" aria-label="去掉一份${label}">−</button><span></span><button data-more="${key}" aria-label="增加${label}">＋</button>
    <b></b>
  </div>`
  show(title,`<div class="paperHead">
      <div><button class="goBack" data-do="close" aria-label="取消备货并返回">‹</button><h2>${title}</h2></div>
      <div class="tools"><label class="restock">按菜备货
        <select data-restock aria-label="按菜备货"><option value="">自选食材</option>${options}</select>
      </label></div>
      <div class="ledger">${showTime(s.minute)} · ${s.cash} 元</div>
    </div>
    <div class="bookTable">
      <section class="cookPaper buySheet">
        <div class="marketList"><div class="shelfTitle"><h2>食材架</h2>
          <label title="可用自家的菜心、白萝卜和南瓜"><input type="checkbox" checked> 优先用自家收成</label><button data-empty>清空</button>
        </div>
        <div class="shelves">${ingredients.map(tile).join('')}</div></div>
        <div class="marketBill">
          <h2>备货单</h2>
          <div class="buyRows">${ingredients.map(entry).join('')}<p>点击食材即可添加一份。</p></div>
          <div class="total">合计 <b></b></div>
          <p>${store?'确认入库后回到原来的备菜盘。':'开门后不补货。'}没用完的食材，下次开店还能用。</p>
        </div>
      </section>
    </div>
    <div class="paperFoot">
      <div class="brief"><h2><b data-restock-name></b><span class="credit"></span></h2><p class="estimate" role="status"></p></div>
      <div class="paperActions"><button data-do="close">${store?'取消':'取消备货'}</button>
        ${store&&openDay?'<button data-open>备好开门</button>':''}<button class="cta" data-confirm></button></div>
    </div>`,'market')
  const q=sel=>pop.querySelector(sel),confirm=q('[data-confirm]'),open=q('[data-open]'),restock=q('[data-restock]')
  // 换菜只撤掉上次自动补入的一份。手点的数量和已有库存始终保留。
  function selectDish(key){
    for(const id of filled)cart[id]--
    filled.clear()
    dish=menu.find(d=>d.key===key)
    restock.value=dish?.key||''
    if(dish)for(const id of [dish.main1,dish.main2]){
      if(stock[id]||cart[id])continue
      cart[id]=1
      filled.add(id)
    }
    render()
  }
  function render(){
    bill=quoteStock(s,own,cart,home)
    const available={...stock}
    for(const row of pop.querySelectorAll('.goods')){
      const key=row.firstElementChild.dataset.add,n=cart[key]||0
      available[key]=(stock[key]||0)+n
      const badge=row.querySelector('b')
      badge.hidden=!n
      badge.textContent=n
      row.querySelector('[data-less]').hidden=!n
      row.classList.toggle('chosen',n>0)
      row.firstElementChild.setAttribute('aria-label',`添加${ingredient[key].label}，库存${stock[key]||0}，已选${n}份`)
    }
    for(const row of pop.querySelectorAll('.buyRow')){
      const key=row.dataset.item,n=cart[key]||0
      row.hidden=!n
      if(!n)continue
      row.querySelector('span').textContent=n
      row.querySelector('b').textContent=(n-(bill.home[key]||0))*ingredient[key].cost+' 元'
    }
    q('.buyRows p').hidden=!!bill.count
    q('.total b').textContent=bill.cost+' 元'
    q('[data-empty]').disabled=!bill.count
    const supplied=Object.entries(bill.home).map(([k,n])=>ingredient[k].label+'×'+n).join('、')
    const count=daily.filter(d=>canMake(d,available)).length
    const issue=setup.issue||(bill.count?bill.issue:freeIssue(s,own))
    q('[data-restock-name]').textContent=dish?.label||'自选备货'
    q('.credit').textContent=supplied?'自家 '+supplied:''
    q('.estimate').textContent=issue||(store?bill.count?`本次备货 ${bill.count} 份`:'选食材入库，点按菜备货可补齐主材':
      !count?'请按店内厨具备齐一道菜的主材':`可选 ${count} 种菜 · 本次备货 ${bill.count} 份`)
    if(open){
      open.disabled=!!issue||!count
      open.textContent=bill.cost?`付 ${bill.cost} 元开门`:bill.count?'备好开门':'用库存开门'
    }
    confirm.disabled=!!issue||!(store?bill.count:count)
    confirm.textContent=store?(bill.cost?`付 ${bill.cost} 元入库`:'确认入库'):
      bill.cost?`付 ${bill.cost} 元开门`:bill.count?'备好开门':'用库存开门'
  }
  restock.onchange=()=>selectDish(restock.value)
  q('input').onchange=e=>{home=e.target.checked;render()}
  q('[data-empty]').onclick=()=>{
    filled.clear()
    for(const k in cart)delete cart[k]
    selectDish('')
  }
  q('.buySheet').onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    const {add,more,less,reduce}=b.dataset,key=add||more||less||reduce
    if(!key)return
    cart[key]=Math.max(0,(cart[key]||0)+(less||reduce?-1:1))
    if(dish&&[dish.main1,dish.main2].includes(key)&&!stock[key]&&!cart[key]){
      filled.clear()
      selectDish('')
      return
    }
    render()
    if(add){
      const list=q('.buyRows'),row=q(`[data-item="${key}"]`)
      if(list.offsetHeight&&row.offsetTop<list.scrollTop)list.scrollTop=row.offsetTop
      if(list.offsetHeight&&row.offsetTop+row.offsetHeight>list.scrollTop+list.clientHeight)
        list.scrollTop=row.offsetTop+row.offsetHeight-list.clientHeight
    }
  }
  function purchase(button,opening){
    if(!button.isConnected||button.disabled||!pop.open)return
    button.disabled=true
    if(bill.count){
      if(!buyStock(s,bill))return render()
      commit()
    }
    pop.close()
    if(opening)openDay(bill.cost,daily.includes(dish)&&canMake(dish,freeStock(s))?dish.key:null)
    else store()
  }
  confirm.onclick=()=>purchase(confirm,!store)
  if(open)open.onclick=()=>purchase(open,true)
  selectDish(dish?.key)
}
