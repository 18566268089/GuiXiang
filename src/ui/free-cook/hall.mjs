import {obstacles} from '../hud.mjs'
import {dishByKey} from '../../data/free-cook.mjs'
import {catalog,fitout,inspect,door} from '../../systems/career/fitout.mjs'
import {createView,cell,rect,cover,guestPoint,point,mat} from './room-view.mjs'
import {walkHall} from './hall-walk.mjs'
import {mountEditor} from './fitout-editor.mjs'

const numbers=['壹','贰','叁','肆']
const clamp=(n,low,high)=>Math.max(low,Math.min(n,high))
function request({line,label}){
  const [before,after]=line.split(label)
  return after?.replace(/^[，、 ]+|[。！ ]+$/g,'')||before.split('，')[0]||line
}

// 气泡和小木牌跟着自己的桌椅、厨具走。小屏和紧凑摆放优先保留客人点单。
function positionLabels(view,layer,targets,top,bottom){
  const occupied=[...obstacles(),...document.querySelectorAll('.vc-play [data-vkey]:not(.tracking)'),
    ...layer.parentElement.querySelectorAll('.hallTop,.hallZoom,[data-door]')]
    .map(o=>o.getBoundingClientRect?.()||o).filter(r=>r.width)
    .map(r=>({x:r.left,y:r.top,w:r.width,h:r.height}))
  const width=layer.clientWidth,height=layer.clientHeight
  for(const {button,anchor} of targets){
    const {x,y}=view.screen(anchor.x,anchor.y)
    button.hidden=x<0||y<0||x>width||y>height
    if(button.hidden)continue
    const w=button.offsetWidth,h=button.offsetHeight
    const origin=clamp(x-w/2,5,width-5-w),base=clamp(y-h,top,height-bottom-h)
    let left=origin,row=base,best=Infinity
    // 在原行及相邻控件的上下沿寻找最近空隙。客人同排时优先沿桌边横移。
    const lines=[base,...occupied.flatMap(r=>[r.y+r.h+3,r.y-h-3])]
    for(const line of lines){
      const vertical=Math.abs(line-base)*(button.hasAttribute('data-guest')?2:1)
      if(vertical>=best||line<top||line>height-bottom-h)continue
      const hit=occupied.filter(r=>r.y<line+h+2&&line<r.y+r.h+2)
      for(const candidate of [origin,...hit.flatMap(r=>[r.x+r.w+3,r.x-w-3])]){
        const cost=vertical+Math.abs(candidate-origin)
        if(cost>=best||candidate<5||candidate>width-5-w)continue
        if(hit.some(r=>r.x<candidate+w+2&&candidate<r.x+r.w+2))continue
        best=cost;left=candidate;row=line
      }
    }
    occupied.push({x:left,y:row,w,h})
    button.style.left=left+'px';button.style.top=row+'px'
    button.style.setProperty('--pin',clamp(x-left,9,w-9)+'px')
  }
}

// 快速下一单省去穿过堂屋的动画，退出操作台时仍站在对应厨具的正面。
export function standAtTool(s,own,hero,method){
  const {items}=fitout(s,own),{stations}=inspect(items)
  const item=items.find(o=>o.type===method&&stations[o.id])
  if(!item)return
  const {x,y}=stations[item.id]
  Object.assign(hero,point(x,y),{dir:['up','right','down','left'][item.rot],phase:-1})
}

export function mountHall(el,{s,own,hero={},orders,selected,resume,ready,readyKey,venue,attachHall,onDoor,
  onStation,onGuest,onBack,onReturn,reduced=false,beforeOpen,tableDelivery=false}){
  const serving=!!ready,chosen=orders.find(o=>o.id===selected)
  const layout=fitout(s,own),plan=inspect(layout.items),issue=plan.checks[0]?.text
  const regular=beforeOpen?.guest&&!issue
  const patrons=regular?[{no:1,face:2,guestKey:beforeOpen.guestKey}]:orders
  const guests=patrons.map(o=>({...o,seat:plan.seats[o.no-1]})).filter(o=>o.seat)
  const state={...layout,hero,guests,night:s.minute>=18*60,readyKey,building:false,hover:null,selected:null,bad:''}
  const canBuild=own&&beforeOpen
  const actions=beforeOpen?`${canBuild?'<button data-arrange>布置店铺</button>':''}<button data-free-cook="service">自由营业</button>`:''
  el.innerHTML=`<canvas class="hallRoom" aria-label="${venue}，方向键或 WASD 走动，E 与身边的人或物互动"></canvas>
    <div class="hallHud">
      <nav class="hallTop">
        ${actions}
        ${serving?'<button data-return-station>回灶前</button>':''}
      ${beforeOpen||tableDelivery?'':'<button data-close-hall>打烊</button>'}
      </nav>
      <div class="hallSigns"></div>
      <button data-door ${beforeOpen?'data-return':''}>回街上</button>
      <div class="hallZoom"><button data-zoom="out" aria-label="缩小">−</button><button data-zoom="fit">全景</button><button data-zoom="in" aria-label="放大">＋</button></div>
    </div>
    <div id="fitout" hidden></div><div class="hallToast" role="status" hidden></div>`
  const q=sel=>el.querySelector(sel)
  const canvas=q('canvas'),view=createView(canvas),layer=q('.hallSigns'),editorRoot=q('#fitout')
  const host=el.getRootNode().host,controller=new AbortController(),{signal}=controller
  const targets=[],status=q('.hallToast'),hud=q('.hallHud')
  let editor,timeout,drag,margins
  const doorTag=q('[data-door]')
  el.classList.toggle('offering',serving)
  el.classList.toggle('beforeOpen',!!beforeOpen)
  function toast(msg,duration=2300,bad=false){
    status.textContent=msg;status.hidden=false
    status.classList.toggle('bad',bad)
    clearTimeout(timeout)
    timeout=setTimeout(()=>status.hidden=true,duration)
  }
  function draw(){
    view.draw(state)
    if(!state.building)canvas.dataset.cell=Object.values(cell(hero)).join(',')
  }
  function layoutLabels(){
    if(state.building)return
    const p=view.screen(mat.x+mat.w/2,mat.y+mat.h)
    doorTag.hidden=p.x<0||p.x>canvas.clientWidth||p.y<0||p.y>canvas.clientHeight
    doorTag.style.left=clamp(p.x,42,canvas.clientWidth-42)+'px'
    doorTag.style.top=clamp(p.y,5,canvas.clientHeight-margins.bottom-doorTag.offsetHeight)+'px'
    positionLabels(view,layer,targets,margins.top,margins.bottom)
  }
  function redraw(){draw();layoutLabels()}
  const dock=document.getElementById('dock')
  function resize(){
    if(state.building||!dock.offsetWidth)return
    const h=canvas.clientHeight,w=canvas.clientWidth
    const bottom=h-dock.getBoundingClientRect().top+6
    const top=document.getElementById('letters').getBoundingClientRect().bottom+9
    hud.style.setProperty('--shop-actions',top+'px')
    margins=h>w?{top:Math.min(top+50,h*.29),bottom:Math.min(193,h*.24)}:
      {top:h<510?32:60,bottom}
    view.fit(true,margins)
    redraw()
  }
  const popup=el.getRootNode().getElementById('popup')
  function paused(){return state.building||popup?.open}
  function exit(after){
    if(paused())return
    walk.stop()
    onDoor(after)
  }
  const walk=walkHall({canvas,items:state.items,hero,view,draw,layoutLabels,exit,
    reduced:reduced||matchMedia('(prefers-reduced-motion: reduce)').matches})
  function leave(after){
    const x=clamp(cell(hero).x,door.x,door.x+1)
    walk.go({x,y:door.y},()=>exit(after))
  }
  const doorway={dest:door,activate:()=>leave(),label:'回街上'}
  doorTag.onclick=doorway.activate
  function nearest(){
    const p=cell(hero)
    if(p.x>=door.x&&p.x<=door.x+1&&p.y>=door.y-1)return doorway
    const distance=o=>Math.hypot(o.dest.x-p.x,o.dest.y-p.y)
    let best
    for(const t of targets)if(t.dest&&distance(t)<=1.5&&(!best||distance(t)<distance(best)))best=t
    return best
  }
  function interact(){
    const t=nearest()
    if(t)t.activate()
    else toast('走近厨具、客人或门口，再互动')
  }
  function open(method){
    if(issue)return toast(issue+'，请先布置店铺')
    beforeOpen.onOpen(method)
  }
  function target(markup,item,anchor,dest,action,instant=false){
    layer.insertAdjacentHTML('beforeend',markup)
    const button=layer.lastElementChild
    function activate(){
      if(!dest)return toast(catalog[item.type].name+'正面不通，请在布置中留出空位')
      if(instant)return action()
      walk.go(dest,()=>{
        const r=rect(item),dx=r.x+r.w/2-hero.x,dy=r.y+r.h/2-hero.y
        hero.dir=Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up'
        draw();action()
      })
    }
    button.onclick=activate
    const label=button.hasAttribute('data-guest')?(serving?'送餐':'听点单'):button.dataset.spot==='3'?'接单':button.textContent.split(' · ')[0]
    targets.push({item,button,anchor,dest,activate,label})
  }
  for(const o of guests){
    const {seat,id,who,line,label,no}=o
    const attr=regular?`data-spot="3" aria-label="${beforeOpen.guest}，${beforeOpen.wish}"`:
      `data-guest="${id}" aria-pressed="${id===selected}" aria-label="${serving?'送给':'查看'}${who}，${line}"`
    const title=regular?`${beforeOpen.guest} · 接单`:tableDelivery?`${who} · 送餐`:`<b>${numbers[no-1]}</b> ${label}`
    const detail=regular?beforeOpen.wish:tableDelivery?ready:request(o)
    target(`<button class="guestWish" ${attr}><strong>${title}</strong><em>${detail}</em></button>`,
      seat.chair,guestPoint(seat),seat.serve,regular?beforeOpen.onRegular:()=>onGuest(id),!regular&&!serving)
  }
  for(const item of state.items){
    if(serving||!orders.length&&!beforeOpen)break
    const {method,work,name}=catalog[item.type],dest=plan.stations[item.id]
    if(!work||!beforeOpen&&(!method||!dest))continue
    const a=cover(item,state.items),anchor={x:a.left+a.w/2,y:a.top+6}
    const label=method?dishByKey[method].tool:item.type==='counter'?beforeOpen.bookLabel:name
    const attr=method?`data-station="${method}" aria-pressed="${chosen?.method===method}"`:
      `data-spot="${{pantry:0,prep:4,counter:2}[item.type]}"`
    const go=method?()=>beforeOpen?open(method):onStation(method):
      item.type==='counter'?beforeOpen.onBook:item.type==='pantry'?beforeOpen.onPantry:()=>open(plan.methods[0])
    const tail=!dest?' · 不通':method&&method===resume?' · 续做':''
    target(`<button class="hallTag" ${attr} aria-label="前往${label}${tail}">${label}${tail}</button>`,item,anchor,dest,go)
  }
  function arrange(){
    walk.stop()
    unlink()
    status.hidden=true
    state.building=true
    state.guests=[]
    hud.hidden=true;editorRoot.hidden=false
    editor=mountEditor(editorRoot,{state,canvas,view,s,draw,toast,done:beforeOpen.onFinish})
    draw()
  }
  if(beforeOpen){
    q('[data-free-cook]').onclick=()=>open()
    if(canBuild)q('[data-arrange]').onclick=arrange
  }
  else q('[data-close-hall]')?.addEventListener('click',()=>{walk.stop();onBack()})
  if(serving)q('[data-return-station]').onclick=onReturn
  for(const b of el.querySelectorAll('[data-zoom]'))b.onclick=()=>{
    const how=b.dataset.zoom
    if(how==='fit')return resize()
    view.zoom(view.camera.z*(how==='in'?1.25:.8));redraw()
  }
  canvas.addEventListener('wheel',e=>{
    if(paused())return
    e.preventDefault()
    view.zoom(view.camera.z*(e.deltaY>0?.86:1.16),e.offsetX,e.offsetY);redraw()
  },{signal,passive:false})
  // 店内指引与街上共用同一个位置。点击指引会带到对应的客人、厨具或店门。
  const recipient=serving&&guests.find(o=>o.dish===readyKey)
  const focus=serving?targets.find(t=>t.item===recipient?.seat.chair):
    chosen?targets.find(t=>t.button.dataset.station===chosen.method):
    targets.find(t=>t.button.dataset.spot==='3'||t.button.dataset.guest)
  const goal=focus?.dest?{
    title:serving?'送上'+ready:chosen?chosen.who+' · '+chosen.tool:regular?beforeOpen.guest+' · 接单':'听客人点单',
    detail:serving?guests.length===1?'点客人头顶的气泡送餐':'点客人送餐，也可以另选一桌':chosen?chosen.line:regular?beforeOpen.wish:'点气泡看口味，再去灶前备菜',
    dest:{...point(focus.dest.x,focus.dest.y),r:60}
  }:{title:'回街上',detail:issue||'走到门口往下走，或点门垫出门',dest:{...point(door.x+.5,door.y),r:70}}
  const unlink=attachHall({canvas,hero,venue,goal,paused,interact,dispose,tap,
    closest:()=>nearest()?.label||'',exit:leave,guide:()=>focus?.dest?focus.activate():leave(),
    move:walk.move,stop(){drag=null;walk.stop()}})
  canvas.addEventListener('pointerdown',e=>{
    if(paused()||drag||e.button!==0)return
    drag={id:e.pointerId,x:e.offsetX,y:e.offsetY,panning:false}
    canvas.setPointerCapture(e.pointerId)
  },{signal})
  canvas.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId||paused())return
    const dx=e.offsetX-drag.x,dy=e.offsetY-drag.y
    if(!drag.panning&&Math.hypot(dx,dy)<7)return
    drag.panning=true;drag.x=e.offsetX;drag.y=e.offsetY
    view.pan(dx,dy);redraw()
  },{signal})
  canvas.addEventListener('pointercancel',()=>drag=null,{signal})
  canvas.addEventListener('pointerup',e=>{
    if(drag?.id!==e.pointerId)return
    const {panning}=drag;drag=null
    if(paused()||panning)return
    tap(e)
  },{signal})
  function tap(e){
    const p=view.world(e.offsetX,e.offsetY)
    if(p.x>=mat.x&&p.x<=mat.x+mat.w&&p.y>=mat.y&&p.y<=mat.y+mat.h)return leave()
    const item=view.hit(state,p)
    const at=targets.find(t=>t.item===item)
    if(at)return at.activate()
    walk.go(cell(p))
  }
  const observer=new ResizeObserver(resize)
  observer.observe(canvas)
  observer.observe(dock)
  const pads=document.querySelector('.vc-play')
  if(pads)observer.observe(pads)
  resize()
  host.focus({preventScroll:true})
  function dispose(){
    if(signal.aborted)return
    unlink()
    controller.abort()
    observer.disconnect()
    clearTimeout(timeout)
    editor?.destroy()
    view.destroy()
    el.classList.remove('offering','beforeOpen')
  }
  dispose.back=()=>editor?editor.back():onBack()
  return dispose
}
