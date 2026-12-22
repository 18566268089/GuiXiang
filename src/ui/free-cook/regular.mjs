import {shiftIssue} from '../../systems/career/shop.mjs'
import {tableOrder,deliverTable} from '../../systems/career/regular-service.mjs'
import {mountHall,standAtTool} from './hall.mjs'
import {names,tableRecipes} from './menu.mjs'
import {art,plate} from './paint.mjs'

// 常客在正式开门前已经坐下，回堂屋送餐时保持同一位客人和同一份报价。
export function regularTable({s,own,hero,venue,reduced,attachHall,$,commit,show,beep,start,hide,resume,exit}){
  const hall=$('hall'),pop=$('popup')
  let guest,plated,dispose,paid=false
  function clear(){
    dispose?.();dispose=null;hall.hidden=true
  }
  function begin(key){
    const next=tableOrder(s,own,key)
    if(!next)return show('暂时无法接单','<p>'+(shiftIssue(s,own)||'请先摆好炒锅，在锅前留出操作位置。')+'</p><button class="cta" data-do="exit">回面馆</button>','result')
    clear();paid=false;plated=null;guest=next
    standAtTool(s,own,hero,guest.method)
    start(guest,guest.method)
  }
  function book(){
    const list=guest.menu.map(d=>{
      const r=tableRecipes[d.key]
      const pair=r.key.map(id=>'<span>'+art(id)+names[id]+'</span>').join('＋')
      return `<article data-recipe="${d.key}">${plate(d.key)}
        <div><h3>${d.label}${guest.dish===d.key?'<small>制作中</small>':''}</h3><div class="recipePair">${pair}</div></div>
        <button class="secondary" data-do="regularRecipe" data-id="${d.key}">${guest.dish===d.key?'继续':'做这道'}</button>
        <p>${r.how} <em>调味 · ${names[r.seasoning]}</em></p></article>`
    }).join('')
    show('手写菜谱 · 常客点单','<div class="recipeBook"><section>'+list+'</section></div>','recipes')
  }
  function changeSource(){
    const ref=tableOrder(s,own,guest.dish,!guest.bill.buy)
    if(!ref||ref.bill.issue)return ref?.bill.issue||'暂时无法换料。'
    guest.bill=ref.bill
    const b=ref.bill
    return b.buy?'上菜时扣代购费 '+b.cost+' 元':'上菜时扣自家'+b.crop+' '+b.amount+' 份'
  }
  function backToStation(){
    if(paid)return exit()
    clear();plated=null;resume()
  }
  function pay(id){
    if(paid||!plated||pop.open||id!==guest.id)return
    const result=deliverTable(s,guest,plated)
    if(!result)return show('本单未结算','<p>食材或订单有变化，请回面馆重新接单。</p><button class="cta" data-do="exit">回面馆</button>','result')
    paid=true;plated=null;commit();beep('win')
    const {bill}=guest,next=tableOrder(s,own)
    const more=next?`<div class="nextGuest">下一桌　${next.who} · ${next.label}</div>`:'<p>'+shiftIssue(s,own)+'</p>'
    show('上桌结账',`<div class="result diningResult">${plate(guest.dish)}<div>
      <strong>${guest.who}</strong><h2>${guest.label} · ${result.grade}</h2><p>${result.reason}</p>
      </div></div><div class="incomeLine">餐费 ${result.price} 元${bill.share?'　分成 '+bill.share+' 元':''}
      ${bill.buy?'代购 '+bill.cost+' 元':'自带'+bill.crop+' ×'+bill.amount}<b>净得 ${result.net} 元</b></div>
      ${more}<div class="resultFoot"><button class="secondary" data-do="exit">回面馆</button>
      ${next?'<button class="cta" data-do="quick">快速下一单</button>':''}</div>`,'payment')
  }
  function send(meal){
    if(plated||paid)return
    hide();plated=meal;hall.hidden=false
    dispose=mountHall(hall,{s,own,hero,venue,reduced,attachHall,orders:[guest],tableDelivery:true,ready:guest.label,
      readyKey:guest.dish,onGuest:pay,onBack:backToStation,onReturn:backToStation,onDoor(after){
        show('离开面馆？','<p>这份菜还没送到，离开会取消制作，不扣食材或钱。</p><div class="resultFoot"><button class="secondary" data-do="close">继续送餐</button><button class="cta" data-do="leaveTable">离开</button></div>')
        pop.querySelector('[data-do=leaveTable]').onclick=e=>{e.stopPropagation();exit(false,after||(()=>{}))}
      }})
  }
  pop.addEventListener('close',()=>{if(paid&&!pop.open)exit()})
  return {begin,book,changeSource,send,clear,backToStation}
}
