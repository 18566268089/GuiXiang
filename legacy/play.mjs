import {img,sprite} from './artwork.mjs'
// 柳溪日常。小游戏只报告一次结果，扣时、扣料和收益由外层统一处理。
const tuning = {
  castSpeed:.68, flight:.58, biteWindow:3.4, catchTime:2.35, heatTime:2.55,
  safe:[.28,.73], cast:[.4,.77], blade:[.27,.73], cuts:4, slash:18,
  reeling:.50, easing:.32, warming:.54, cooling:.29, warning:.88,
  breakAfter:1.15, display:1.15, swing:3.25, bladeCooldown:.18, maxStep:.05,
  familiar:3, assisted:2, brothHeat:1.45,
}
const style = `
#lx-play{position:fixed;inset:0;z-index:2147483000;background:#39362eb3;display:grid;place-items:center;overflow:auto;overscroll-behavior:none;padding:max(10px,env(safe-area-inset-top)) max(10px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(10px,env(safe-area-inset-left));color:#3f503f;font:500 15px/1.45 system-ui,"Microsoft YaHei",sans-serif;-webkit-tap-highlight-color:transparent;user-select:none}
#lx-play,#lx-play *{box-sizing:border-box}
#lx-play .lx-card{background:linear-gradient(155deg,#fffdf2,#f6eed8);width:min(100%,650px);min-width:0;border-radius:24px;border:2px solid #ede1c0;overflow:hidden;box-shadow:0 30px 90px #281f1973,inset 0 0 2px #faf5de}
#lx-play .lx-head,#lx-play .lx-stats{display:flex;align-items:center;justify-content:space-between;gap:8px}
#lx-play .lx-head{padding:12px 16px 12px 22px}
#lx-play .lx-name{font:bold clamp(18px,3vw,23px)/1.3 "STKaiti",KaiTi,"Songti SC",serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#lx-play .lx-stage{display:block;font-size:12px;color:#866131;letter-spacing:.12em;margin-bottom:3px}
#lx-play button{font:inherit;appearance:none;touch-action:none;cursor:pointer;outline-offset:2px;margin:0;box-shadow:none;letter-spacing:normal;transition:none;min-height:44px}
#lx-play .lx-exit{width:44px;min-width:44px;border:1px solid #bfb997;background:#fffaf0;color:#305648;border-radius:50%;font-size:25px;line-height:1;padding:0;display:grid;place-content:center}
#lx-play button:focus-visible{outline:3px solid #cf8640}
#lx-play .lx-view{position:relative;height:clamp(170px,min(43vh,54vw),312px);overflow:hidden;background:#4a897f;touch-action:none;cursor:pointer}
#lx-play canvas{position:static;width:100%;height:100%;display:block;pointer-events:auto;touch-action:none;outline:0;opacity:1}
#lx-play .lx-badge{position:absolute;right:13px;top:12px;background:#3f5747ed;color:#fff7d4;display:flex;align-items:center;gap:9px;border:1px solid #fff6d07a;border-radius:22px;padding:6px 12px;font-size:13px;font-weight:700;pointer-events:none;font-variant-numeric:tabular-nums}
#lx-play .lx-badge:before{content:'';display:block;background:#ffc579;border-radius:50%;width:7px;height:7px}
#lx-play .lx-panel{padding:16px clamp(15px,5vw,32px) 22px;display:grid;gap:12px;align-content:center}
#lx-play .lx-stats{font-size:16px;font-weight:700;line-height:22px}
#lx-play .lx-hint{font-weight:500;color:#75592d;font-size:13px}
#lx-play .lx-meter{position:relative;height:17px;background:#d9c9a3;border:1px solid #bfa884;border-radius:20px;box-shadow:inset 0 2px 4px #603f2122;margin:0 4px}
#lx-play .lx-zone{position:absolute;inset:0 27%;background:repeating-linear-gradient(125deg,#558e60 0 8px,#639a6e 8px 16px);border-left:2px solid #f5ffe2;border-right:2px solid #f5ffe2;border-radius:4px}
#lx-play .lx-pin{position:absolute;width:12px;top:-7px;height:29px;left:50%;margin-left:-6px;background:#ffcf65;box-shadow:0 2px 3px #42391a77;border:2px solid #533f22;border-radius:7px}
#lx-play .lx-help{min-height:2.8em;display:grid;place-items:center;text-align:center;font-size:15px;line-height:1.4;white-space:pre-line;letter-spacing:.02em}
#lx-play .lx-hold{height:52px;display:flex;align-items:center;justify-content:center;gap:12px;background:#49644c;color:#fff8da;border:1px solid #425944;box-shadow:inset 0 1px #709478,0 4px #334f3f;border-radius:14px;font-size:17px;font-weight:700;padding:0 16px}
#lx-play .lx-hold:before{content:'◆';font-size:12px;color:#f7d577}
#lx-play .lx-hold.lx-down{background:#377661;transform:translateY(3px);box-shadow:0 1px #113d33}
#lx-play.lx-warn .lx-meter{background:#d97045}
#lx-play.lx-warn .lx-hint{color:#ab3819;font-weight:700}
#lx-play .lx-key{font:500 12px/1.5 system-ui,sans-serif;border:1px solid #ffe08d77;padding:0 6px;border-radius:5px;letter-spacing:1px;color:#ffecb5}
@media(pointer:coarse){#lx-play .lx-key{display:none}}
@media(max-height:570px){#lx-play .lx-head{padding:5px 12px}#lx-play .lx-panel{padding:10px 16px 13px;gap:8px}#lx-play .lx-help{font-size:14px}#lx-play .lx-hold{height:44px}#lx-play .lx-view{height:clamp(120px,36vh,216px)}}
@media(max-height:500px) and (min-width:530px){#lx-play .lx-card{width:min(100%,900px);display:grid;grid-template-columns:1.25fr 1fr}#lx-play .lx-head{grid-column:1/-1}#lx-play .lx-view{height:clamp(175px,calc(100dvh - 96px),320px)}#lx-play .lx-panel{gap:11px}#lx-play .lx-badge{right:7px;top:7px}}
`

const clamp = n => Math.max(0,Math.min(1,n))
const tau = 2*Math.PI
const {sin,cos}=Math
const active = new Set(['reel','heat'])
const inside = (v,[lo,hi])=>v>=lo && v<=hi
const steps = {
  cast:['抛竿','距离','按住蓄力，指针到绿区时松开。\n落点好，鱼会来得更快。'],
  fly:['抛竿','距离','看浮漂落在哪里。'],
  wait:['等鱼','水面','耐心等一等，看到感叹号再按住提竿。'],
  bite:['咬钩了','提竿','浮漂沉下去了！现在按住，钩住它。'],
  reel:['收线','鱼线张力','按住收线，松开让线回落。\n指针留在绿区就能把鱼拉近。'],
  cut:['切配','刀锋','在案板上向下划一刀。\n也可以等指针进入绿区，再轻点下刀。'],
  heat:['掌勺','火候','按住添火，松开降温。\n指针留在绿区，等这一锅熟透。'],
  win:['收获','好手艺',''],
  miss:['再试一次','歇一歇',''],
}
export function play(kind,label,done,technique={}) {
  if(!['fish','cook'].includes(kind) || document.getElementById('lx-play')) {
    done(false)
    return ()=>{}
  }
  const fishing=kind==='fish'
  const cool=technique.task==='cold'||/青梅|凉拌/.test(label)
  const profile=technique.familiar||technique.assisted?{}:({
    simmer:{safe:[.21,.61],heatTime:3.1,warming:tuning.warming*.82},
    steam:{safe:[.36,.78],heatTime:2.45,cooling:tuning.cooling*.83},
    bake:{safe:[.38,.68],heatTime:2.85,warming:tuning.warming*.73,cooling:tuning.cooling*.73},
    cold:{safe:[.18,.57],heatTime:2.1,cuts:3,cooling:tuning.cooling*1.12}
  })[technique.task]||{}
  const recipe={...tuning,...profile,cuts:technique.assisted?tuning.assisted:technique.familiar?tuning.familiar:profile.cuts||tuning.cuts,
    heatTime:technique.broth?tuning.brothHeat:profile.heatTime||tuning.heatTime}
  const prior=document.activeElement
  const root=document.createElement('div')
  root.id='lx-play'
  root.setAttribute('role','dialog')
  root.setAttribute('aria-modal','true')
  root.setAttribute('aria-labelledby','lx-caption')
  root.innerHTML=`<style>${style}</style><div class="lx-card">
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
    fishing,cool,tile:technique.tile,drawDish:technique.drawDish,label,state:'',elapsed:0,phase:0,value:0,power:0,cuts:0,cutCount:recipe.cuts,progress:0,held:false,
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
    // Frame the centre of the painting on narrow phones, keeping the hands and float in view.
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
    title.textContent=joinTitle(fishing,step)
    gauge.textContent=state==='heat' && cool?'搅拌速度':meter
    help.textContent=state==='heat' && cool?'按住搅拌，松开减速。\n让指针留在绿色区域。':guide
    if(state==='heat'){
      const tip={simmer:'小火慢煨，别把清汤滚浑了。',steam:'蒸笼得有足够的热气。',bake:'缓缓加温，稳住炉火。'}[technique.task]
      if(tip)help.textContent=tip+'\n按住添火，松开降温，保持在绿区。'
    }
    if(state==='heat'&&technique.broth)help.textContent='昨天留了汤底，面很快就熟。\n按住添火，松开降温，保持在绿区。'
    if(state==='cut'&&technique.assisted)help.textContent='帮手把料备好了，还差最后两刀。\n向下划，或等指针进绿区时下刀。'
    const [left,right]=state==='cut'?tuning.blade:state==='cast'?tuning.cast:recipe.safe
    zone.style.left=left*100+'%'
    zone.style.right=(1-right)*100+'%'
    zone.style.opacity=['wait','fly','bite','miss'].includes(state)?'0':'1'
    if(state==='cast'||state==='cut') game.value=game.cuts=game.slice=game.progress=0
    if(active.has(state)) {game.progress=0;game.value=.22}
    if(state==='miss'||state==='win'){
      release()
      help.textContent=state==='win'?(fishing?'收竿，装进竹篓！':'香气刚刚好，装盘上桌。'):
        (fishing?'鱼线绷得太紧，鱼溜走了。':cool?'搅得太快，洒了一点。':'火太大了，试试早点松手。')+'没有消耗时间和物品。'
    }
  }
  function cut(swipe=false) {
    if(game.slice>0) return
    if(!swipe && !inside(game.value,tuning.blade)){
      message('等指针到绿色再切')
      return
    }
    game.cuts++
    technique.onCut?.()
    game.slice=tuning.bladeCooldown
    message('切得漂亮！',.38)
  }
  function down(source,swipeY=null) {
    if(input!==null || game.state==='win')return
    if(game.state==='miss'){
      stage(fishing?'cast':'cut')
      return
    }
    input=source
    button.classList.add('lx-down')
    game.held=true
    switch(game.state){
      case 'cast': game.phase=0;break
      case 'wait': case 'fly': message('还没咬钩，再等等');break
      case 'bite': stage('reel');break
      case 'cut':
        if(swipeY===null)cut()
        else dragY=swipeY
        break
    }
  }
  function up(source){
    if(input!==source)return
    if(game.state==='cast'){
      game.power=Math.max(.04,game.value)
      stage('fly')
    }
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
      if(e.clientY-dragY>=tuning.slash){cut(true);dragY=e.clientY}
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
      case 'cast':g.value=g.held?1-Math.abs(1-g.phase*t.castSpeed%2):0;break
      case 'fly':if(g.phase>t.flight)stage('wait');break
      case 'wait':
        g.value=clamp(g.phase/(inside(g.power,t.cast)?1.15:2.05))
        if(g.value>=1)stage('bite')
        break
      case 'bite':
        g.value=clamp(1-g.phase/t.biteWindow)
        if(g.value<=0){stage('wait');message('下一尾快来了')}
        break
      case 'cut':
        g.value=.5-.49*cos(g.phase*t.swing)
        if(g.cuts===t.cuts && !g.slice) {release();stage('heat')}
        break
      case 'heat':case 'reel':{
        const up=fishing?t.reeling+.13*sin(g.phase*5):t.warming
        const down=fishing?t.easing+.08*cos(g.phase*4):t.cooling
        g.value=clamp(g.value+dt*(g.held?up:-down))
        if(inside(g.value,t.safe))g.progress+=dt/(fishing?t.catchTime:t.heatTime)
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
    const rise=fishing?'收线':cool?'搅拌':'添火'
    const views={
      cast:['准备抛竿',g.held?'松开抛竿':'按住蓄力',g.held?'松开抛竿':'按住蓄力'],
      fly:['抛竿中','看浮漂','等待落水'],
      wait:['等待咬钩','先松手','等待咬钩'],
      bite:['咬钩了！','现在提竿',g.held?'先松开，再按住':'按住提竿'],
      cut:[`切配 ${g.cuts} / ${t.cuts}`,inside(g.value,t.blade)?'现在切！':'等指针进绿区','下刀'],
      win:['完成','收获满满',fishing?'上鱼了！':cool?'调好了！':'出锅了！'],
      miss:['这次差一点','重试免费','再来一次'],
    }
    const pressure=high?'快松手':low?'按住'+rise:g.held?'慢慢松手':'靠左时按住'
    const [status,note,action]=views[g.state]||[
      (fishing?'收线 ':cool?'调味 ':'烹制 ')+Math.floor(g.progress*100)+'%',pressure,
      g.held?'松开'+(fishing?'放线':cool?'减速':'降温'):'按住'+rise,
    ]
    const write=(node,v)=>{if(node.textContent!==v)node.textContent=v}
    write(badge,status)
    write(hint,g.flash>0?g.text:note)
    write(press,action)
    root.classList.toggle('lx-warn',active.has(g.state)&&high)
    pin.style.left=g.value*100+'%'
  }
  function drawView() {
    if(fishing)river(ctx,game)
    else kitchen(ctx,game)
  }
  function animate(now) {
    const dt=previous?Math.max(0,Math.min(tuning.maxStep,(now-previous)/1000)):0
    previous=now
    if(!document.hidden && !paused){
      tick(dt)
      if(ended)return
      show()
      drawView()
    }
    frame=requestAnimationFrame(animate)
  }
  stage(fishing?'cast':'cut')
  show()
  drawView()
  button.focus({preventScroll:true})
  frame=requestAnimationFrame(animate)
  return cancel
}
function joinTitle(fish,step){return (fish?'柳溪河埠':'灶间烟火')+'  ·  '+step}

// 画布逻辑尺寸 720 × 360。钓竿、火焰、食材和动作实时绘制，场景与器物来自绘本图集。
const fade=(c,y,h,...colors)=>{
  const ramp=c.createLinearGradient(0,y,0,h)
  colors.forEach((col,k)=>ramp.addColorStop(k/(colors.length-1),col))
  return ramp
}
function oval(c,x,y,w,h,color,angle=0){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,angle,0,tau);c.fill()
}
function rect(c,x,y,w,h,color,r=0){
  c.fillStyle=color
  if(!r)c.fillRect(x,y,w,h)
  else {c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
}
function shape(c,d,color,outline,width=1){
  const p=new Path2D(d)
  if(color){c.fillStyle=color;c.fill(p)}
  if(outline){c.strokeStyle=outline;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.stroke(p)}
}
function local(c,x,y,r,scale,fn){
  c.save();c.translate(x,y);c.rotate(r);c.scale(scale,scale);fn();c.restore()
}
function ripples(c,x,y,width,time){
  for(let j=0;j<3;j++){
    const k=(time+j/3)%1
    c.globalAlpha=(1-k)*.82
    c.beginPath()
    c.ellipse(x,y,3+width*k,1+width*.21*k,0,0,tau)
    c.lineWidth=1.8
    c.strokeStyle='#fff9cc'
    c.stroke()
  }
  c.globalAlpha=1
}
function fish(c,x,y,r,s,t,shadow=false){
  local(c,x,y,r+.055*sin(t*7),s,()=>{
    if(shadow)c.globalAlpha*=.58
    sprite(c,'kitchen',3,5,24,115,48)
  })
}
function backdrop(c,position){
  const a=img.activities, half=a.height/2
  c.drawImage(a,0,position*half+3,a.width,half-6,-20,0,760,360)
}
function river(c,g) {
  backdrop(c,0)
  const t=g.motion, p=g.state==='cast'?g.value:g.power
  const win=g.state==='win', hooked=g.state==='reel'
  const z=win?1:g.progress
  const b=g.state==='bite'?1:0
  const targetX=316+151*p,targetY=236-78*p
  const cast=g.state==='fly'?clamp(g.phase/tuning.flight):g.state==='cast'?0:1
  const leap=win?clamp(g.phase*2.2):0
  const caughtX=318+42*leap, caughtY=248-72*leap-42*sin(leap*Math.PI)
  const caughtSize=1.4+.6*leap
  const x=win?caughtX-44*caughtSize:235+(targetX-235)*cast+(289-targetX)*z+hooked*sin(8*t)*7
  const y=win?caughtY+13*caughtSize:176+(targetY-176)*cast-104*sin(cast*Math.PI)+(272-targetY)*z+sin(t*4)*3+b*12
  for(let j=0;j<68;j++){
    const a=120+(j*113%236)
    rect(c,25+((j*177)%695)+sin(t+j)*6,a,10+cos(t+j)*9,1.6,j%2?'#e7facc53':'#286b603c',1)
  }
  for(let j=0;j<3;j++){
    c.globalAlpha=.24
    fish(c,750-(t*25+100+j*215)%810,161+68*j+sin(j+t)*5,.08*sin(t*2),.52+j*.16,t)
    c.globalAlpha=1
  }
  if(g.state==='cast')ripples(c,targetX,targetY,49,t*.72)
  const near=g.state==='wait'?1-g.value:0
  if(cast===1 && !win && g.state!=='miss'){
    c.globalAlpha=hooked?.77:.42
    const size=.9+z*.45
    fish(c,x+44*size+near*141,y+9+near*29,.12+sin(t*5)*.08,size,t,!hooked)
    c.globalAlpha=1
    ripples(c,x,y,b||hooked?72:43,t*(b||hooked?2.5:.8))
  }
  const rodX=224-66*(g.state==='cast'?p:0)+16*sin(Math.PI*cast)+hooked*23*g.value
  const rodY=92-38*(g.state==='cast'?p:0)+hooked*46*g.value
  shape(c,`M24 370Q142 100 ${rodX} ${rodY}`,null,'#674124',8)
  shape(c,`M26 366Q146 97 ${rodX} ${rodY}`,null,'#d5ab5b',4)
  const tension=win?1:hooked?g.value:0
  const bowX=rodX+6+((x-rodX)/2-6)*tension, bowY=y-35+((rodY-y)/2+35)*tension
  shape(c,`M${rodX} ${rodY} Q${bowX} ${bowY} ${x} ${y}`,null,'#fffcdf',1.6)
  if(!win){
    local(c,x,y,b?-.6:sin(t*3)*.11,1,()=>{
      rect(c,-1,-37,3,40,'#593f2e')
      oval(c,0,-8,7,14,'#fffadd')
      oval(c,0,-15,7,8,'#ec5833')
      rect(c,-7,-10,14,3,'#cc5633',1)
    })
    if(b){
      oval(c,x,y-64,19,19,'#e66b3f')
      rect(c,x-2.5,y-76,5,15,'white',3)
      oval(c,x,y-55,2.5,2.5,'white')
    }
  }else{
    ripples(c,330,266,94,g.phase)
    fish(c,caughtX,caughtY,-.27,caughtSize,t)
    for(let i=0;i<14;i++)oval(c,360+136*cos(i)*leap,165+sin(i)*85*leap,2,6,'#fff1be',i)
  }
}

function chopping(c,g) {
  const sweet=/酥|梅/.test(g.label)
  const cut=g.cuts
  const start=269+(tuning.cuts-g.cutCount)*19.5
  const x=start+18+cut*39, shift=sin(g.slice/tuning.bladeCooldown*Math.PI)
  const blade=x+86*(g.value-.5)*(1-shift)
  const edge=24*shift
  c.save()
  c.shadowColor='#48351d82';c.shadowBlur=12;c.shadowOffsetY=7
  sprite(c,'kitchen',0,360,305,444,269)
  c.restore()
  for(let i=0;i<g.cutCount+1;i++) {
    const chopped=i<cut
    const offset=chopped?-12*(cut-i):0
    local(c,start+i*39+offset,186+(chopped?8*sin(i*13)-edge*(i===cut-1):0),chopped?.32*sin(i*5):0,1,()=>{
      if(/莲藕|鱼汤/.test(g.label)){
        oval(c,1,6,23,36,'#7642244d')
        oval(c,0,0,24,35,'#ba8154')
        oval(c,0,-4,23,34,'#f2d698')
        oval(c,0,-6,20,30,'#fff1cc')
        for(let j=0;j<7;j++)oval(c,13*cos(j*tau/7),-6+21*sin(j*tau/7),3,5,'#a8794c')
        oval(c,0,-6,3,5,'#c18b52')
      }else if(/山菇/.test(g.label)){
        for(const y of [-24,20]){
          oval(c,2,y+4,22,20,'#6d391c48')
          rect(c,-8,y,16,21,'#f0d3a2',5)
          oval(c,0,y-6,22,18,fade(c,y-23,y+11,'#df9e63','#ae6233','#73401f'))
          if(chopped)oval(c,3,y+1,18,8,'#f9d6a4')
          else shape(c,'M-10 '+(y-13)+'l17 12m0 -12l-17 12',null,'#f6c586',3)
        }
      }else if(/番茄|草莓|虾仁|南瓜|红薯|茄|豆腐|萝卜/.test(g.label)){
        const body=/豆腐|萝卜/.test(g.label)?'#fff3ce':/茄盒|红薯/.test(g.label)?'#924469':
          /南瓜/.test(g.label)?'#fb9d28':'#cf4936'
        oval(c,1,5,25,40,'#6d311c48')
        oval(c,0,1,24,38,body)
        oval(c,-3,-3,18,30,'#ffeed257')
        if(chopped)for(let n=0;n<5;n++)oval(c,sin(n*1.25)*11,cos(n*1.25)*17,3,5,'#fff3c9')
      }else if(!sweet) {
        for(let j=0;j<3;j++){
          const t=26*(j-1)
          rect(c,-21,t-8,43,25,'#78562840',10)
          rect(c,-21,t-12,43,24,fade(c,t-12,t+12,'#44733d','#a5bd52','#58863d'),4)
          rect(c,-20,t-8,41,4,'#e4e78caa',3)
          if(chopped || i===g.cutCount){
            oval(c,18,t,7,12,'#e2ec94');oval(c,18,t,3,8,'#9db749')
          }
        }
      } else {
        oval(c,1,7,22,20,'#98591b50')
        oval(c,0,0,21,24,chopped?'#96a435':'#97ab3e')
        oval(c,0,-4,18,19,chopped?'#ffe39e':'#becc62')
        oval(c,-2,-4,6,8,chopped?'#b38a4c':'#e2e786')
      }
    })
  }
  if(cut>=g.cutCount)return
  c.setLineDash([6,6])
  shape(c,`M${x} 119v140`,null,'#fff7ce',4)
  c.setLineDash([])
  shape(c,`M${x-10} 255l10 11 10 -11`,null,'#fff7ce',5)
  local(c,blade,146+edge,-Math.PI/2-.04,1,()=>{
    c.shadowColor='#4d3c2a64';c.shadowOffsetX=5;c.shadowBlur=6
    sprite(c,'kitchen',4,0,14,206,58)
  })
}
const absSin=x=>Math.abs(sin(x))
function dish(c,label,done,tile){
  // 在锅里和装盘后使用同一道菜。火候和搅动由上层独立绘制。
  const index=tile??(/鱼汤/.test(label)?7:/鱼/.test(label)?6:/酥/.test(label)?5:
    /面饼/.test(label)?4:/面/.test(label)?3:/蛋/.test(label)?2:
    /梅/.test(label)?8:/菜饭/.test(label)?0:1)
  if(index===7||index===8){
    oval(c,360,179,129,83,fade(c,101,255,...(index===8?['#ba7c38','#e8b857','#f3ca89']:['#cca474','#f1dcae','#fff3d6'])))
  }
  const w=index===6?275:done?238:249
  sprite(c,'meals',index,360,index===6?242:266,w,index===6?144:181)
  if(index===3&&/蛋/.test(label))sprite(c,'meals',2,401,212,100,80)
}
function steam(c,t,x,y,amount){
  for(let n=0;n<7;n++){
    const u=(n*.3+t*.58)%1
    c.globalAlpha=amount*(1-u)*.48
    const a=x+sin(n*13)*84+cos(t+n)*20
    shape(c,`M${a} ${y-u*89}q24 -16 0 -34t1 -32`,null,'#fff5d9',8+u*13)
  }
  c.globalAlpha=1
}
function stove(c,g){
  const done=g.state==='win', cold=g.cool
  const t=g.motion,power=done?0:g.value
  oval(c,362,241,done||cold?162:183,72,'#42291863')
  if(!done&&!cold){
    oval(c,360,246,143,73,'#2e2d24')
    oval(c,360,256,123,52,'#100f0e')
    for(let j=0;j<22;j++){
      const x=360+161*cos(j*.145)
      const y=233+72*sin(j*.145)
      const len=18+power*(46+13*sin(t*14+j))
      shape(c,`M${x-10} ${y}q-9 -11 14 ${-len}q11 ${len-9} 6 ${len}Z`,'#e95622')
      oval(c,x,y-8,6,11,'#ffcb51',sin(j*t)*.2)
    }
  }
  const china=cold||done
  if(!china)sprite(c,'kitchen',1,360,287,451,249)
  else if(!g.drawDish)sprite(c,'kitchen',2,360,310,366,268)
  if(g.drawDish)g.drawDish(c,done)
  else dish(c,g.label,done,g.tile)
  if(!done){
    local(c,360+78*cos(t*3)*power,167+30*sin(t*3)*power,-Math.PI/2-.45,.9,()=>{
      sprite(c,'kitchen',5,70,27,222,61)
    })
    for(let n=0;n<24;n++){
      const size=2+4*power*absSin(t*6+n)
      oval(c,360+115*sin(n),180+65*cos(n*3),size,size*.8,'#fff5c0bb')
    }
  }
  if(!cold)steam(c,t,360,139,done?.88:power)
}
function kitchen(c,g) {
  backdrop(c,1)
  if(g.state==='cut')chopping(c,g)
  else stove(c,g)
}
