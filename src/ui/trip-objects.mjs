import {sound} from '../audio/sound.mjs'
import {portraitStyle} from '../render/cast-portraits.mjs'
import {drawJourney} from '../render/trip-object-art.mjs'

// 对话结束后只在本地摆弄东西。完成回调前既不决定路线，也不动玩家的行囊。
const titles={
  pole:['村中心 · 池塘边','搭把手'],
  cargo:['镇客运站 · 行包房','认领行李'],
  slips:['小面馆 · 窗边','两个站名'],
  phone:['回村的班车','有人来接吗？'],
  unbox:['老屋 · 窗边','最后一箱行李'],
  fold:['老屋 · 窗边','晃动的灯脚']
}
const item=(id,label,x,y,w,h,dx=0,dy=0,face)=>({id,label,x,y,w,h,dx,dy,face})
const pole=[
  ['把竿尖伸到荷叶底下。按住竹竿，往纸船那边推。','伸出竿子',item('push','伸出晾衣竿',16,132,681,348,161,-86)],
  ['勾住了！把竹竿往左下方拉，带纸船回岸边。','拉回纸船',item('pull','拉回纸船',68,154,648,326,-188,108)]
]
const slips=[
  ['把右边的订房单往上挪，和车票并排比一比。','挪到一起',
    item('slide','对齐两张截图',309,126,448,343,44,-128),item('skip','直接递回手机',55,334,247,132)],
  ['云州南站，云州站南广场店。差一个字的位置，竟是两个站。','递回手机',item('return','把手机推还给陈川',8,97,784,292)]
]
const folds=[
  ['从行囊里拿出旧车票，或是捡一片包灯的硬纸。','用车票',
    item('ticket','旧车票',34,190,368,268),item('paper','硬纸片',441,183,313,283)],
  ['第一折。把左边的票角顺着折痕合到右边。','向右折',item('crease','从左往右折',100,85,590,357,209,0)],
  ['第二折。从上往下，压住那道旧印子。','向下折',item('crease','从上往下折',235,73,330,321,0,132)],
  ['还差最后一折。再从左边合上一次。','合起来',item('crease','把车票合好',221,132,359,194,129,0)],
  ['把叠好的纸往右推，垫在缺了一角的灯脚下。','垫稳灯脚',item('shim','垫在灯脚下',56,259,285,209,320,0)],
  ['再按一下开关。听听，桌面还响吗？','试试开关',item('switch','按下台灯开关',476,238,227,171)]
]
function pieces(v){
  const i=v.step
  switch(v.kind){
    case 'pole':return pole[i]
    case 'cargo':return ['找找看，哪只箱子上画着托运单上的歪灯泡？','提起纸箱',
      item('cargo','画着灯泡的纸箱',542,70,226,248,0,-75),
      item('umbrella','画着雨伞的纸箱',26,70,230,248,0,-75),
      item('leaf','画着叶子的纸箱',288,70,230,248,0,-75)]
    case 'slips':return slips[i]
    case 'phone':return [v.contacts.length?'点头像拨电话，或者收起手机，自己把行李搬回家。':'手机里还没存下谁的号码。把书分装进包里，一个人也能搬。','自己回去',
      item('self','揣回口袋，自己回家',224,335,352,97),
      ...v.contacts.map(k=>item(k.id,'打给'+k.label,k.x-115,79,230,239,0,0,k.label))]
    case 'unbox':
      if(i<2){
        const books=[item('left','左边的书',97,44,196,334,0,-146),item('right','右边的书',493,44,208,334,0,-146)]
        return [i?'还有一摞，压得真紧。':'两摞旧书，先一摞一摞地从箱子里拿出来吧。','拿出一摞',...books.filter(b=>!v.removed.has(b.id))]
      }
      if(i===2)return ['把洗得发灰的旧毛衣轻轻揭起来。','掀开毛衣',item('wool','揭开旧毛衣',264,31,270,362,0,-135)]
      if(i===3)return ['原来是那盏小台灯！把它放到窗边的桌子上。','放在桌上',item('lamp','把台灯搬到窗前',257,135,482,251,157,0)]
      return ['按一按底座的小开关，看看还能不能亮。','按下开关',item('switch','打开台灯',405,239,234,195)]
    case 'fold':
      if(i===4&&v.choice==='paper')return ['把硬纸片往右推，垫在短了一截的灯脚下。',...folds[4].slice(1)]
      return folds[i]
  }
}
function contactsFor(trip){
  const list=[]
  if(trip.chiefPhone)list.push({id:'chief',label:'村长'})
  if(trip.xuPhone)list.push({id:'xu',label:'许知书'})
  list.forEach((o,i)=>o.x=list.length===1?400:268+264*i)
  return list
}
export function mountTripObject(layer,kind,s,{done,close,reduced=false}){
  const [place,title]=titles[kind]
  const v={kind,step:0,removed:new Set(),choice:'',contacts:contactsFor(s.trip),progress:0,active:''}
  layer.hidden=false
  layer.innerHTML=`<article id="trip-object" data-kind="${kind}" role="dialog" aria-modal="true" aria-labelledby="trip-heading">
    <header><div><small>${place}</small><h2 id="trip-heading">${title}</h2></div>
      <button class="trip-close" type="button" aria-label="暂时收起">×</button></header>
    <div class="trip-view"><canvas aria-hidden="true"></canvas><div class="trip-pieces"></div></div>
    <footer><div><small></small><p id="trip-note" role="status"></p></div>
      <button class="trip-advance" type="button" aria-describedby="trip-note"><span></span><kbd>E</kbd></button></footer>
  </article>`
  const card=layer.firstElementChild,query=q=>card.querySelector(q)
  const board=query('.trip-view'),targets=query('.trip-pieces'),helper=query('.trip-advance'),exit=query('.trip-close')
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
    const [hint,label,...options]=pieces(v)
    current=options
    card.dataset.step=v.step
    const sizes={pole:2,cargo:1,slips:2,unbox:5,phone:1,fold:6}
    progress.textContent=kind==='phone'?'我的通讯录':kind==='cargo'?'对照托运单':kind==='fold'&&v.choice==='paper'?(v.step===4?'硬纸片':'试灯'):'第 '+(v.step+1)+' / '+sizes[kind]+' 步'
    message.textContent=hint
    query('.trip-advance span').textContent=label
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
    const last={phone:0,cargo:0,pole:1,slips:1,unbox:4,fold:5}
    if(v.step===last[kind]||id==='skip'){
      v.finished=true
      if(id!=='switch')return leave(true)
      v.switching=kind==='fold'&&!reduced
      paint()
      const restore=()=>{
        v.switching=false
        paint()
        timer=setTimeout(()=>leave(true),reduced?70:220)
      }
      if(v.switching)timer=setTimeout(restore,130)
      else restore()
      return
    }
    v.step=id==='paper'?4:v.step+1
    animating=false;v.progress=0;v.active=''
    show()
  }
  function apply(b){
    if(animating||!b||abort.signal.aborted)return
    if(kind==='cargo'&&b.id!=='cargo'){
      message.textContent=b.id==='leaf'?'这箱画的是树叶。再找找，歪灯泡在哪儿？':'伞下面有只弯钩。再看看另外两个箱子。'
      sound.fx('tap')
      v.active='';v.progress=0;paint();return
    }
    clearTimeout(reading)
    sound.fx(kind==='pole'?'water':b.id==='switch'?'tap':kind==='phone'?'confirm':kind==='unbox'?'wood':'letter')
    animating=true;v.active=b.id
    if(reduced||!b.dx&&!b.dy)return next(b.id)
    const start=performance.now(),from=v.progress
    function settle(now){
      const t=Math.min(1,Math.max(0,(now-start)/225))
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
    if(move(e)>25&&v.progress<.43){clearDrag();return}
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
  if(kind==='slips')reading=setTimeout(()=>{
    message.textContent='云州南站……云州站南广场？把两张图挪到一起看看。'
  },7000)
  return destroy
}
