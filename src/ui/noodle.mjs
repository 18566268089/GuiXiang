import {actorName} from '../data/actors.mjs'
import {ct} from '../data/career.mjs'
import {sound} from '../audio/sound.mjs'
import {sprite,drawCrop} from '../shared/artwork.mjs'
import {icon} from '../shared/icons.mjs'
import {portraitStyle} from '../render/cast-portraits.mjs'
import {fullness,foodInfo,canEat,mealText as text} from '../systems/life/diet.mjs'
import {bowls,chatAtShop,orderBowl,finishBowl} from '../systems/travel/noodle.mjs'

// 和自家灶台共用木桌、青花碗及面食图。上桌后可直接点碗结账。
function drawDish(canvas,key,empty){
  const c=canvas.getContext('2d')
  sprite(c,'kitchen',2,210,390,418,380)
  if(empty)return
  sprite(c,'meals',3,205,330,317,272)
  if(key==='eggNoodles')sprite(c,'meals',2,259,250,138,111)
}

export function mountNoodle(layer,s,{persist,close,reduced}){
  const chef=actorName('noodles')
  let key=s.dining.last||bowls[0],social=false,served=null,paid=false
  layer.innerHTML=`<article id="noodle" aria-labelledby="noodleTitle">
    <header><h2 id="noodleTitle"></h2><span>${icon('food')}<b></b></span><span>${icon('coin')}<b></b></span>
      <button class="round" type="button" data-exit>${icon('close')}</button></header>
    <div class="noodleTalk"><i aria-hidden="true" style="${portraitStyle(chef)}"></i><p aria-live="polite"></p>
      <button type="button" data-chat></button></div>
    <div class="noodleTable"><canvas width="960" height="440" aria-hidden="true"></canvas><div></div>
      ${s.career.invited?'<button class="apronTag" data-do="partner">'+ct(s.career.partner?'shopBusy':'shopJoin')+'</button>':''}</div>
    <div class="noodleSlip">
      <button type="button" data-side>${icon('tea')}<span></span></button>
      <p role="status"></p><button type="button" class="primary" data-next></button>
    </div></article>`
  const card=layer.firstElementChild,q=selector=>card.querySelector(selector)
  const chat=q('[data-chat]'),next=q('[data-next]'),side=q('[data-side]'),table=q('.noodleTable div')
  q('h2').textContent=text('noodleShop')
  q('[data-exit]').setAttribute('aria-label',text('noodleLeave'))
  chat.textContent=text(s.trip.visit?'noodleChat':'noodleKitchen')
  drawCrop(q('.noodleTable>canvas').getContext('2d'),'activities',0,629,1254,625,0,0,960,440)

  function speech(){
    if(paid)return text(served.taste?'noodleThanks':social?'noodleMemory':'noodleFarewell')
    if(served){
      if(!social)return text(key==='eggNoodles'?'noodleReadyEgg':'noodleReady')
      if(!served.taste)return text('noodleShareAgain')
      return text(s.trip.city==='truth'?'noodleShareTruth':'noodleShareAway')
    }
    if(social)return text(s.dining.sharedDay?'noodleSeat':'noodleOffer')
    return s.dining.last?text('noodleRemember',{dish:foodInfo(s.dining.last).name}):text('noodleHello')
  }
  function paint(){
    const quote=served||orderBowl(s,key,social),food=foodInfo(key)
    const together=s.dining.sharedDay===s.day
    card.dataset.step=paid?'paid':served?'served':'menu'
    q('header span b').textContent=text('noodleFull',{value:fullness(s)})
    q('header span+span b').textContent=text('noodleMoney',{cash:s.cash})
    q('.noodleTalk p').textContent=chef+'　'+speech()
    chat.hidden=Boolean(served)
    side.hidden=paid
    side.disabled=!served&&together
    side.setAttribute('aria-pressed',String(social&&!served))
    q('[data-side] span').textContent=text(served?'noodleChange':together?'noodleTomorrow':
      !s.dining.sharedDay?'noodleSample':social?'noodleTogether':'noodleInvite',{chef})
    const perks=text('noodleBoost',{food:food.fullness,energy:food.energy,mood:food.mood})
    const slip=q('.noodleSlip p')
    slip.classList.toggle('warn',Boolean(quote.reason))
    slip.textContent=paid?text(quote.taste?'noodleTreat':'noodlePaid',{price:quote.price,cash:s.cash,chef}):
      quote.reason||(social&&canEat(s,key)?text('noodleSocialFull',{chef}):perks)
    next.disabled=Boolean(quote.reason)
    next.textContent=text(paid?'noodleFinish':served?(quote.taste?'noodleFree':'noodlePay'):
      quote.taste?'noodleTaste':'noodleOrder',{price:quote.price})

    table.replaceChildren()
    const choices=served?(social?[key,key]:[key]):bowls
    for(const [i,id] of choices.entries()){
      const dish=foodInfo(id)
      const bowl=document.createElement(paid?'div':'button')
      bowl.className='noodleBowl'
      bowl.innerHTML='<canvas width="420" height="400" aria-hidden="true"></canvas><b></b>'
      if(!served){
        bowl.dataset.bowl=id
        bowl.setAttribute('aria-pressed',String(key===id))
        bowl.onclick=()=>{key=id;sound.fx('tap');paint();q('[aria-pressed=true][data-bowl]').focus({preventScroll:true})}
      }else if(!paid){
        bowl.setAttribute('aria-label',next.textContent)
        bowl.tabIndex=-1
        bowl.onclick=()=>next.click()
        if(!reduced)bowl.animate([{transform:'translateY(-8%)',opacity:.6},{transform:'none',opacity:1}],{duration:350})
      }
      drawDish(bowl.querySelector('canvas'),id,paid)
      const label=bowl.querySelector('b')
      if(paid)label.hidden=true
      else if(served&&social)label.textContent=actorName(i?'noodles':'player')
      else label.textContent=dish.name+(served?'':' · '+text('noodleMoney',{cash:dish.price}))
      table.append(bowl)
    }
  }
  q('[data-exit]').onclick=close
  chat.onclick=()=>{if(!served&&chatAtShop(s)){persist();close()}}
  side.onclick=()=>{
    if(served)served=null
    else social=!social
    sound.fx('tap')
    paint()
  }
  next.onclick=()=>{
    if(paid)return close()
    if(!served){
      served=orderBowl(s,key,social)
      sound.fx('letter')
    }else{
      paid=finishBowl(s,served)
      if(paid){persist();sound.fx(social?'heart':'success')}
      else served=null
    }
    paint()
    next.focus({preventScroll:true})
  }
  card.onkeydown=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return
    if(e.repeat&&[' ','Enter'].includes(e.key)){e.preventDefault();return}
    // 结账离桌时不能把同一次 E 再传给地图上的面馆。
    if(e.key.toLowerCase()==='e'){e.preventDefault();e.stopPropagation();if(!e.repeat)next.click()}
    if(!served&&['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault()
      q('[data-bowl][aria-pressed=false]').click()
    }
  }
  paint()
  q('[data-bowl][aria-pressed=true]').focus({preventScroll:true})
}
