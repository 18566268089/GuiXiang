import {drawing,bindGoodsArt} from './satchel.mjs'
import {pockets,pocketFor} from './satchel-data.mjs'
import {icon} from './icons.mjs'

// 沿用当天的货单、标价和限购条件。只在拿起后按下购买才交给经营逻辑结算。
export function marketStall(s,store,{esc,act,unavailable,tap}){
 let pocket='all',selected='',scroll=0
 const spec={kind:'stall',title:store.title,mount,refresh(){
  store=store.refresh()
  return spec
 }}
 function mount(layer,nested){
  if(!layer.querySelector('#market-stall')){
   layer.innerHTML='<article id="market-stall" role="dialog" aria-modal="true" aria-label="柳溪集市"></article>'
   bindGoodsArt(layer.firstElementChild)
  }
  const stall=layer.firstElementChild
  const stock=store.items.filter(o=>pocket==='all'||pocketFor(o.label)===pocket)
  const held=stock.find(o=>o.label===selected)
  const shortage=k=>Math.max(0,(s.business.plan?.needs?.[k]||0)-(s.bag[k]||0))
  const pending=store.items.filter(o=>shortage(o.label))
  const tabs=pockets.map(p=>'<button type="button" data-shelf="'+p.id+'" aria-pressed="'+(p.id===pocket)+'">'+(p.id==='all'?'全摊':p.label)+'</button>').join('')
  const trays=stock.map(o=>'<button type="button" data-stock="'+esc(o.label)+'" aria-pressed="'+(o===held)+'">'+
   drawing(o.label)+'<span>'+esc(o.label)+' <b>'+o.cost+'元</b></span>'+
   (shortage(o.label)?'<small>缺 '+shortage(o.label)+'</small>':'')+'</button>').join('')
  function priceTag(){
   if(!held){
    const line=pending.length?'备货还缺'+pending.slice(0,3).map(o=>o.label+' × '+shortage(o.label)).join('、'):(s.town?.bulletin||store.sub)
    return '<div class="stallGreeting"><b>'+esc(line)+'</b><span>点货物看价签，买下后放进行囊。</span></div>'
   }
   const reason=unavailable(held)
   return '<div class="stallQuote"><b>'+esc(held.label)+' · '+held.cost+' 元 / 份</b><span>'+esc(held.desc)+'</span></div>'+
    '<button type="button" data-buy '+(reason?'disabled':'')+'>'+(reason?esc(reason):'买一份')+'<small>用时 '+held.time+' 分钟</small></button>'
  }
  stall.innerHTML='<header>'+(nested?'<button type="button" data-cmd="back" aria-label="返回">'+icon('back')+'</button>':'<i></i>')+
   '<h2>'+esc(store.title)+'</h2><button type="button" data-cmd="close" aria-label="离开摊位">'+icon('close')+'</button></header>'+
   '<div class="stallFunds"><span>'+esc(store.sub)+'</span><b>'+icon('coin')+s.money.toLocaleString('zh-CN')+' 元</b></div>'+
   '<nav class="stallTabs" aria-label="逛摊位">'+tabs+'</nav><div class="stallShelves">'+trays+'</div>'+
   '<div class="stallSlip" aria-live="polite">'+priceTag()+'</div>'
  const shelf=stall.querySelector('.stallShelves')
  shelf.scrollTop=scroll
  const focus=[...stall.querySelectorAll('button')].find(b=>held?b.dataset.stock===selected:b.dataset.shelf===pocket)
  focus?.focus({preventScroll:true})
  stall.onclick=e=>{
   const b=e.target.closest('button')
   if(!b||b.disabled||b.dataset.cmd)return
   e.stopPropagation()
   tap()
   scroll=shelf.scrollTop
   if(b.hasAttribute('data-buy')){
    if(held)act(held)
    return
   }
   if(b.dataset.shelf){pocket=b.dataset.shelf;selected='';scroll=0}
   if(b.dataset.stock)selected=b.dataset.stock
   mount(layer,nested)
  }
 }
 return spec
}
