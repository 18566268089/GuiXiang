import {sound} from '../audio/sound.mjs'
import {drawCrop} from '../shared/artwork.mjs'
import {icon} from '../shared/icons.mjs'
import {drawing} from '../shared/satchel.mjs'
import {seedOffers,seedRule,seedText as text,quoteSeeds,buySeeds,missingForLoan,loanCrop} from '../systems/farming/seed-shop.mjs'

// 挑选和核单都在摊上完成。离开时丢弃草稿，只有确认后的那张报价单可以入账。
export function mountSeedShop(layer,s,{persist,close,reduced}){
  const cart=Object.fromEntries(seedOffers.map(o=>[o.name,0]))
  const loanName=loanCrop(s),loanSeed=seedOffers.find(o=>o.name===loanName).seedName
  let bill=null,paid=false
  layer.innerHTML=`<article id="seedShop" aria-labelledby="stallTitle">
    <header><h2 id="stallTitle"></h2><span>${icon('coin')}<b data-cash></b></span>
      <button class="round" data-exit>${icon('close')}</button></header>
    <p class="stallHint" aria-live="polite"></p>
    <div class="stallWood"><canvas width="1100" height="550" aria-hidden="true"></canvas></div>
    <div class="stallOrder">
      <p class="stallLoan">${icon('leaf')}<span></span><button data-loan></button></p>
      <p class="stallWarning" role="alert"></p>
      <div class="stallAmount" role="status"><span></span><b data-sum></b></div>
      <div class="stallActions"><button data-back></button><button class="primary" data-next></button></div>
    </div></article>`
  const card=layer.firstElementChild,q=sel=>card.querySelector(sel)
  const back=q('[data-back]'),loan=q('[data-loan]'),next=q('[data-next]'),notice=q('.stallWarning')
  q('h2').textContent=text('stallName')
  q('[data-exit]').setAttribute('aria-label',text('stallLeave'))
  q('[data-exit]').onclick=close
  back.textContent=text('stallBack')
  loan.textContent=text('stallFill')
  const wood=q('.stallWood')
  drawCrop(q('canvas').getContext('2d'),'activities',0,629,1254,625,0,0,1100,550)

  const goods=seedOffers.map(o=>{
    const {name,seedName:seed,price,nights:days}=o
    const slot=document.createElement('div')
    slot.className='stallSlot'
    slot.innerHTML=`<button class="stallPick">
      <span class="stallPack">${drawing(o.seedArt)}${drawing(o.seedArt)}${drawing(o.art)}</span>
      <span class="stallTag"><b></b><em></em><small></small><span></span></span></button>
      <div class="stallCount"><button>−</button><strong></strong><button>+</button></div>
      <span class="stallParcel"></span>`
    wood.append(slot)
    const [pick,less,more]=slot.querySelectorAll('button')
    const qty=slot.querySelector('strong'),stock=slot.querySelector('.stallTag span')
    const pack=slot.querySelector('.stallPack'),parcel=slot.querySelector('.stallParcel')
    pick.dataset.seed=less.dataset.less=more.dataset.more=qty.dataset.qty=name
    less.setAttribute('aria-label',text('stallLess',{seed}))
    more.setAttribute('aria-label',text('stallMore',{seed}))
    slot.querySelector('b').textContent=seed
    slot.querySelector('em').textContent=text('stallPrice',{price})
    slot.querySelector('small').textContent=text('stallDays',{days})
    pick.onclick=more.onclick=()=>change(name,1)
    less.onclick=()=>change(name,-1)
    return {name,slot,pack,pick,less,paint(count,atLimit){
      const chosen=cart[name]
      slot.classList.toggle('chosen',chosen>0)
      pick.disabled=more.disabled=Boolean(bill)||atLimit
      less.disabled=Boolean(bill)||chosen===0
      stock.textContent=text('stallStock',{count})
      qty.textContent=chosen
      qty.setAttribute('aria-label',text('stallQty',{seed,count:chosen}))
      pick.setAttribute('aria-label',text('stallPick',{seed,price,days,count}))
      parcel.textContent=chosen?text('stallParcel',{count:chosen,cost:chosen*price}):text('stallSkip')
    }}
  })

  function paint(error=''){
    const quote=bill||quoteSeeds(s,cart),{count,total,reason}=quote
    const remaining=missingForLoan(s),needed=Math.max(0,remaining-cart[loanName])
    const limit=count>=seedRule.orderLimit
    card.dataset.step=paid?'paid':bill?'check':'pick'
    q('[data-cash]').textContent=text('stallCash',{cash:s.cash})
    q('.stallHint').textContent=text(paid?'stallReceipt':bill?'stallCheck':'stallHint')
    for(const item of goods)item.paint(s.seeds[item.name],limit)
    q('.stallLoan').hidden=!s.seedShop.debt
    const short=paid?remaining:needed
    q('.stallLoan span').textContent=text(short?'stallDue':remaining?'stallEnough':'stallReady',{seed:loanSeed,count:short})
    loan.hidden=Boolean(bill)||!needed
    loan.disabled=limit
    const warning=count&&reason?reason:limit?text('stallLimit',{count:seedRule.orderLimit}):''
    notice.textContent=error||(bill?'':warning)
    q('.stallAmount span').textContent=text(bill&&!paid?'stallBalance':'stallSum',{count,cash:s.cash-total})
    q('[data-sum]').textContent=text(paid?'stallPaid':'stallTotal',{total})
    back.hidden=!bill||paid
    next.textContent=text(paid?'stallDone':bill?'stallPay':'stallReview')
    next.disabled=!bill&&(!count||Boolean(reason))
  }
  function change(name,amount){
    if(bill||!amount)return
    cart[name]+=amount
    sound.fx(amount>0?'letter':'tap')
    paint()
    const {pack,pick,less}=goods.find(g=>g.name===name)
    if(!card.contains(document.activeElement))(pick.disabled?less:pick).focus({preventScroll:true})
    if(!reduced){
      pack.animate([{translate:'0 0'},{translate:'0 -5%'},{translate:'0 0'}],{duration:210})
    }
  }
  loan.onclick=()=>{
    const gap=missingForLoan(s)-cart[loanName]
    const available=seedRule.orderLimit-quoteSeeds(s,cart).count
    if(gap>0&&available>0)change(loanName,Math.min(gap,available))
  }
  back.onclick=()=>{
    if(!bill||paid)return
    bill=null
    sound.fx('tap')
    paint()
    next.focus({preventScroll:true})
  }
  next.onclick=()=>{
    if(paid)return close()
    if(!bill){
      const quote=quoteSeeds(s,cart)
      if(quote.reason)return paint(quote.reason)
      bill=quote
      sound.fx('letter')
    }else{
      paid=buySeeds(s,bill)
      if(!paid){bill=null;return paint(text('stallChanged'))}
      persist()
      sound.fx('success')
    }
    paint()
    next.focus({preventScroll:true})
  }
  card.onkeydown=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return
    const key=e.key.toLowerCase()
    if(key==='e'||(key==='escape'&&bill&&!paid)){
      e.preventDefault()
      e.stopPropagation()
      if(!e.repeat)(key==='e'?next:back).click()
    }else if(!bill&&['arrowleft','arrowright'].includes(key)){
      e.preventDefault()
      const from=goods.findIndex(g=>g.slot.contains(e.target)),dir=key==='arrowright'?1:-1
      for(let offset=1;offset<=goods.length;offset++){
        const {pick,less}=goods[(Math.max(0,from)+dir*offset+goods.length)%goods.length]
        if(!pick.disabled||!less.disabled)return (pick.disabled?less:pick).focus({preventScroll:true})
      }
    }else if(e.repeat&&[' ','enter'].includes(key))e.preventDefault()
  }
  paint()
  q('[data-seed]').focus({preventScroll:true})
}
