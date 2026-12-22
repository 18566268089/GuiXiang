import {actor} from '../data/actors.mjs'
import {ct} from '../data/career.mjs'
import {locations} from '../data/maps.mjs'
import {showTime} from '../data/travel.mjs'
import {leaseStatus,rememberLease,openShop} from '../systems/career/shop.mjs'
import {icon} from '../shared/icons.mjs'
import {source} from '../render/assets.mjs'
import {portraitStyle} from '../render/cast-portraits.mjs'
import {drawLease} from '../render/lease.mjs'
import {sound} from '../audio/sound.mjs'

function conditions(x){
  const recipes={now:x.recipes,need:x.count},practice={now:x.practice,need:x.min}
  return [
    ['Recipes',ct('leaseRecipeTerm',recipes),ct('leaseRecipeQty',recipes),x.missing.recipes],
    ['Practice',ct('leasePracticeTerm',practice),ct('leasePracticeQty',practice),x.missing.practice],
    ['Cash',ct('leaseCashTerm',x),ct('shopCash',x),x.missing.cash]
  ]
}
function advice(x){
  if(x.late)return ct('leaseLate')
  const gaps=conditions(x).filter(row=>row[3])
  if(!gaps.length)return ct('shopChanged')
  if(gaps.length===1)return ct('leaseShort'+gaps[0][0],{n:gaps[0][3]})
  const needs=gaps.map(([key,,,n])=>ct('leaseNeed'+key,{n})).join('，')
  return ct('leaseShortMany',{needs})
}

export function mountLease(host,s,{close,commit,enter}){
  host.innerHTML=`<section class="leaseScene" tabindex="-1" aria-label="${ct('leaseContract')}">
    <canvas aria-hidden="true"></canvas>
    <header><span>${icon('pin')}${locations.street}</span>
      <span>${showTime(s.minute)}<i></i>${icon('coin')}<strong></strong></span></header>
    <article class="leaseLine" aria-live="polite">
      <div class="leaseFace" aria-hidden="true"></div>
      <h2></h2><p class="leaseWords"></p><div class="leaseTerms"></div><div class="leaseChoices"></div>
    </article>
    <dialog class="leaseContract" aria-labelledby="lease-title">
      <div class="leasePlace">${locations.street}</div>
      <h2 id="lease-title">${ct('leaseContract')}</h2>
      <i aria-hidden="true">${ct('leaseSeal')}</i>
      <p>${ct('leaseIntro').replace('，','，<br>')}</p><dl></dl><p class="leaseDue"></p>
      <footer><button class="secondary" data-lease-action="back" autofocus>${ct('shopBack')}</button>
        <button class="primary" data-lease-action="sign">${ct('leaseSign')}</button></footer>
    </dialog>
  </section>`
  const root=host.firstElementChild,q=sel=>root.querySelector(sel)
  const sheet=q('dialog'),line=q('.leaseLine'),choices=q('.leaseChoices'),terms=q('.leaseTerms')
  const hero=actor('player')
  let pose,advance
  function paint(){
    if(root.isConnected)drawLease(q('canvas'),s,pose,line.getBoundingClientRect().top-root.getBoundingClientRect().top)
  }
  const observer=new ResizeObserver(paint)
  observer.observe(root)
  observer.observe(line)

  function say(step,words,answers,progress=[]){
    root.dataset.step=step
    const me=step==='reply'
    pose=step==='signed'?'key':me?'listen':'speak'
    q('header strong').textContent=ct('shopCash',s)
    q('h2').textContent=me?hero.fullName:ct('leaseOwner')
    q('.leaseFace').style.cssText=me?portraitStyle(hero.name):'background-image:url("'+source('leaseKeeper')+'")'
    q('.leaseWords').textContent=words
    terms.replaceChildren(...progress.map(([text,short])=>{
      const span=document.createElement('span')
      span.textContent=text
      if(short)span.className='leaseShort'
      return span
    }))
    advance=['start','reply','again'].includes(step)
    choices.replaceChildren(...answers.map(([action,label])=>{
      const button=document.createElement('button')
      button.textContent=ct(label)
      button.dataset.leaseAction=action
      button.className=advance?'leaseNext':action==='later'||step==='later'?'secondary':'primary'
      return button
    }))
    paint()
    const focus=advance?root:choices.firstElementChild
    focus.focus({preventScroll:true})
  }
  function offer(){
    if(rememberLease(s))commit()
    const x=leaseStatus(s)
    const progress=conditions(x).map(([,text,,gap])=>[text,gap])
    if(x.late)progress.push([ct('leaseTime'),true])
    say('offer',ct('leaseOffer',x)+'\n'+ct('leaseAsk'),[['later','leaseWait'],['check','leaseCheck']],progress)
  }
  function showContract(){
    const x=leaseStatus(s)
    q('dl').innerHTML=conditions(x).map(([key,,value,n])=>{
      const status=n?`<strong class="leaseShort">${ct('leaseLack'+key,{n})}</strong>`:'<b>✓</b>'
      return `<div><dt>${ct('lease'+key)}</dt><dd>${value}${status}</dd></div>`
    }).join('')
    const due=q('.leaseDue')
    due.textContent=x.missing.cash||x.late?ct('leasePay',x):ct('leaseDue',{cost:x.cost,cash:x.cash-x.cost})
    if(x.late)due.append(' · '+ct('leaseTime'))
    due.classList.toggle('leaseShort',!!x.missing.cash||x.late)
    sheet.showModal()
    sound.fx('letter')
  }
  function sign(){
    // 签字时以当前存档状态结算。关掉租约后连按不会再次进入结算。
    if(!sheet.open||root.dataset.step!=='offer')return
    sheet.close()
    if(!openShop(s)){
      say('insufficient',advice(leaseStatus(s)),[['street','leaseComeBack']])
      return
    }
    commit()
    sound.fx('success')
    say('signed',ct('leaseSigned'),[['in','leaseEnter']],[
      [ct('leaseGot')],[ct('leasePaid',{cost:s.career.shop.capital})],[ct('leaseLeft',s)]
    ])
  }
  function act(action){
    switch(action){
      case 'reply':return say('reply',ct('leaseReply'),[['offer','leaseNext']])
      case 'offer':return offer()
      case 'later':return say('later',ct('leaseLater'),[['street','leaseExit']])
      case 'check':return showContract()
      case 'back':return sheet.close()
      case 'sign':return sign()
      case 'street':return close()
      case 'in':return enter()
    }
  }
  root.onclick=e=>{
    const button=e.target.closest('[data-lease-action]')
    if(button)act(button.dataset.leaseAction)
    else if(advance&&!e.target.closest('header'))choices.firstElementChild.click()
  }
  root.onkeydown=e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return
    const key=e.key.toLowerCase()
    if(e.repeat&&[' ','enter','e','escape'].includes(key)){e.preventDefault();return}
    if(key==='e'||(advance&&[' ','enter'].includes(key))){
      e.preventDefault()
      // 离开对话后，同一次 E 不能再触发街上的铺面。
      e.stopPropagation()
      const target=e.target.closest('button')||(advance&&choices.firstElementChild)
      if(target)target.click()
    }
  }
  root.addEventListener('back',()=>{
    if(sheet.open)sheet.close()
    else if(root.dataset.step==='offer')act('later')
    else close()
  })
  if(leaseStatus(s).again)say('again',ct('leaseAgain'),[['offer','leaseResume']])
  else say('start',ct('leaseStart'),[['reply','leaseNext']])
  return ()=>{observer.disconnect();if(sheet.open)sheet.close()}
}
