import {sound} from '../audio/sound.mjs'
import {portraitStyle} from '../render/cast-portraits.mjs'
import {drawJourney} from '../render/trip-object-art.mjs'
import {propRule,propScenes} from '../data/trip-objects.mjs'

// 联系人档案和热区共用同一组中心坐标。只有一人时居中。
function contactsFor(trip,targets){
  const known={chief:trip.chiefPhone,xu:trip.xuPhone}
  const contacts=targets.filter(t=>t.face&&known[t.id])
  return contacts.map(t=>({id:t.id,label:t.face,x:contacts.length===1?400:t.x+t.w/2}))
}
function pieces(step,v){
  const alt=step.variant==='paper'&&v.choice==='paper'||step.variant==='alone'&&!v.contacts.length
  const options=[]
  for(const b of step.targets){
    if(v.removed.has(b.id))continue
    if(!b.face)options.push(b)
    else{
      const contact=v.contacts.find(c=>c.id===b.id)
      if(contact)options.push({...b,x:contact.x-b.w/2})
    }
  }
  return {options,hint:alt&&step.altHint||step.hint,progress:alt&&step.altProgress||step.progress}
}

// 对话结束后只在本地摆弄东西。完成回调前既不决定路线，也不动玩家的行囊。
export function mountTripObject(layer,kind,s,{done,close,reduced=false}){
  const {place,title,steps}=propScenes[kind]
  const v={kind,step:0,removed:new Set(),choice:'',contacts:contactsFor(s.trip,steps[0].targets),progress:0,active:''}
  layer.hidden=false
  layer.innerHTML=`<article id="trip-object" data-kind="${kind}" role="dialog" aria-modal="true" aria-labelledby="trip-heading">
    <header><div><small></small><h2 id="trip-heading"></h2></div>
      <button class="trip-close" type="button">×</button></header>
    <div class="trip-view"><canvas aria-hidden="true"></canvas><div class="trip-pieces"></div></div>
    <footer><div><small></small><p id="trip-note" role="status"></p></div>
      <button class="trip-advance" type="button" aria-describedby="trip-note"><span></span><kbd>E</kbd></button></footer>
  </article>`
  const card=layer.firstElementChild,query=q=>card.querySelector(q)
  const board=query('.trip-view'),targets=query('.trip-pieces'),helper=query('.trip-advance'),exit=query('.trip-close')
  query('header small').textContent=place
  query('#trip-heading').textContent=title
  exit.setAttribute('aria-label',propRule.closeLabel)
  const ctx=query('canvas').getContext('2d')
  const scale=globalThis.ART_SCALE===.5?1.5:2
  ctx.canvas.width=800*scale;ctx.canvas.height=480*scale
  const message=query('#trip-note'),progress=query('footer small')
  const abort=new AbortController()
  const listen=(el,type,fn,cap=false)=>el.addEventListener(type,fn,{signal:abort.signal,capture:cap})
  let frame,timer,reading,drag,animating=false,current
  const paint=()=>drawJourney(ctx,v)
  function destroy(){
    abort.abort()
    cancelAnimationFrame(frame)
    clearTimeout(timer);clearTimeout(reading)
    card.remove()
  }
  function leave(success){
    if(abort.signal.aborted)return
    destroy()
    if(success)done(v.choice||undefined)
    else close()
  }
  function show(){
    const step=steps[v.step]
    const {options,hint,progress:status}=pieces(step,v)
    current=options
    card.dataset.step=v.step
    progress.textContent=status
    message.textContent=hint
    query('.trip-advance span').textContent=step.label
    if(step.reminder)reading=setTimeout(()=>{message.textContent=step.reminder},step.delayMs)
    targets.replaceChildren(...options.map(b=>{
      const btn=document.createElement('button')
      btn.type='button';btn.dataset.piece=b.id
      btn.setAttribute('aria-label',b.label);btn.setAttribute('aria-describedby','trip-note')
      btn.style.cssText='left:'+b.x/8+'%;top:'+b.y/4.8+'%;width:'+b.w/8+'%;height:'+b.h/4.8+'%'
      if(b.face!==undefined){
        const face=document.createElement('i')
        face.style.cssText=portraitStyle(b.face)
        btn.append(face)
      }
      return btn
    }))
    if(!card.contains(document.activeElement))helper.focus({preventScroll:true})
    paint()
  }
  function next(id){
    if(kind==='phone')v.choice=id
    if(kind==='fold'&&!v.step)v.choice=id
    if(kind==='unbox')v.removed.add(id)
    if(v.step===steps.length-1||id==='skip'){
      v.finished=true
      if(id!=='switch')return leave(true)
      v.switching=kind==='fold'&&!reduced
      paint()
      const restore=()=>{
        v.switching=false
        paint()
        timer=setTimeout(()=>leave(true),reduced?propRule.reducedMs:propRule.finishMs)
      }
      if(v.switching)timer=setTimeout(restore,propRule.switchMs)
      else restore()
      return
    }
    v.step=id==='paper'?steps.findIndex(step=>step.targets.some(t=>t.id==='shim')):v.step+1
    animating=false;v.progress=0;v.active=''
    show()
  }
  function apply(b){
    if(animating||!b||abort.signal.aborted)return
    sound.fx(b.effect)
    if(b.retry){
      message.textContent=b.retry
      v.active='';v.progress=0;paint();return
    }
    clearTimeout(reading)
    animating=true;v.active=b.id
    if(reduced||!b.dx&&!b.dy)return next(b.id)
    const start=performance.now(),from=v.progress
    function settle(now){
      const t=Math.min(1,Math.max(0,(now-start)/propRule.settleMs))
      v.progress=1-(1-from)*(1-t)**2
      paint()
      if(t<1)frame=requestAnimationFrame(settle)
      else next(b.id)
    }
    frame=requestAnimationFrame(settle)
  }
  function clearDrag(){
    if(!drag)return
    drag=null
    v.active='';v.progress=0;paint()
  }
  function which(e){
    return current.find(b=>b.id===e.target.closest('[data-piece]')?.dataset.piece)
  }
  listen(board,'pointerdown',e=>{
    const b=which(e)
    if(!b||animating||drag||e.button!==0)return
    e.preventDefault()
    const r=board.getBoundingClientRect()
    board.setPointerCapture(e.pointerId)
    v.active=b.id
    drag={id:e.pointerId,b,x:e.clientX,y:e.clientY,w:r.width,h:r.height}
  })
  function move(e){
    const {b,x,y,w,h}=drag
    const dx=(e.clientX-x)*800/w,dy=(e.clientY-y)*480/h
    const d=b.dx*b.dx+b.dy*b.dy
    if(d){
      v.progress=Math.max(0,Math.min(1,(dx*b.dx+dy*b.dy)/d))
      paint()
    }
    return Math.hypot(dx,dy)
  }
  listen(board,'pointermove',e=>{if(drag?.id===e.pointerId)move(e)})
  listen(board,'pointerup',e=>{
    if(drag?.id!==e.pointerId)return
    const {b}=drag
    if(move(e)>propRule.tapRadius&&v.progress<propRule.dragRatio){clearDrag();return}
    drag=null
    apply(b)
  })
  for(const type of ['pointercancel','lostpointercapture'])listen(board,type,e=>{if(drag?.id===e.pointerId)clearDrag()})
  listen(window,'blur',clearDrag)
  listen(window,'resize',clearDrag)
  listen(board,'click',e=>{if(!e.detail)apply(which(e))})
  listen(helper,'click',()=>{if(!drag)apply(current[0])})
  listen(exit,'click',()=>leave(false))
  listen(window,'keydown',e=>{
    if(e.metaKey||e.altKey||e.ctrlKey)return
    e.stopImmediatePropagation()
    const key=e.key.toLowerCase()
    if(!['escape','enter',' ','e','tab','arrowleft','arrowup','arrowright','arrowdown'].includes(key))return
    e.preventDefault()
    if(e.repeat)return
    if(key==='escape')return leave(false)
    if(drag||animating)return
    const focus=document.activeElement
    if(key==='tab'||key.startsWith('arrow')){
      const order=[...targets.querySelectorAll('button')]
      if(key==='tab')order.push(helper,exit)
      else order.sort((a,b)=>a.offsetLeft-b.offsetLeft)
      const i=order.indexOf(focus)
      const dir=key==='tab'?e.shiftKey?-1:1:['arrowleft','arrowup'].includes(key)?-1:1
      order[i<0?0:(i+dir+order.length)%order.length].focus({preventScroll:true})
    }else if(focus===exit)leave(false)
    else apply(current.find(b=>b.id===focus?.dataset.piece)||current[0])
  },true)
  show()
  return destroy
}
