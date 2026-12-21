import {stove} from './stove.mjs'
import {recipeById} from '../systems/cooking/recipes.mjs'
import {assess,studio} from '../systems/career/workmanship.mjs'
import {ct} from '../data/career.mjs'
import {actorName} from '../data/actors.mjs'
import {bus,showTime} from '../data/travel.mjs'
import {cropCatalog} from '../data/catalog.mjs'
import {sound} from '../audio/sound.mjs'
import {drawCrop,sprite} from '../shared/artwork.mjs'
import {icon} from '../shared/icons.mjs'
import {drawing} from '../shared/satchel.mjs'
import {portraitStyle} from '../render/cast-portraits.mjs'
import {
  shopRule,knownDishes,nextGuest,readiness,canOpenShop,openShop,quoteTable,serveTable,shiftIssue
} from '../systems/career/shop.mjs'

function picture(tile,shop=false){
  const canvas=document.createElement('canvas')
  canvas.width=336
  canvas.height=306
  canvas.setAttribute('aria-hidden','true')
  const c=canvas.getContext('2d')
  if(shop)sprite(c,'district',4,168,294,334,259)
  else{
    sprite(c,'kitchen',2,168,305,334,303)
    sprite(c,'meals',tile,165,248,242,211)
  }
  return canvas
}

// 手指端碗到桌前。轻点、键盘与拖动共用同一张待结算账单。
function carry(plate,target,serve){
  let drag
  const onTray=e=>{
    const r=target.getBoundingClientRect()
    return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom
  }
  plate.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    drag={x:e.clientX,y:e.clientY,id:e.pointerId,moved:false}
    plate.setPointerCapture(e.pointerId)
  }
  plate.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(Math.hypot(dx,dy)>6)drag.moved=true
    if(!drag.moved)return
    plate.style.translate=dx+'px '+dy+'px'
    target.classList.toggle('psReady',onTray(e))
  }
  function reset(){
    target.classList.remove('psReady')
    plate.style.translate=''
    drag=null
  }
  plate.onpointercancel=reset
  plate.onpointerup=e=>{
    if(!drag||drag.id!==e.pointerId)return
    const send=drag.moved&&onTray(e)
    reset()
    if(send)serve()
  }
  target.onclick=serve
}

export function renderPartnerShop(host,s,{independent=false,close,commit,leave=close,reduced,practice=false}){
  const own=independent,ledger=s.career.shop,dishes=knownDishes(s),r=shopRule
  host.innerHTML=`<article id="partnerShop" aria-labelledby="ps-title">
    <header><h2 id="ps-title"></h2><span>${icon('clock')}<b></b></span>
      <span>${icon('coin')}<b></b></span><button class="round" data-exit>${icon('close')}</button></header>
    <div class="psBrief"><i aria-hidden="true"></i><p aria-live="polite"></p><small></small></div>
    <div class="psTable"><canvas aria-hidden="true" width="1000" height="480"></canvas><div></div></div>
    <div class="psOrder">
      <div class="psSource"><button data-kitchen></button><button data-market></button></div>
      <div class="psBill" role="status"><p></p><b></b></div>
      <div class="psActions"><button data-back></button><button class="primary" data-next></button></div>
    </div></article>`
  const card=host.firstElementChild,q=sel=>card.querySelector(sel)
  const table=q('.psTable>div'),source=q('.psSource'),face=q('.psBrief i'),speech=q('.psBrief p')
  const small=q('.psBrief small'),info=q('.psBill p'),net=q('.psBill b')
  const next=q('[data-next]'),back=q('[data-back]'),kitchen=q('[data-kitchen]'),market=q('[data-market]')
  drawCrop(q('.psTable>canvas').getContext('2d'),'activities',0,629,1254,625,0,0,1000,480)
  let dish,bill,work,result,customer,issue=''
  const focus=node=>(node.disabled?q('[data-exit]'):node).focus({preventScroll:true})
  const stage=step=>{
    card.dataset.stage=step
    q('.wrCook')?.remove()
    q('[data-exit]').onclick=['sign','lease'].includes(step)?leave:close
    table.replaceChildren()
    q('h2').textContent=ct(own&&!ledger.opened?'shopLeaseTitle':own?'shopOwn':'shopTogether')
    q('header span b').textContent=showTime(s.minute)
    q('header span+span b').textContent=ct('shopCash',{cash:s.cash})
    source.hidden=step!=='prep'
    face.hidden=!['prep','serve','paid'].includes(step)
    small.hidden=face.hidden
    back.hidden=!['sign','serve','cook'].includes(step)
    net.classList.remove('psWarn')
    next.disabled=false
  }
  q('[data-exit]').setAttribute('aria-label',ct('shopClose'))
  q('[data-exit]').onclick=close

  function lease(sign=false){
    stage(sign?'sign':'lease')
    table.append(picture(null,true))
    const ready=canOpenShop(s)&&s.minute<bus.lastBack
    speech.textContent=sign?ct('shopCheck',{cost:r.openCost,cash:s.cash-r.openCost}):
      s.minute>=bus.lastBack?ct('shopTime',{last:showTime(bus.lastBack)}):ct(ready?'shopReady':'shopHold')
    info.textContent=ct('shopPractice',readiness(s))
    net.textContent=issue
    back.hidden=false
    back.textContent=ct(sign?'shopBack':'shopLeave')
    back.onclick=sign?()=>lease():leave
    next.textContent=sign?ct('shopStamp'):ct('shopSign',{cost:r.openCost})
    next.disabled=!ready
    next.onclick=()=>{
      if(!sign){sound.fx('letter');return lease(true)}
      if(!openShop(s)){issue=ct('shopChanged');return lease()}
      commit(ct('shopOpenLog',{cost:ledger.capital}))
      sound.fx('success')
      close()
    }
    focus(ready?next:back)
  }

  function showBill(){
    info.textContent=ct(own?'shopOwnBill':'shopBill',{...bill,chef:actorName('noodles')})
    net.textContent=bill.issue||ct('shopNet',bill)
    net.classList.toggle('psWarn',Boolean(bill.issue))
    next.disabled=Boolean(bill.issue)
  }
  function pick(selected,buy){
    dish=selected
    const home=quoteTable(s,own,dish.key,false),bought=quoteTable(s,own,dish.key,true)
    bill=(buy??(home.have<home.amount))?bought:home
    for(const button of table.querySelectorAll('[data-dish]'))
      button.setAttribute('aria-pressed',String(button.dataset.dish===dish.key))
    kitchen.innerHTML=drawing(cropCatalog[bill.crop].art)
    kitchen.append(ct('shopHave',home))
    market.textContent=ct('shopBuyAll',bought)
    kitchen.setAttribute('aria-pressed',String(!bill.buy))
    market.setAttribute('aria-pressed',String(bill.buy))
    const bonus=[]
    if(home.signature)bonus.push('招牌菜 +'+home.signature+' 元')
    if(bill.matched)bonus.push(ct('shopWarm',{value:r.favoriteBonus}))
    if(customer.regular)bonus.push(ct('shopAgain',{value:r.regularBonus}))
    showBill()
    if(bonus.length)info.textContent=bonus.join(' · ')+'　'+info.textContent
  }
  function begin(){
    stage('prep')
    issue=shiftIssue(s,own)
    if(issue||!dishes.length){
      stage('closed')
      table.append(picture(null,true))
      speech.textContent=issue||ct('shopHold')
      info.textContent=ct('shopTotals',ledger)
      net.textContent=ct('shopTab',ledger)
      next.textContent=ct('shopFinish')
      next.onclick=close
      return focus(next)
    }
    customer=nextGuest(s,own)
    face.style.cssText=portraitStyle(customer.name)
    speech.textContent=customer.name+'　'+customer.wish
    small.textContent=ct('shopTable',{turn:customer.taken+1,max:r.servings})
    table.setAttribute('aria-label',ct('shopMenu'))
    for(const d of dishes){
      const bowl=document.createElement('button'),tag=document.createElement('b')
      bowl.dataset.dish=d.key
      tag.textContent=d.label
      bowl.append(picture(d.tile),tag)
      bowl.onclick=()=>{sound.fx('tap');pick(d)}
      table.append(bowl)
    }
    pick(dish||dishes.find(d=>d.key===studio(s,'cook').special)||dishes[0])
    next.textContent=ct('shopPrep')
    next.onclick=prepare
    focus(q('[data-dish][aria-pressed=true]'))
  }
  kitchen.onclick=()=>{pick(dish,false);sound.fx('tap')}
  market.onclick=()=>{pick(dish,true);sound.fx('tap')}
  function prepare(){
    if(card.dataset.stage!=='prep'||bill.issue)return
    stage('cook')
    const tools=document.createElement('div')
    tools.className='wrCook'
    q('.psOrder').prepend(tools)
    back.textContent='重选';back.onclick=begin
    stove(s,dish,customer,{table,tools,next,speech,info,net,reduced,done:plateUp})
    focus(tools.querySelector('button'))
  }
  function plateUp(outcome){
    work=outcome
    result=assess(s,'cook',dish.key,work)
    stage('serve')
    table.removeAttribute('aria-label')
    const plate=document.createElement('div'),target=document.createElement('button')
    plate.className='psPlate'
    target.className='psTray'
    plate.append(picture(dish.tile))
    target.textContent=ct('shopPut')
    table.append(plate,target)
    carry(plate,target,serve)
    speech.textContent=result.grade+' · '+ct('shopDrag')
    small.textContent=dish.label
    showBill()
    net.textContent='预计净得 '+(bill.net+result.delta)+' 元（手艺 '+(result.delta>=0?'+':'')+result.delta+'）'
    back.textContent=ct('shopSelect')
    back.onclick=begin
    next.textContent=ct('shopSend',{guest:customer.name})
    next.onclick=serve
    sound.fx('letter')
    focus(next)
  }
  function serve(){
    if(card.dataset.stage!=='serve')return
    if(!serveTable(s,bill,work)){
      begin()
      net.textContent=ct('shopChanged')
      return
    }
    stage('paid')
    const done=result.grade+' · '+ct('shopDone',{...bill,price:bill.price+result.delta,net:bill.net+result.delta})
    const stamp=document.createElement('strong')
    stamp.textContent=done
    table.append(stamp,picture(dish.tile))
    speech.textContent=customer.name+'　'+(work.notes.length?work.notes.join('，')+'。下回再试试！':bill.matched?customer.guest.thanks:'火候和味道都刚好！')
    info.textContent=ct('shopTotals',ledger)
    net.textContent=ct('shopTab',ledger)
    const reason=shiftIssue(s,own)
    next.textContent=ct(reason?'shopFinish':'shopNext')
    next.onclick=reason?close:begin
    sound.fx(bill.matched?'heart':'success')
    commit(done)
    if(card.isConnected)focus(next)
  }
  card.onkeydown=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return
    const key=e.key.toLowerCase()
    if(e.repeat&&[' ','enter','e'].includes(key)){e.preventDefault();return}
    if(key==='e'||(key==='escape'&&['sign','serve','cook'].includes(card.dataset.stage))){
      e.preventDefault()
      e.stopPropagation()
      return (key==='e'?next:back).click()
    }
    if(card.dataset.stage==='prep'&&['arrowleft','arrowright'].includes(key)){
      e.preventDefault()
      const index=(dishes.indexOf(dish)+(key==='arrowleft'?-1:1)+dishes.length)%dishes.length
      const choice=table.querySelectorAll('[data-dish]')[index]
      choice.click()
      focus(choice)
    }
  }
  function trial(){
    stage('cook')
    const tools=document.createElement('div')
    tools.className='wrCook';q('.psOrder').prepend(tools)
    back.textContent='回饭铺';back.onclick=close
    q('h2').textContent='试菜 · 不扣料'
    const egg={...recipeById('egg'),key:'egg'}
    stove(s,egg,{name:'试菜',guest:{id:1}},{table,tools,next,speech,info,net,reduced,done:outcome=>{
      stage('trial')
      table.append(picture(egg.tile))
      speech.textContent='蛋炒饭 · '+assess(s,'cook','egg',outcome).grade
      info.textContent=outcome.notes.join('，')||'蛋香四溢，米粒松散。'
      net.textContent='试菜不计营业收入和熟练度'
      next.textContent='再练一次';next.onclick=trial;focus(next)
    }})
    focus(tools.querySelector('button'))
  }
  if(practice)trial()
  else if(own&&!ledger.opened)lease()
  else begin()
}
