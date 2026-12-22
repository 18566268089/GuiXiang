import {
  catalog,walls,floors,COLS,ROWS,CW,CH,X,Y,turns,turned,footprint,problem,findSpace,
  placed,removed,support,inspect,quoteFitout,saveFitout
} from '../../systems/career/fitout.mjs'
import {cell,rect,cover,icon} from './room-view.mjs'

const clamp=(value,min,max)=>Math.max(min,Math.min(max,value))

// 点选时先试后墙，再试两侧和靠边空位，操作面朝里。预览不占用原有座位和灶前通道。
function workSpace(items,item){
  const current=inspect(items),stations=Object.keys(current.stations)
  const candidates=[]
  for(const rot of [0,3,1,2]){
    const {w,h}=footprint({...item,rot})
    const right=COLS-w,bottom=ROWS-h
    for(let y=0;y<=bottom;y++)for(let x=0;x<=right;x++){
      const margin=[y,right-x,bottom-y,x][rot]
      const side=rot%2
      const along=side?y:x,span=side?bottom:right
      candidates.push({x,y,rot,margin,priority:side?1:rot,offset:Math.abs(along-span/2)})
    }
  }
  candidates.sort((a,b)=>a.margin-b.margin||a.priority-b.priority||a.offset-b.offset)
  for(const {x,y,rot} of candidates){
    const o={...item,x,y,rot}
    if(problem(items,o))continue
    const plan=inspect([...items,o])
    if(plan.stations[o.id]&&stations.every(id=>plan.stations[id])&&
       current.seats.every(({chair})=>plan.seats.some(seat=>seat.chair.id===chair.id)))return o
  }
}

const paths={
  back:'M20 12H4m7-7-7 7 7 7',turn:'M20 9a8.6 8.6 0 1 0 .4 6M14 9h6V3',
  apply:'m4 12 5 5L20 6',cancel:'m6 6 12 12M18 6 6 18',plus:'M4 12h16M12 4v16',minus:'M4 12h16',
  fit:'M3 9V4h5M16 4h5v5M3 15v5h5m8 0h5v-5M9 12h6m-3-3v6',
  undo:'M9 5 3 11l6 6M3 11h10q8 0 8 8',redo:'m15 5 6 6-6 6m6-6H11q-8 0-8 8',
  cycle:'M3 10a9 9 0 0 1 15-4l3 3m0-6v6h-6m6 5a9 9 0 0 1-15 4l-3-3m0 6v-6h6',
  remove:'M4 9v11h16V9M2 4h20v5H2zM9 13h6',
  wall:'M3 4h18v16H3zM12 4v16M3 12h18m-4-8v8M7 4v8',
  floor:'m2 7 8-4 12 6-8 4zM2 12l12 6 8-4M2 16l12 6 8-4M6 5l12 6',
  prev:'m15 5-7 7 7 7',next:'m9 5 7 7-7 7'
}
function button(key,label,text=''){
  const glyph=paths[key]?`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round"
    stroke-linejoin="round" stroke-width="1.85" aria-hidden="true"><path d="${paths[key]}"/></svg>`:''
  return `<button type="button" data-fit-action="${key}" aria-label="${label}" title="${label}">${glyph}${text}</button>`
}

const template=`
  <div class="fitBar">
    <div class="fitSlip fitBudget">${button('back','返回面馆')}<div><b>布置面馆</b><span></span></div></div>
    <div class="fitSlip fitFinishings">${button('wall','更换墙面','墙面')}${button('floor','更换地板','地板')}</div>
    <div class="fitSlip">${button('undo','撤销 Ctrl+Z')}${button('redo','重做 Ctrl+Y')}</div>
    ${button('finish','完成布置','完成')}
  </div>
  <div class="fitSlip fitView">${button('plus','放大')}${button('fit','查看全景')}${button('minus','缩小')}</div>
  <div class="fitSlip fitShelf">
    ${button('prev','向前翻')}<div class="fitPalette" aria-label="选购或取回"></div>${button('next','向后翻')}
  </div>
  <div class="fitSelection" hidden>
    <div class="fitHint" role="status"></div>
    <div class="fitSlip fitActions">
      ${button('cancel','取消摆放')}${button('remove','收纳 Delete','收纳')}${button('cycle','换样式 F','换样')}
      ${button('turn','转向 R','转向')}${button('apply','放好 Enter','放好')}
    </div>
  </div>
  <dialog aria-labelledby="fitTitle">
    <h2 id="fitTitle"></h2><div class="fitBill"></div>
    <footer>${button('stay','继续布置','继续布置')}${button('discard','放弃修改','放弃修改')}${button('pay','确认购买','确认购买')}</footer>
  </dialog>`

// 所有操作只改本次草稿。购买和收纳均以已存数量为准，放好、撤销和重做都不会动钱袋。
export function mountEditor(el,{state,canvas,view,s,draw,done,toast}){
  el.innerHTML=template
  el.hidden=false
  const $=selector=>el.querySelector(selector)
  const action=key=>$('[data-fit-action="'+key+'"]')
  const shelf=$('.fitShelf'),palette=$('.fitPalette'),selection=$('.fitSelection'),hint=$('.fitHint')
  const prompt=$('dialog'),bar=$('.fitBar'),budget=$('.fitBudget span')
  const viewTools=$('.fitView'),finishes=$('.fitFinishings')
  const events=new AbortController()
  const on=(node,type,handler,options)=>node.addEventListener(type,handler,{...options,signal:events.signal})
  const styles={touchAction:canvas.style.touchAction,cursor:canvas.style.cursor}
  canvas.style.touchAction='none'
  const undo=[],redo=[],pointers=new Map()
  let gesture,pinch,space=false,finished=false,edgeFrame,topInset=0,rightInset=0
  const snapshot=()=>({items:state.items,wall:state.wall,floor:state.floor})
  const initial=snapshot()
  const changed=()=>state.items!==initial.items||state.wall!==initial.wall||state.floor!==initial.floor
  const selectedOld=()=>state.items.some(item=>item.id===state.selected?.id)
  const box=item=>rect(item.type==='decor'&&support(state.items,item)||item)

  function commit(changes,keep=false){
    const old=snapshot()
    if(changes.items&&JSON.stringify(changes.items)===JSON.stringify(old.items))return clear()
    undo.push(old)
    if(undo.length>80)undo.shift()
    redo.length=0
    Object.assign(state,changes)
    if(keep)refresh()
    else clear()
  }
  function history(from,to){
    if(!from.length)return
    to.push(snapshot())
    Object.assign(state,from.pop())
    clear()
  }
  function clear(){
    state.selected=state.hover=null
    refresh()
  }
  function material(key,options){
    const index=(state[key]+1)%options.length
    commit({[key]:index},true)
    toast(options[index],1100)
  }
  function choose(type,drag=false){
    const item=state.selected,d=catalog[type]
    if(!drag&&item?.type===type&&!selectedOld())return d.variants?cycle():clear()
    const start=cell(view.camera)
    let id=1
    while(state.items.some(o=>o.id===id))id++
    const next={type,id,v:0,rot:0}
    const loc=!drag&&d.work&&workSpace(state.items,next)||findSpace(state.items,next,start.x-d.w/2,start.y-d.h/2)
    if(!loc){
      toast(type==='decor'?'先腾出一张空桌吧':'没有足够的空地，先挪一挪吧',1800,true)
      return false
    }
    state.hover=null
    state.selected={...next,...loc}
    if(!drag)reveal()
    return true
  }
  function reveal(){
    const b=box(state.selected),x=b.x+b.w/2,y=b.y+b.h/2
    const p=view.screen(x,y)
    if(p.x<36||p.x>el.clientWidth-rightInset-36||p.y<topInset||p.y>shelf.offsetTop)view.centerOn(x,y)
  }
  function turn(){
    if(!state.selected||turns(state.selected)<2)return
    state.selected=turned(state.selected)
    refresh()
  }
  function nudge(dx,dy){
    const o=state.selected,{w,h}=footprint(o)
    o.x=clamp(o.x+dx,0,COLS-w)
    o.y=clamp(o.y+dy,0,ROWS-h)
    reveal()
    refresh()
  }
  function cycle(){
    const o=state.selected,variants=o&&catalog[o.type].variants
    if(!variants)return
    o.v=(o.v+1)%variants.length
    if(o.rot>=turns(o))o.rot=0
    nudge(0,0)
  }
  function place(){
    const o=state.selected
    if(!o)return true
    const issue=problem(state.items,o)
    const items=issue?state.items:placed(state.items,o)
    const error=issue||quoteFitout(s,{...snapshot(),items}).issue
    if(error){toast(error,1650,true);return false}
    commit({items})
    return true
  }
  function store(){
    if(!selectedOld())return clear()
    const {type}=state.selected
    commit({items:removed(state.items,state.selected)})
    toast(state.stored[type]?'已收纳，可从下方免费取回':'已从购置单中移除',1300)
  }

  function ask(pay,content){
    $('#fitTitle').textContent=pay?'添置这些家什？':'放弃这次布置？'
    action('discard').hidden=pay
    action('pay').hidden=!pay
    $('.fitBill').innerHTML=content
    prompt.showModal()
  }
  function leave(saved){
    if(finished)return
    finished=true
    if(prompt.open)prompt.close()
    done(saved)
  }
  function back(){
    if(finished)return
    if(prompt.open)return prompt.close()
    if(pointers.size)return abortGesture()
    if(state.selected)return clear()
    if(!changed())return leave(false)
    ask(false,'<p>离开后会恢复原来的摆设，本次选购不会扣款。</p>')
  }
  function save(){
    if(prompt.open)prompt.close()
    if(!saveFitout(s,state))return toast(quoteFitout(s,state).issue,2000,true)
    leave(true)
  }
  function finish(){
    if(!place())return
    if(!changed())return leave(false)
    const {cost,issue,buy}=quoteFitout(s,state)
    if(issue)return toast(issue,2000,true)
    if(!cost)return save()
    const lines=Object.entries(buy).map(([type,n])=>{
      const {name,price}=catalog[type]
      return `<div><span>${name} × ${n}</span><b>${price*n} 元</b></div>`
    })
    ask(true,lines.join('')+`<p>合计 <b>${cost} 元</b>　购后余 ${s.cash-cost} 元</p>`)
  }

  // 竖屏尽量把工具条移到空地外。横屏优先放在物件上方，给点地摆放留出空间。
  function anchor(){
    const o=state.selected
    if(!o||selection.hidden)return
    const b=box(o),image=cover(o,state.items)
    const foot=view.screen(b.x+b.w/2,b.y+b.h),top=view.screen(b.x,image.top).y
    const h=selection.offsetHeight,m=selection.offsetWidth/2+6
    const bottom=shelf.offsetTop-6,min=topInset+5
    const under=view.screen(X,Y+ROWS*CH).y+24
    const y=under+h<bottom?under:top-h-12>=min?top-h-12:foot.y+11
    selection.style.left=clamp(foot.x,m,el.clientWidth-rightInset-m)+'px'
    selection.style.top=clamp(y,min,bottom-h)+'px'
  }
  function updateShelf(available){
    for(const btn of palette.children){
      const type=btn.dataset.fitType,d=catalog[type],n=state.stored[type]??0
      const price=n?'取回 ×'+n:d.price+' 元'
      if(btn.lastElementChild.textContent!==price){
        btn.lastElementChild.textContent=price
        btn.title=d.name+' · '+price
      }
      btn.setAttribute('aria-pressed',state.selected?.type===type)
      btn.classList.toggle('fitStored',n>0)
      btn.classList.toggle('fitShort',!n&&d.price>available)
    }
  }
  function refresh(){
    const o=state.selected
    const quote=quoteFitout(s,state)
    state.stored=quote.stored
    state.bad=o?problem(state.items,o):''
    let preview=state.items,total=quote.cost
    if(o&&!state.bad){
      const items=placed(state.items,o)
      const {cost,issue}=quoteFitout(s,{...snapshot(),items})
      state.bad=issue
      if(!issue){preview=items;total=cost}
    }
    state.plan=inspect(preview)
    budget.textContent=s.cash+' 元 · '+state.plan.seats.length+' 席'
    action('undo').disabled=!undo.length
    action('redo').disabled=!redo.length
    action('finish').textContent=total?'结算 '+total+' 元':'完成'
    action('finish').setAttribute('aria-label',total?'结算 '+total+' 元':'完成布置')
    action('finish').disabled=!!state.bad
    updateShelf(s.cash-quote.cost)
    canvas.style.cursor=o||state.hover?'grab':'default'
    selection.hidden=!o||gesture?.mode==='move'&&gesture.moved
    if(o){
      const d=catalog[o.type],{w,h}=footprint(o),existing=selectedOld()
      let detail=d.layer==='top'?'桌面':w+'×'+h
      let blocked=false
      if(d.work&&!state.plan.stations[o.id]){
        detail='正面不通';blocked=true
      }else if(o.type==='chair'&&!state.plan.seats.some(seat=>seat.chair.id===o.id)){
        detail='请靠近并朝向桌子';blocked=true
      }
      if(!existing)detail+=state.stored[o.type]?' · 免费取回':' · '+d.price+' 元'
      hint.textContent=state.bad||(d.variants?.[o.v]||d.name)+' · '+detail
      hint.classList.toggle('fitBad',blocked||!!state.bad)
      action('turn').hidden=turns(o)<2
      action('cycle').hidden=!d.variants
      action('remove').hidden=!existing
      action('apply').disabled=!!state.bad
      anchor()
    }
    draw()
  }
  function fit(){
    // 竖屏缩放键和窄屏的墙面、地板键会折到第二行。横屏缩放键在右边单列。
    const stacked=viewTools.offsetHeight>viewTools.offsetWidth
    const barBottom=bar.offsetTop+Math.max(bar.offsetHeight,finishes.offsetTop+finishes.offsetHeight)
    topInset=stacked?barBottom:Math.max(barBottom,viewTools.offsetTop+viewTools.offsetHeight)
    rightInset=stacked?el.clientWidth-viewTools.offsetLeft:0
    view.fit(true,{top:topInset,right:rightInset,bottom:el.clientHeight-shelf.offsetTop,editing:true})
    anchor()
    draw()
  }
  function zoom(factor,pos){
    view.zoom(view.camera.z*factor,pos?.x,pos?.y)
    anchor()
    draw()
  }
  function pan(dx,dy){
    view.pan(dx,dy)
    anchor()
    draw()
  }
  const position=e=>{
    const b=canvas.getBoundingClientRect()
    return {x:e.clientX-b.left,y:e.clientY-b.top}
  }
  function relocate(p,offset){
    const o=state.selected,{w,h}=footprint(o)
    let x,y
    if(o.type==='decor'){
      // 桌面图案比桌脚占地高，点桌面也能放下摆件。
      const host=state.items.find(t=>{
        if(!catalog[t.type].surface)return false
        const a=cover(t,state.items)
        return p.x>=a.left&&p.x<=a.left+a.w&&p.y>=a.top-25&&p.y<a.top+a.h
      })
      ;({x,y}=host||cell(p))
    }else{
      x=Math.round((p.x-X)/CW-(offset?.x??w/2))
      y=Math.round((p.y-Y)/CH-(offset?.y??h/2))
    }
    x=clamp(x,0,COLS-w);y=clamp(y,0,ROWS-h)
    if(o.x===x&&o.y===y)return
    o.x=x;o.y=y
    refresh()
  }

  // 放大后允许手指拖住物件靠近边缘，连续移动视野。镜头抵达边界便停下。
  function edgeScroll(){
    edgeFrame=null
    if(gesture?.mode!=='move'||!gesture.moved)return
    const {x,y}=gesture.last
    const force=(p,span)=>clamp((36-p)/36,0,1)-clamp((36+p-span)/36,0,1)
    const dx=force(x,el.clientWidth-rightInset),dy=force(y-topInset,shelf.offsetTop-topInset)
    if(!dx&&!dy)return
    const previous=view.world(x,y)
    view.pan(dx*5,dy*5)
    const p=view.world(x,y)
    if(previous.x===p.x&&previous.y===p.y)return
    relocate(p,gesture.offset)
    draw()
    edgeFrame=requestAnimationFrame(edgeScroll)
  }
  function cancelMove(){
    cancelAnimationFrame(edgeFrame)
    edgeFrame=null
    if(gesture?.mode==='move')state.selected=gesture.before
    gesture=null
    refresh()
  }
  function abortGesture(){
    space=false
    for(const id of pointers.keys())if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id)
    pointers.clear()
    pinch=null
    cancelMove()
  }
  function span(){
    const [a,b]=pointers.values()
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}
  }
  function down(e){
    if(prompt.open||e.button>1)return
    const pos=position(e),btn=e.target.closest('[data-fit-type]')
    if(e.currentTarget===palette&&!btn)return
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,pos)
    if(pointers.size>1){
      cancelMove();pinch=span();return
    }
    gesture={start:pos,last:pos,before:state.selected,mode:'pan'}
    if(btn){
      gesture.mode='palette'
      gesture.type=btn.dataset.fitType
      return
    }
    if(e.button===1||space)return
    const p=view.world(pos.x,pos.y)
    const target=state.selected||view.hit(state,p)
    if(!target)return
    const b=box(target),a=cover(target,state.items)
    gesture.mode='move'
    state.selected={...target}
    state.hover=null
    if(!gesture.before||p.x>=b.x&&p.x<b.x+b.w&&p.y>=a.top&&p.y<b.y+b.h){
      gesture.offset={x:(p.x-b.x)/CW,y:(p.y-b.y)/CH}
      refresh()
    }else relocate(p)
  }
  function move(e){
    const pos=position(e)
    if(!pointers.has(e.pointerId)){
      if(e.pointerType==='touch'||state.selected||pointers.size||prompt.open)return
      const found=view.hit(state,view.world(pos.x,pos.y))
      if(state.hover!==found){state.hover=found;canvas.style.cursor=found?'grab':'default';draw()}
      return
    }
    pointers.set(e.pointerId,pos)
    if(pinch&&pointers.size>1){
      const f=span()
      view.zoom(view.camera.z*f.d/Math.max(pinch.d,1),pinch.x,pinch.y)
      pan(f.x-pinch.x,f.y-pinch.y)
      pinch=f
      return
    }
    if(!gesture)return
    const g=gesture,{start,last}=g,dx=pos.x-start.x,dy=pos.y-start.y
    if(!g.moved&&Math.hypot(dx,dy)<6)return
    g.moved=true
    if(g.mode==='palette'||g.mode==='scroll'){
      if(pos.y<shelf.offsetTop){
        if(!choose(g.type,true)){gesture=null;return}
        g.mode='move'
      }else if(Math.abs(dx)>Math.abs(dy))g.mode='scroll'
      else return
    }
    if(g.mode==='move'){
      selection.hidden=true
      relocate(view.world(pos.x,pos.y),g.offset)
      canvas.style.cursor='grabbing'
      if(!edgeFrame)edgeFrame=requestAnimationFrame(edgeScroll)
    }else if(g.mode==='scroll')palette.scrollLeft+=last.x-pos.x
    else pan(pos.x-last.x,pos.y-last.y)
    g.last=pos
  }
  function end(e){
    if(!pointers.delete(e.pointerId))return
    pinch=pointers.size>=2?span():null
    if(!gesture)return
    if(e.type!=='pointerup')return cancelMove()
    cancelAnimationFrame(edgeFrame)
    edgeFrame=null
    if(gesture.mode==='palette'&&!gesture.moved)choose(gesture.type)
    gesture=null
    refresh()
  }

  function setPalette(){
    for(const [type,item] of Object.entries(catalog)){
      const btn=document.createElement('button')
      btn.type='button'
      btn.dataset.fitType=type
      btn.append(icon(type),item.name,document.createElement('small'))
      palette.append(btn)
    }
  }
  function keyboard(e){
    if(prompt.open||e.altKey||!el.isConnected||pointers.size||finished)return
    const key=e.key.toLowerCase()
    let fn
    if(e.ctrlKey||e.metaKey){
      if(key==='z'||key==='y')fn=key==='y'||e.shiftKey?actions.redo:actions.undo
    }else if(key===' '&&!e.composedPath()[0].closest?.('button'))space=true
    else if(state.selected&&['r','f','enter','delete'].includes(key)){
      fn={r:turn,f:cycle,enter:place,delete:store}[key]
    }else{
      const step={arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1],
        a:[-1,0],d:[1,0],w:[0,-1],s:[0,1]}[key]
      if(!Array.isArray(step))return
      e.preventDefault()
      const [dx,dy]=step
      if(state.selected)nudge(dx,dy)
      else pan(-dx*40,-dy*34)
      return
    }
    if(fn||space){
      e.preventDefault();e.stopPropagation()
      if(!e.repeat)fn?.()
    }
  }
  const actions={
    back,turn,cycle,cancel:clear,apply:place,remove:store,finish,pay:save,
    discard:()=>leave(false),stay:()=>prompt.close(),
    wall:()=>material('wall',walls),floor:()=>material('floor',floors),
    undo:()=>history(undo,redo),redo:()=>history(redo,undo),
    plus:()=>zoom(1.25),minus:()=>zoom(.8),fit,
    prev:()=>palette.scrollLeft-=palette.clientWidth*.8,next:()=>palette.scrollLeft+=palette.clientWidth*.8
  }
  on(el,'click',e=>{
    const btn=e.target.closest('button')
    if(!btn||btn.disabled||finished||pointers.size||prompt.open&&!prompt.contains(btn))return
    if(btn.dataset.fitType){
      // 指针轻点在 pointerup 已完成选择，这里只为键盘和辅助技术补上激活。
      if(!e.detail){choose(btn.dataset.fitType);refresh()}
      return
    }
    actions[btn.dataset.fitAction]?.()
  })
  on(canvas,'pointerdown',down)
  on(palette,'pointerdown',down)
  on(canvas,'pointermove',move)
  for(const event of ['pointerup','pointercancel','lostpointercapture'])on(canvas,event,end)
  on(canvas,'pointerleave',()=>{
    if(state.hover){state.hover=null;draw()}
  })
  on(canvas,'contextmenu',e=>{
    e.preventDefault()
    if(pointers.size)abortGesture()
    else clear()
  })
  on(canvas,'wheel',e=>{
    e.preventDefault()
    if(!pointers.size)zoom(Math.exp(-clamp(e.deltaY,-150,150)*.0016),position(e))
  },{passive:false})
  on(palette,'wheel',e=>{
    if(!e.deltaY)return
    e.preventDefault()
    palette.scrollLeft+=e.deltaY
  },{passive:false})
  on(window,'keydown',keyboard,{capture:true})
  on(window,'keyup',e=>{if(e.key===' ')space=false})
  on(window,'blur',abortGesture)
  const observer=new ResizeObserver(fit)
  setPalette()
  refresh()
  fit()
  observer.observe(canvas)
  // 切换到布置时，外部样式表可能比画布晚生效。工具栏就位后重新量取可用范围。
  observer.observe(bar)
  observer.observe(shelf)
  toast('拖入或点选家什，放好后再结算。绿点是可用座位，红点表示受阻。',3200)

  function destroy(){
    finished=true
    cancelAnimationFrame(edgeFrame)
    events.abort()
    observer.disconnect()
    for(const id of pointers.keys())if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id)
    Object.assign(canvas.style,styles)
    if(prompt.open)prompt.close()
    el.replaceChildren()
    el.hidden=true
  }
  return {back,destroy}
}
