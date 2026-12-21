import {ingredients,dishes,ingredient} from '../../data/free-cook.mjs'
import {canMake} from '../../systems/cooking/free-cook.mjs'
import {freeStock,quoteStock,buyStock,freeIssue} from '../../systems/career/free-service.mjs'
import {foodArt} from './ingredients.mjs'

// 开门前才提供采购。预选某道菜只把缺少的主材放进篮子，直到确认才扣钱或转入自家菜。
export function market({s,own,dish,show,pop,commit,openDay}){
  const stock=freeStock(s),cart={}
  let home=true,bill
  if(dish){
    for(const id of [dish.main1,dish.main2])if(!stock[id])cart[id]=1
  }
  const tile=({key,label,cost})=>`<div class="goods">
    <button data-add="${key}" aria-label="添加${label}">${foodArt(key)}
      <span>${label}<small>${cost} 元 · 存 ${stock[key]||0}</small></span></button>
    <div class="quantity"><button data-less="${key}" aria-label="减少${label}">−</button><b>0</b><button data-more="${key}" aria-label="增加${label}">＋</button></div>
  </div>`
  show('开门备货',`<p>${dish?'已为<b>'+dish.label+'</b>选好缺少的主材。':''}开门后不补货，没用完的食材下次还能用。</p>
    <div class="shelves">${ingredients.map(tile).join('')}</div>
    <div class="marketBill">
      <div><label><input type="checkbox" checked> 优先用自家白萝卜、南瓜</label><button data-empty>清空</button></div>
      <p class="credit"></p><p class="estimate" role="status"></p>
      <div class="resultFoot"><button class="secondary" data-do="close">返回菜单</button><button class="cta" data-confirm></button></div>
    </div>`,'market')
  const confirm=pop.querySelector('[data-confirm]')
  function render(){
    bill=quoteStock(s,own,cart,home)
    const available={...stock}
    for(const row of pop.querySelectorAll('.goods')){
      const key=row.firstElementChild.dataset.add
      const n=cart[key]||0
      available[key]=(stock[key]||0)+n
      row.querySelector('b').textContent=n
      row.querySelector('[data-less]').disabled=!n
      row.classList.toggle('chosen',n>0)
    }
    const supplied=Object.entries(bill.home).map(([k,n])=>ingredient[k].label+'×'+n).join('、')
    const count=dishes.filter(d=>canMake(d,available)).length
    const issue=bill.count?bill.issue:freeIssue(s,own)
    pop.querySelector('.credit').textContent=`钱袋 ${s.cash} 元${supplied?' · 自家 '+supplied:''}`
    pop.querySelector('.estimate').textContent=issue||(!count?'选齐一道菜的主材才能开门':`可选 ${count} 种菜 · 本次备货 ${bill.count} 份`)
    confirm.disabled=!!issue||!count
    confirm.textContent=bill.cost?`付 ${bill.cost} 元开门`:bill.count?'备好开门':'用库存开门'
  }
  pop.querySelector('input').onchange=e=>{home=e.target.checked;render()}
  pop.querySelector('[data-empty]').onclick=()=>{for(const k in cart)delete cart[k];render()}
  pop.querySelector('.shelves').onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    const {add,more,less}=b.dataset,key=add||more||less
    cart[key]=Math.max(0,(cart[key]||0)+(less?-1:1))
    render()
  }
  confirm.onclick=()=>{
    if(!confirm.isConnected||confirm.disabled)return
    confirm.disabled=true
    if(bill.count){
      if(!buyStock(s,bill))return render()
      commit()
    }
    pop.close()
    openDay(bill.cost,dish&&canMake(dish,freeStock(s))?dish.key:null)
  }
  render()
}
