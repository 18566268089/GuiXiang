import {dishByKey} from '../../data/free-cook.mjs'
import {catalog,fitout,inspect} from '../../systems/career/fitout.mjs'
import {createView,cell,rect,cover,guestPoint,point} from './room-view.mjs'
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
  const occupied=[]
  const width=layer.clientWidth,height=layer.clientHeight
  for(const {button,anchor} of targets){
    const {x,y}=view.screen(anchor.x,anchor.y)
    button.hidden=x<0||y<0||x>width||y>height
    if(button.hidden)continue
    const w=button.offsetWidth,h=button.offsetHeight
    const left=clamp(x-w/2,5,width-5-w)
    let row
    for(const offset of [0,-1,1,-2,2,-3,3]){
      row=clamp(y-h+offset*(h+7),top,height-bottom-h)
      if(!occupied.some(r=>r.x<left+w+2&&left<r.x+r.w+2&&r.y<row+h+3&&row<r.y+r.h+3))break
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

export function mountHall(el,{s,own,hero={},orders,selected,resume,ready,readyKey,venue,balance,
  onStation,onGuest,onBack,onReturn,reduced=false,beforeOpen}){
  const serving=!!ready,chosen=orders.find(o=>o.id===selected)
  const layout=fitout(s,own),plan=inspect(layout.items),issue=plan.checks[0]?.text
  const regular=beforeOpen?.guest&&!issue
  const patrons=regular?[{no:1,face:2,guestKey:beforeOpen.guestKey}]:orders
  const guests=patrons.map(o=>({...o,seat:plan.seats[o.no-1]})).filter(o=>o.seat)
  const state={...layout,hero,guests,night:s.minute>=18*60,readyKey,building:false,hover:null,selected:null,bad:''}
  const canBuild=own&&beforeOpen
  const actions=beforeOpen?`${canBuild?'<button data-arrange>布置店铺</button>':''}<button data-free-cook="service">自由营业</button>`:''
  const info=serving?`<strong>${ready}</strong> 点客人送餐 <button data-return-station>回灶前</button>`:
    chosen?`${chosen.who}「${chosen.line}」 · ${chosen.tool}`:beforeOpen?issue||(!regular?beforeOpen.wish:''):''
  el.innerHTML=`<canvas class="hallRoom" aria-label="${venue}，方向键或 WASD 走动，E 与身边的人或物互动"></canvas>
    <div class="hallHud">
      <div class="hallTop">
        <div class="hallName"><h2>${venue}</h2><small>${balance}</small></div>
        <nav>${actions}<button data-close-hall ${beforeOpen?'data-return':''}>${beforeOpen?'回街上':'打烊'}</button></nav>
      </div>
      <div class="hallSigns"></div>
      ${info?`<div class="hallHint" role="status">${info}</div>`:''}
      <div class="hallZoom"><button data-zoom="out" aria-label="缩小">−</button><button data-zoom="fit">全景</button><button data-zoom="in" aria-label="放大">＋</button></div>
    </div>
    <div id="fitout" hidden></div><div class="hallToast" role="status" hidden></div>`
  const q=sel=>el.querySelector(sel)
  const canvas=q('canvas'),view=createView(canvas),layer=q('.hallSigns'),editorRoot=q('#fitout')
  const host=el.getRootNode().host,controller=new AbortController(),{signal}=controller
  const targets=[],status=q('.hallToast'),hud=q('.hallHud')
  let editor,timeout,drag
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
    const top=q('.hallTop'),hint=q('.hallHint')
    positionLabels(view,layer,targets,top.offsetTop+top.offsetHeight+5,(hint?.offsetHeight||0)+12)
  }
  function redraw(){draw();layoutLabels()}
  function resize(){if(!state.building){view.fit(true);redraw()}}
  function paused(){return state.building||!!el.getRootNode().querySelector('dialog[open]')}
  function interact(p){
    const distance=o=>Math.hypot(o.dest.x-p.x,o.dest.y-p.y)
    const nearest=targets.filter(t=>t.dest).sort((a,b)=>distance(a)-distance(b))[0]
    if(nearest&&distance(nearest)<=1.5)nearest.activate()
    else toast('靠近厨具或客人，再按 E')
  }
  const walk=walkHall({canvas,items:state.items,hero,view,draw,layoutLabels,paused,interact,signal,
    reduced:reduced||matchMedia('(prefers-reduced-motion: reduce)').matches})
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
    targets.push({item,button,anchor,dest,activate})
  }
  for(const o of guests){
    const {seat,id,who,line,label,no}=o
    const attr=regular?`data-spot="3" aria-label="${beforeOpen.guest}，${beforeOpen.wish}"`:
      `data-guest="${id}" aria-pressed="${id===selected}" aria-label="${serving?'送给':'查看'}${who}，${line}"`
    const title=regular?`${beforeOpen.guest} · 接单`:`<b>${numbers[no-1]}</b> ${label}`
    const detail=regular?beforeOpen.wish:request(o)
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
      item.type==='counter'?beforeOpen.onBook:item.type==='pantry'?beforeOpen.onPantry:open
    const tail=!dest?' · 不通':method&&method===resume?' · 续做':''
    target(`<button class="hallTag" ${attr} aria-label="前往${label}${tail}">${label}${tail}</button>`,item,anchor,dest,go)
  }
  function arrange(){
    walk.stop()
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
  q('[data-close-hall]').onclick=()=>{walk.stop();onBack()}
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
    const p=view.world(e.offsetX,e.offsetY),item=view.hit(state,p)
    const at=targets.find(t=>t.item===item)
    if(at)return at.activate()
    walk.go(cell(p))
  },{signal})
  const observer=new ResizeObserver(resize)
  observer.observe(canvas)
  resize()
  host.focus({preventScroll:true})
  function dispose(){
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
