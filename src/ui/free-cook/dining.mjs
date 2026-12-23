import {waitingOrders,quoteOrder,deliverOrder,serviceSetup,freeIssue} from '../../systems/career/free-service.mjs'
import {mountHall,standAtTool} from './hall.mjs'
import {recipes,tickets} from './menu.mjs'
import {plate} from './paint.mjs'

// 堂内的对照单、主角使用的操作台、交付对象分别维护。只有交付会更新营业账本。
export function dining({s,own,hero,venue,reduced,attachHall,$,commit,show,beep,start,resume,hide,updateStock,leave,exit}){
  const {capacity}=serviceSetup(s,own)
  const hall=$('hall'),pop=$('popup')
  let guests=[],selected=null,draft=null,plated=null,dispose,upNext,receipt
  let turns=0,income=0,spent=0
  const find=id=>guests.find(o=>o.id===id)
  const summary=()=>`本轮接待 ${turns} 桌，到账 ${income} 元，备货支出 ${spent} 元。`
  function arrange(preferred,served){
    const rest=guests.filter(o=>o.id!==served)
    const ids=waitingOrders(s,own,rest.map(o=>o.id),preferred,served)
    const seats=new Set(rest.filter(o=>ids.includes(o.id)).map(o=>o.no))
    const vacant=Array.from({length:capacity},(_,i)=>i+1).filter(n=>!seats.has(n))
    guests=ids.map(id=>{
      const o=tickets[id],{name:label,method,tool}=recipes[o.dish]
      return rest.find(g=>g.id===id)||{...o,label,method,tool,no:vacant.shift()}
    })
  }
  function clear(){
    dispose?.();dispose=null;hall.hidden=true
  }
  function enter(method,id){
    const ref=find(id)||guests.find(o=>o.method===method)||guests[0]
    if(!ref)return
    pop.close();clear()
    draft={method,ref};plated=null;receipt=null;selected=ref.id
    start(ref,method)
  }
  function backToStation(){
    if(!draft)return
    const carrying=!!plated
    plated=null
    clear();resume(carrying,draft.ref)
  }
  function chooseStation(method){
    if(plated||pop.open)return
    if(draft?.method===method&&(draft.started||selected===draft.ref.id))return backToStation()
    if(draft?.started){
      show('换到'+recipes[method].tool+'？',`<p>${recipes[draft.method].tool}还有一份正在做。换台会清空这份进度，食材放回架上。</p>
        <div class="resultFoot"><button class="secondary" data-do="close">先不换</button><button class="cta" data-do="changeStation" data-id="${method}">换台备菜</button></div>`)
    }else enter(method,selected)
  }
  function chooseGuest(id){
    const guest=find(id)
    if(!guest||pop.open)return
    if(!plated){selected=selected===id?null:id;draw();return}
    if(plated.dish===guest.dish)return pay(id)
    show('送给'+guest.who+'吗？',`<div class="compareDishes"><div>${plate(guest.dish)}点的是 · ${guest.label}</div>
      <div>${plate(plated.dish)}端的是 · ${recipes[plated.dish].name}</div></div>
      <p>送错菜，这位客人会不满意。照常扣料和计时，这一桌不收钱。</p>
      <div class="resultFoot"><button class="secondary" data-do="close">换一位</button><button class="cta" data-do="deliver" data-id="${id}">就给这位</button></div>`)
  }
  function draw(){
    dispose?.()
    hall.hidden=false
    dispose=mountHall(hall,{s,own,hero,orders:guests,selected,venue,reduced,resume:draft?.method,
      ready:plated?recipes[plated.dish].name:'',readyKey:plated?.dish,
      attachHall,onDoor:after=>closeDay(after||(()=>{})),
      onStation:chooseStation,onGuest:chooseGuest,onBack:leave,onReturn:backToStation})
  }
  function toHall(started){
    pop.close();hide()
    if(draft&&!started)draft=null
    else if(draft)draft.started=true
    draw()
  }
  function open(cost,preferred,meal){
    spent=cost;arrange(preferred)
    selected=guests[0]?.id===preferred?preferred:null
    if(meal){
      draft={method:meal.kind,ref:find(preferred)}
      return send(meal)
    }
    toHall(false)
  }
  function send(meal){
    plated=meal;selected=null
    toHall(true)
  }
  function pay(id){
    const customer=find(id)
    if(!plated||!customer)return
    const paid=deliverOrder(s,quoteOrder(s,own,id),plated)
    if(!paid)return show('本单未结算','<p>订单或库存有变化，请回店重新开门。</p><button class="cta" data-do="exit">回饭铺</button>')
    plated=null;draft=null;selected=null
    turns++;income+=paid.net;updateStock();commit()
    const before=guests
    arrange(undefined,id)
    const gone=before.filter(o=>o.id!==id&&!find(o.id)).map(o=>o.label)
    receipt={...paid,gone}
    upNext=guests[0]
    beep(paid.ok?'win':'fail')
    // 错桌确认仍在顶层。先收起它，换回堂屋后再用 showModal 打开结算。
    if(pop.open)pop.close()
    draw();showReceipt()
  }
  function showReceipt(){
    const r=receipt
    const next=upNext?`<div class="nextGuest"><span>接着做</span><button data-do="nextGuest" title="换一单">${upNext.who} · ${upNext.label} · ${upNext.tool}${guests.length>1?'　换一位':''}</button></div>`:
      `<p>${freeIssue(s,own)||'主材售罄，自动打烊。'} ${summary()}</p>`
    show('上桌结账',`<div class="result diningResult">${plate(r.delivered)}<div>
      <strong>${r.who}</strong><h2 class="${r.ok?'':'bad'}">${r.title} · ${r.grade}</h2>
      <p>${r.reason}</p>${r.note?'<small>'+r.note+'</small>':''}</div></div>
      <div class="incomeLine">餐费 ${r.price} 元${r.bonus?'（含口味奖 '+r.bonus+' 元）':''}${r.share?'　分成 '+r.share+' 元':''}<b>到账 ${r.net} 元</b></div>
      ${r.gone.length&&upNext?'<p>余料不够再做'+r.gone.join('、')+'，相应订单已撤下。</p>':''}
      ${next}<div class="resultFoot">${upNext?'<button class="secondary" data-do="close">回面馆</button><button class="cta" data-do="quick">快速下一单</button>':'<button class="cta" data-do="exit">打烊回店</button>'}</div>`,'payment')
  }
  function action(act,id){
    if(act==='changeStation'&&recipes[id])enter(id,selected)
    else if(act==='deliver')pay(+id)
    else if(act==='quick'&&receipt&&upNext){
      standAtTool(s,own,hero,upNext.method)
      enter(upNext.method,upNext.id)
    }
    else if(act==='nextGuest'&&receipt&&upNext&&guests.length>1){
      upNext=guests[(guests.indexOf(upNext)+1)%guests.length];showReceipt()
    }else return false
    return true
  }
  function closeDay(afterDoor){
    show('今天打烊吗？',`<p>${summary()}剩余库存会保留。${draft?.started?'正在做的这份会取消，不扣食材。':''}</p>
      <div class="resultFoot"><button class="secondary" data-do="close">继续营业</button><button class="cta" data-do="exit">${afterDoor?'打烊出门':'打烊回店'}</button></div>`)
    if(afterDoor)pop.querySelector('[data-do=exit]').onclick=e=>{e.stopPropagation();exit(false,afterDoor)}
  }
  pop.addEventListener('close',()=>{
    if(receipt&&!pop.open){
      receipt=null
      if(!guests.length)exit()
    }
  })
  return {open,send,action,toHall,clear,closeDay}
}
