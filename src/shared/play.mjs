import {feedback} from '../data/feedback.mjs'
import {kitchen} from './cooking-art.mjs'

// 柳溪日常。小游戏只报告一次结果，扣时、扣料和收益由外层统一处理。
import {rows,byKey} from '../data/tables.mjs'
function parameters(method){
  const record=byKey('cookRule',method)
  return {...record,blade:[record.bladeMin,record.bladeMax],safe:[record.safeMin,record.safeMax],maxStep:.05}
}

const clamp = n => Math.max(0,Math.min(1,n))
const {cos}=Math
const inside = (v,[lo,hi])=>v>=lo && v<=hi
const steps=Object.fromEntries(rows('cookStep').map(row=>[row.key,[row.label,row.badge,row.tip??'']]))
export function play(kind,label,done,technique={}) {
  if(kind!=='cook'||document.getElementById('lx-play')){
    done(false)
    return ()=>{}
  }
  const recipe=parameters(technique.task??'stir')
  const prior=document.activeElement
  const root=document.createElement('div')
  root.id='lx-play'
  root.setAttribute('role','dialog')
  root.setAttribute('aria-modal','true')
  root.setAttribute('aria-labelledby','lx-caption')
  root.innerHTML=`<div class="lx-card">
    <div class="lx-head"><div style="min-width:0"><span class="lx-stage"></span><div class="lx-name" id="lx-caption"></div></div>
      <button type="button" class="lx-exit" aria-label="退出，不消耗物品和时间">×</button></div>
    <div class="lx-view"><canvas aria-hidden="true"></canvas><span class="lx-badge"></span></div>
    <div class="lx-panel">
      <div class="lx-stats"><span class="lx-gauge"></span><span class="lx-hint"></span></div>
      <div class="lx-meter" aria-hidden="true"><div class="lx-zone"></div><div class="lx-pin"></div></div>
      <div class="lx-help" role="status"></div>
      <button type="button" class="lx-hold"><span></span><span class="lx-key">空格</span></button>
    </div></div>`
  document.body.append(root)
  const find=sel=>root.querySelector(sel)
  const [button,quit,scene,canvas,pin,zone,title,badge,hint,help,gauge,press]=[
    '.lx-hold','.lx-exit','.lx-view','canvas','.lx-pin','.lx-zone','.lx-stage','.lx-badge',
    '.lx-hint','.lx-help','.lx-gauge','.lx-hold span',
  ].map(find)
  find('.lx-name').textContent=label
  const ctx=canvas.getContext('2d')
  const events=new AbortController()
  const listen=(node,type,fn)=>node.addEventListener(type,fn,{signal:events.signal,capture:true})
  let ended=false, paused=false, frame, previous=0, input=null, dragY=null
  const reduced=technique.reduced??window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const game={
    tile:technique.tile,drawDish:technique.drawDish,label,state:'',elapsed:0,phase:0,value:0,cuts:0,cutCount:recipe.cuts,progress:0,held:false,
    strain:0,slice:0,flash:0,text:'',motion:0,
  }
  function finish(ok){
    if(ended)return
    ended=true
    cancelAnimationFrame(frame)
    events.abort()
    observer.disconnect()
    root.remove()
    if(prior?.isConnected)prior.focus({preventScroll:true})
    done(ok)
  }
  const cancel=()=>finish(false)
  function resize() {
    const {width:w,height:h}=scene.getBoundingClientRect()
    const ratio=Math.min(devicePixelRatio||1,2)
    const width=Math.max(1,Math.round(w*ratio)),height=Math.max(1,Math.round(h*ratio))
    if(canvas.width===width&&canvas.height===height&&game.state)return
    canvas.width=width
    canvas.height=height
    // 窄屏居中绘制，确保刀和锅始终可见。
    const zoom=Math.max(canvas.height/360,canvas.width/760)
    ctx.setTransform(zoom,0,0,zoom,canvas.width/2-360*zoom,canvas.height/2-180*zoom)
    if(game.state)drawView()
  }
  const observer=new ResizeObserver(resize)
  observer.observe(scene)
  resize()
  function message(str,seconds=.7){game.flash=seconds;game.text=str}
  function release() {
    input=null
    dragY=null
    game.held=false
    button.classList.remove('lx-down')
  }
  function stage(state){
    game.phase=game.flash=game.strain=0
    game.state=root.dataset.state=state
    const [step,meter,guide]=steps[state]
    title.textContent='灶间烟火  ·  '+step
    gauge.textContent=meter
    help.textContent=state==='heat'&&technique.task==='simmer'
      ?feedback('slow')
      :guide
    const [left,right]=state==='cut'?recipe.blade:recipe.safe
    zone.style.left=left*100+'%'
    zone.style.right=(1-right)*100+'%'
    zone.style.opacity=state==='miss'?'0':'1'
    if(state==='cut')game.value=game.cuts=game.slice=game.progress=0
    if(state==='heat'){game.progress=0;game.value=.22}
    if(state==='miss'||state==='win'){
      release()
      help.textContent=state==='win'?feedback('plate'):feedback('tooHot')
    }
  }
  function cut(swipe=false) {
    if(game.slice>0) return
    if(!swipe && !inside(game.value,recipe.blade)){
      message(feedback('knifeWait'))
      return
    }
    game.cuts++
    technique.onCut?.()
    game.slice=recipe.bladeCooldown
    message(feedback('niceCut'),.38)
  }
  function down(source,swipeY=null) {
    if(input!==null || game.state==='win')return
    if(game.state==='miss'){
      stage('cut')
      return
    }
    input=source
    button.classList.add('lx-down')
    game.held=true
    if(game.state==='cut'){
      if(swipeY===null)cut()
      else dragY=swipeY
    }
  }
  function up(source){
    if(input!==source)return
    release()
  }
  listen(quit,'click',cancel)
  for(const node of [scene,button]){
    listen(node,'pointerdown',e=>{
      if(input!==null||!e.isPrimary||e.button!==0)return
      e.preventDefault()
      node.setPointerCapture(e.pointerId)
      down(e.pointerId,node===scene?e.clientY:null)
    })
    listen(node,'pointermove',e=>{
      if(input!==e.pointerId||dragY===null||game.state!=='cut')return
      if(e.clientY<dragY)dragY=e.clientY
      if(e.clientY-dragY>=recipe.slash){cut(true);dragY=e.clientY}
    })
    listen(node,'pointerup',e=>up(e.pointerId))
    for (const type of ['pointercancel','lostpointercapture']) listen(node,type,e=>{if(input===e.pointerId)release()})
    listen(node,'contextmenu',e=>e.preventDefault())
  }
  function key(e) {
    if(e.ctrlKey||e.metaKey||e.altKey)return
    e.stopImmediatePropagation()
    e.preventDefault()
    if(e.type==='keyup'){up(e.code);return}
    if(e.repeat)return
    if(e.key==='Escape'){cancel();return}
    if(e.key==='Tab'){
      ;(document.activeElement===quit?button:quit).focus()
      return
    }
    if(e.key===' '||e.key==='Enter'||(technique.useE&&e.code==='KeyE')){
      if(document.activeElement===quit)cancel()
      else down(e.code)
    }
  }
  listen(window,'keydown',key)
  listen(window,'keyup',key)
  listen(window,'blur',e=>{
    if(e.target!==window)return
    paused=true
    release()
  })
  listen(window,'focus',e=>{
    if(e.target===window){paused=false;previous=0}
  })
  listen(document,'visibilitychange',()=>{previous=0;release()})
  function tick(dt){
    const g=game, t=recipe
    g.phase+=dt
    g.elapsed+=dt
    if(!reduced)g.motion+=dt
    g.flash=Math.max(0,g.flash-dt)
    g.slice=Math.max(0,g.slice-dt)
    switch(g.state){
      case 'cut':
        g.value=.5-.49*cos(g.phase*t.swing)
        if(g.cuts===t.cuts && !g.slice) {release();stage('heat')}
        break
      case 'heat':{
        g.value=clamp(g.value+dt*(g.held?t.warming:-t.cooling))
        if(inside(g.value,t.safe))g.progress+=dt/t.heatTime
        g.strain=g.value>=t.warning?g.strain+dt:0
        if(g.strain>=t.breakAfter)stage('miss')
        else if(g.progress>=1){g.value=.5;stage('win')}
        break
      }
      case 'win':if(g.phase>=t.display)finish(true)
    }
  }
  function show(){
    const g=game, t=recipe
    const low=g.value<t.safe[0], high=g.value>t.safe[1]
    const views={
      cut:[`${steps.cut[0]} ${g.cuts} / ${t.cuts}`,inside(g.value,t.blade)?feedback('cutNow'):feedback('waitGreen'),feedback('cutAction')],
      win:[feedback('cookDone'),feedback('cookResult'),feedback('cookPlate')],
      miss:[feedback('cookMiss'),feedback('freeRetry'),feedback('tryAgain')],
    }
    const pressure=high?feedback('release'):low?feedback('hold'):g.held?feedback('releaseSlow'):feedback('leftHold')
    const [status,note,action]=views[g.state]||[
      '烹制 '+Math.floor(g.progress*100)+'%',pressure,g.held?feedback('cool'):feedback('hold'),
    ]
    const write=(node,v)=>{if(node.textContent!==v)node.textContent=v}
    write(badge,status)
    write(hint,g.flash>0?g.text:note)
    write(press,action)
    root.classList.toggle('lx-warn',g.state==='heat'&&high)
    pin.style.left=g.value*100+'%'
  }
  function drawView() {
    kitchen(ctx,game,recipe)
  }
  function animate(now) {
    const dt=previous?Math.max(0,Math.min(recipe.maxStep,(now-previous)/1000)):0
    previous=now
    if(!document.hidden && !paused){
      tick(dt)
      if(ended)return
      show()
      drawView()
    }
    frame=requestAnimationFrame(animate)
  }
  stage('cut')
  show()
  drawView()
  button.focus({preventScroll:true})
  frame=requestAnimationFrame(animate)
  return cancel
}
