import { sound } from '../audio/sound.mjs'
import { jobs, directions } from './action-steps.mjs'
import { W,H,paintAction } from '../render/action-art.mjs'

const source = {
  board:(x,y)=>y>=294&&x>=107&&x<=653,
  tie:(x,y)=>x>198&&x<562&&y<216
}
const target = {
  board:(x,y,p)=>x>85&&x<675&&y<310&&y<p.startY-37,
  tie:(x,y,p)=>y-p.startY>95
}

export function playAction(kind,{finish,cancel,reduced=false}) {
  const job=jobs[kind]
  if(!job||document.getElementById('v-action')) return
  const savedFocus=document.activeElement
  const scale=globalThis.ART_SCALE===.5?1:2
  const layer=document.createElement('section')
  layer.id='v-action'
  layer.dataset.kind=kind
  layer.setAttribute('role','dialog')
  layer.setAttribute('aria-modal','true')
  layer.setAttribute('aria-labelledby','va-title')
  layer.innerHTML=`<div class="va-sheet">
    <header><div><small>${job.place}</small><h2 id="va-title"></h2></div>
      <button class="va-exit" type="button" aria-label="收起，不消耗材料">×</button></header>
    <canvas width="${W*scale}" height="${H*scale}" aria-describedby="va-help" tabindex="0"></canvas>
    <footer><div><b class="va-progress"></b>
      <p id="va-help" role="status"></p></div>
      <button type="button" class="va-assist"><span></span><kbd>空格</kbd></button>
    </footer>
  </div>`
  document.body.append(layer)
  const get=selector=>layer.querySelector(selector)
  const assist=get('.va-assist'), exit=get('.va-exit'), note=get('#va-help')
  const canvas=get('canvas'), ctx=canvas.getContext('2d')
  ctx.scale(scale,scale)
  const s={index:0,step:job.steps[0],touch:null,ended:null}
  const abort=new AbortController()
  const on=(el,type,handler,capture=false)=>el.addEventListener(type,handler,{signal:abort.signal,capture})
  let frame,delay
  function close(win) {
    if(abort.signal.aborted) return
    abort.abort()
    cancelAnimationFrame(frame)
    clearTimeout(delay)
    layer.remove()
    if(savedFocus?.isConnected) savedFocus.focus({preventScroll:true})
    if(win) finish()
    else cancel()
  }
  function draw() {
    const t=reduced?(s.ended??0)+1:performance.now()/1000
    paintAction(ctx,s,t)
  }
  let painted=0
  function loop(now) {
    // 拿起木板和藤条时跟手更新。
    if(!document.hidden&&(s.touch||now-painted>=32)) {
      draw()
      painted=now
    }
    frame=requestAnimationFrame(loop)
  }
  function progress() {
    const n=Math.min(s.index+1,job.steps.length)
    get('.va-progress').textContent=s.step==='done'?'好了':'第 '+n+' / '+job.steps.length+' 步'
  }
  function update() {
    layer.dataset.step=s.step
    const step=directions[s.step]
    const title=step?.title??job.result[0]
    get('#va-title').textContent=title
    canvas.setAttribute('aria-label',title)
    note.textContent=step?.tip??job.result[1]
    get('.va-assist span').textContent=step?.action??'完成'
    progress()
    draw()
  }
  function completeStep() {
    sound.fx(directions[s.step].sound)
    s.touch=null
    s.step=job.steps[++s.index]||'done'
    if(s.step==='done') {
      s.ended=performance.now()/1000
      exit.disabled=assist.disabled=true
      delay=setTimeout(()=>close(true),reduced?210:790)
    }
    update()
  }
  function act() {
    if(s.touch||s.step==='done') return
    completeStep()
  }
  function point(e) {
    const b=canvas.getBoundingClientRect()
    return [(e.clientX-b.left)*W/b.width,(e.clientY-b.top)*H/b.height]
  }
  function clear() {
    if(!s.touch) return
    s.touch=null
    update()
  }
  on(canvas,'pointerdown',e=>{
    if(e.button!==0||s.touch||s.step==='done') return
    e.preventDefault()
    const [x,y]=point(e)
    const step=directions[s.step]
    if(!source[s.step](x,y)) {
      note.textContent=step.help
      return
    }
    canvas.setPointerCapture(e.pointerId)
    s.touch={id:e.pointerId,startX:x,startY:y,x,y}
    note.textContent=step.tip
    draw()
  })
  on(canvas,'pointermove',e=>{
    const p=s.touch
    if(p?.id!==e.pointerId) return
    const [x,y]=point(e)
    p.x=x
    p.y=y
    if(reduced) draw()
  })
  on(canvas,'pointerup',e=>{
    const p=s.touch
    if(p?.id!==e.pointerId) return
    const [x,y]=point(e)
    if(target[s.step](x,y,p)) completeStep()
    else {
      clear()
      note.textContent=directions[s.step].help
    }
  })
  for(const event of ['pointercancel','lostpointercapture']) {
    on(canvas,event,e=>{if(s.touch?.id===e.pointerId) clear()})
  }
  on(window,'blur',clear)
  on(document,'visibilitychange',clear)
  on(exit,'click',()=>close(false))
  on(assist,'click',act)
  on(window,'keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey) return
    e.stopImmediatePropagation()
    if(e.key==='Tab') {
      const order=[exit,canvas,assist]
      e.preventDefault()
      order[(order.indexOf(document.activeElement)+(e.shiftKey?2:1))%3].focus()
      return
    }
    if(!['Escape','Enter',' ','e','E'].includes(e.key)) return
    e.preventDefault()
    if(e.repeat||s.step==='done') return
    if(e.key==='Escape'||(document.activeElement===exit&&['Enter',' '].includes(e.key))) close(false)
    else act()
  },true)
  canvas.focus({preventScroll:true})
  update()
  if(!reduced) frame=requestAnimationFrame(loop)
  return ()=>close(s.step==='done')
}
