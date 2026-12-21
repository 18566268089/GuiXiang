import {drawSupperStep} from './supper-art.mjs'
import {sound} from './sound.mjs'

// 按案面本身的坐标收手势。鼠标、触屏、键盘共用一套进度，界面只汇报成败。
const steps={
 cut:{title:'把黄瓜切开',tip:'沿着白线往下划，切三刀。',tap:'切一刀',help:'在黄瓜上按住，往下划一段，再松开。',sound:'wood'},
 mix:{title:'把酱汁拌匀',tip:'按住碗里的菜，沿碗边画一圈。',tap:'拌一拌',help:'沿着圆圈转动，顺时针或逆时针都可以。',sound:'water'},
 plate:{title:'给白梨装一盘',tip:'把左边的菜拖到右边的盘子里。',tap:'装盘',help:'从左边的拌菜碗出发，拖到空盘上再松手。',sound:'confirm'},
 wash:{title:'洗好两只碗',tip:'按住碗里的油渍，来回擦一擦。',tap:'擦一擦',help:'两只碗都要洗。按住滑动，擦到碗沿发亮。',sound:'water'}
}
const points=[241,519],reach=116,turn=Math.PI*1.85
const clamp=v=>Math.max(0,Math.min(v,1))
const inside=(x,y,cx,cy,w,h)=>((x-cx)/w)**2+((y-cy)/h)**2<=1
export function supperMoves(kind){
 const path=kind==='cook'?['cut','mix','plate']:['wash']
 const state={kind,step:path[0],cuts:0,mixed:0,clean:[0,0],drag:null,slide:0,side:0}
 let grab=null
 const next=()=>{state.step=path[path.indexOf(state.step)+1]||'done';drop()}
 const drop=()=>{grab=null;state.drag=null;state.slide=0}
 function cut(){
  if(state.step==='cut'&&++state.cuts===3)next()
 }
 function stir(fraction){
  state.mixed=clamp(state.mixed+fraction)
  if(state.mixed>=.999)next()
 }
 function rub(i,n){
  state.side=i
  state.clean[i]=clamp(state.clean[i]+n)
  if(state.clean.every(v=>v===1))next()
 }
 function press(x,y){
  if(grab||state.step==='done'||!Number.isFinite(x+y))return false
  if(state.step==='cut'&&(x<94||x>666||y>284))return false
  if(state.step==='mix'&&!inside(x,y,380,198,224,202))return false
  if(state.step==='plate'&&!inside(x,y,218,209,179,173))return false
  const i=x<380?0:1
  if(state.step==='wash'&&(!inside(x,y,points[i],202,139,151)||state.clean[i]===1))return false
  grab={x,y,i}
  state.drag={x,y}
  state.side=i
  return true
 }
 function move(x,y){
  if(!grab||!Number.isFinite(x+y))return
  const prev=state.drag
  state.drag={x,y}
  const {i}=grab
  if(state.step==='cut'){
   state.slide=clamp((y-grab.y)/90)
   if(y-grab.y>=57&&y>=165&&Math.abs(x-grab.x)<170){
    cut()
    drop()
   }
  }else if(state.step==='mix'){
   const a=prev.x-380,b=prev.y-198,u=x-380,v=y-198
   const r=Math.hypot(a,b),s=Math.hypot(u,v)
   if(Math.min(r,s)>38&&Math.max(r,s)<238){
    const d=Math.atan2(a*v-b*u,a*u+b*v)
    if(Math.abs(d)>0.003&&Math.abs(d)<2.3)stir(Math.abs(d)/turn)
   }
  }else if(state.step==='plate')state.slide=clamp((x-218)/324)
  else if(state.step==='wash'&&inside(x,y,points[i],202,reach,reach)){
   rub(i,Math.min(86,Math.hypot(x-prev.x,y-prev.y))/272)
   if(state.clean[i]===1)drop()
  }
 }
 function release(x,y){
  if(!grab)return
  const placement=state.step==='plate'
  move(x,y)
  if(placement&&inside(x,y,542,206,154,158))next()
  drop()
 }
 function act(){
  if(grab)return
  if(state.step==='cut')cut()
  else if(state.step==='mix')stir(1/3)
  else if(state.step==='plate')next()
  else if(state.step==='wash')rub(state.clean[0]<1?0:1,.5)
 }
 const progress=()=>({cut:state.cuts/3,mix:state.mixed,plate:state.slide,wash:(state.clean[0]+state.clean[1])/2,done:1})[state.step]
 return {state,press,move,release,drop,act,progress}
}

export function playSupper(kind,done,reduced=false){
 if(!['cook','wash'].includes(kind)||document.getElementById('supper-play')){done(false);return ()=>{}}
 const game=supperMoves(kind),s=game.state
 const root=document.createElement('section'),prior=document.activeElement
 root.id='supper-play';root.dataset.kind=kind
 root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-labelledby','supper-title')
 root.innerHTML=`<div class="supper-page">
  <header><div><small></small><h2 id="supper-title"></h2></div>
   <button type="button" class="supper-exit" aria-label="退出，不消耗食材和时间">×</button></header>
  <canvas width="1520" height="800" aria-describedby="supper-how" tabindex="0"></canvas>
  <div class="supper-tools">
    <div class="supper-line"><span></span><b></b></div>
    <div class="supper-meter" aria-hidden="true"><i></i></div>
    <div id="supper-how" role="status"></div>
    <button type="button" class="supper-do"><span></span><kbd>空格</kbd></button>
  </div>
 </div>`
 const el=k=>root.querySelector(k)
 const canvas=el('canvas'),ctx=canvas.getContext('2d')
 const exit=el('.supper-exit'),assist=el('.supper-do')
 const sheet=document.getElementById('root'),inert=sheet?.inert
 const abort=new AbortController()
 const on=(target,type,cb,opts={})=>target.addEventListener(type,cb,{...opts,signal:abort.signal})
 const note=el('#supper-how')
 let pointer=null,closed=false,frame=0,delay=0,last='',lastValue='',initial=0,origin=''
 const nudge=()=>{note.textContent=steps[s.step]?.help||''}
 document.body.append(root)
 if(sheet)sheet.inert=true
 canvas.focus({preventScroll:true})
 function finish(win){
  if(closed)return
  closed=true
  clearTimeout(delay);cancelAnimationFrame(frame)
  abort.abort();root.remove()
  if(sheet)sheet.inert=inert
  if(prior?.isConnected)prior.focus({preventScroll:true})
  done(win)
 }
 function paint(now){
  if(closed)return
  ctx.setTransform(2,0,0,2,0,0)
  drawSupperStep(ctx,s,reduced?0:now/1000)
 }
 function loop(now){
  if(closed)return
  if(!document.hidden)paint(now)
  frame=requestAnimationFrame(loop)
 }
 function update(){
  if(closed)return
  const step=s.step,value=game.progress(),finished=step==='done',washing=kind==='wash'
  if(last!==step){
   if(last)sound.fx(finished?'success':steps[last].sound)
   last=step;root.dataset.step=step
   const title=finished?(washing?'两只碗都亮了':'拌好了，趁新鲜端上桌'):steps[step].title
   el('header small').textContent=washing?'老宅 · 饭后':'老宅 · 第一顿饭'
   el('h2').textContent=title;canvas.setAttribute('aria-label',title)
   const index=['cut','mix','plate'].indexOf(step)
   el('.supper-line span').textContent=washing?'洗碗':finished?'装盘完成':['一  切菜','二  拌菜','三  装盘'][index]
   note.textContent=finished?(washing?'把碗晾在水池边。':'端着菜，回到老宅的饭桌旁。'):steps[step].tip
   el('.supper-do span').textContent=finished?'好了':steps[step].tap
   if(finished){
    assist.disabled=exit.disabled=true
    delay=setTimeout(()=>finish(true),reduced?150:610)
   }
  }
  const n=Math.floor(value*100)
  const stamp=step==='cut'?s.cuts+' / 3 刀':step==='wash'?s.clean.filter(v=>v===1).length+' / 2 只':n+'%'
  if(stamp!==lastValue){
   lastValue=stamp
   el('.supper-line b').textContent=stamp
  }
  el('.supper-meter i').style.width=n+'%'
  if(reduced)paint(0)
 }
 function point(e){
  const b=canvas.getBoundingClientRect()
  return [(e.clientX-b.left)*760/b.width,(e.clientY-b.top)*400/b.height]
 }
 function act(){
  if(closed||pointer!==null||s.step==='done')return
  const before=s.step
  game.act()
  if(s.step===before){sound.fx(steps[before].sound);note.textContent=steps[before].tip}
  update()
 }
 on(canvas,'pointerdown',e=>{
  if(pointer!==null||s.step==='done'||e.button!==0)return
  e.preventDefault()
  if(!game.press(...point(e))){nudge();return}
  initial=game.progress();origin=s.step;pointer=e.pointerId
  canvas.setPointerCapture(e.pointerId)
  note.textContent=steps[s.step].tip;update()
 })
 on(canvas,'pointermove',e=>{
  if(e.pointerId!==pointer||s.step==='done')return
  const cuts=s.cuts,side=s.clean[s.side]
  game.move(...point(e))
  if(cuts!==s.cuts&&s.step==='cut')sound.fx('wood')
  if(side<1&&s.clean[s.side]===1&&s.step==='wash'){
   sound.fx('water');note.textContent='这只干净了，再擦另一只。'
  }
  update()
 })
 on(canvas,'pointerup',e=>{
  if(e.pointerId!==pointer)return
  game.release(...point(e))
  if(origin===s.step&&s.step!=='done'&&game.progress()===initial)nudge()
  pointer=null
  update()
 })
 function release(){
  if(pointer===null)return
  pointer=null;game.drop();update()
 }
 for(const key of ['pointercancel','lostpointercapture'])on(canvas,key,e=>{if(e.pointerId===pointer)release()})
 on(window,'blur',release);on(document,'visibilitychange',release)
 on(exit,'click',()=>finish(false));on(assist,'click',act)
 on(window,'keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return
  e.stopImmediatePropagation()
  if(e.key==='Tab'){
   e.preventDefault()
   const keys=[exit,canvas,assist],at=keys.indexOf(document.activeElement)
   keys[(at+(e.shiftKey?2:1))%3].focus()
   return
  }
  if(!['Escape','Enter',' ','e','E'].includes(e.key))return
  e.preventDefault()
  if(e.repeat||s.step==='done')return
  if(e.key==='Escape'||document.activeElement===exit&&['Enter',' '].includes(e.key))finish(false)
  else act()
 },{capture:true})
 update()
 if(!reduced){paint(0);frame=requestAnimationFrame(loop)}
 return ()=>finish(false)
}
