import {sound} from '../legacy/sound.mjs'
import {icon} from '../legacy/icons.mjs'
import {ids,scenes} from './stories.mjs'
import {places} from './places.mjs'
import {W,H,clamp,direction,distance,terrain,follow} from './navigation.mjs'
import {drawActor,drawCat} from './actors.mjs'
import {atmosphere} from './air.mjs'
const $=id=>document.getElementById(id)
const world=$('world'),ctx=world.getContext('2d',{alpha:false}),town=$('town'),paper=$('paper')
const nextId=()=>ids[(ids.indexOf(id)+1)%ids.length]
const photos={},tabs={},runs=new Map(),keys=new Set()
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
const touch=matchMedia('(pointer:coarse),(max-width:740px)')
let id,s,map,plan,hero,cat,state,cam,step=0,near=-1,job=null,action=null,pressed=null,drag=null,joy=[0,0]
let ms=0,session=0,muted=false,photo=false,note,paintKey=''
let favorites=new Set()
try{favorites=new Set(JSON.parse(localStorage.getItem('liuxi-demo-faves')||'[]').filter(x=>ids.includes(x)))}catch{}
const svg=d=>'<svg viewBox="0 0 24 24" class="ic" aria-hidden="true"><path d="'+d+'"/></svg>'
const eye=svg('M2 12q10-15 20 0Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0')
$('restore').innerHTML=eye
$('clean').innerHTML=svg('M3 9V4h5m8 0h5v5M3 15v5h5m13-5v5h-5')
$('dismiss').innerHTML=icon('close')
$('heart').innerHTML=icon('heart')
function mix(){
 $('audio').innerHTML=icon(muted?'mute':'music')
 $('audio').setAttribute('aria-pressed',String(!muted))
 sound.configure({music:muted?0:.27,effects:muted?0:.55})
}
mix()
for(const evt of ['pointerdown','keydown'])window.addEventListener(evt,()=>sound.unlock(),{capture:true,once:true})
const isOpen=()=>!id||paper.open||document.hidden||!$('boot').hidden
function tell(line,duration=2800){
 clearTimeout(note)
 const msg=$('msg')
 msg.textContent=line
 msg.classList.toggle('on',!!line)
 if(line)note=setTimeout(()=>msg.classList.remove('on'),duration)
}
function badge(k){
 const b=tabs[k]
 b.setAttribute('aria-current',String(k===id))
 b.querySelector('.mini-like').hidden=!favorites.has(k)
 b.querySelector('.cleared').hidden=!runs.get(k)?.done
}
function refreshFav(){
 $('heart').setAttribute('aria-pressed',String(favorites.has(id)))
 $('heart').title=favorites.has(id)?'取消喜欢':'标为喜欢'
 badge(id)
}
function buildTabs(){
 for(const [i,k] of ids.entries()){
  const b=document.createElement('button')
  const scene=scenes[k]
  b.type='button';b.className='choice';b.dataset.scene=k
  b.title=(i+1)+' · '+scene.name;b.setAttribute('aria-label',k+' '+scene.name)
  b.innerHTML='<span class="caption"><b>'+k+'</b><span class="long">'+scene.name+'</span><span class="short">'+scene.short+'</span></span><i class="cleared" hidden>'+icon('check')+'</i><i class="mini-like" hidden>'+icon('heart')+'</i>'
  const img=new Image()
  img.alt='';img.draggable=false;img.src=window.PAINTS?.[k]||'art/'+k+'.png'
  b.prepend(img)
  photos[k]=img
  b.onclick=()=>switchTo(k)
  tabs[k]=b
  $('strip').append(b)
  badge(k)
 }
}
function clearMotion(){
 keys.clear();pressed=null;drag=null;joy=[0,0]
 $('pad').firstElementChild.style.transform='none'
 if(hero)hero.path=[]
 job=null
}
function newRun(k){
 const start=places[k]
 const make=(point,dir)=>({pos:point.slice(),dir,path:[],phase:-1,walk:0})
 return {hero:make(start.start,start.dir||'right'),cat:start.cat&&make(start.cat,'right'),step:0,done:false,t:0,tread:0,bubble:null}
}
async function switchTo(k,restart=false){
 if(!ids.includes(k))return
 if(restart)runs.delete(k)
 const token=++session
 if(paper.open)paper.close()
 if(!photos[k].complete)$('boot').hidden=false
 try{await photos[k].decode()}catch{
   if(token===session){$('boot').hidden=false;$('boot').innerHTML='<strong>画面未加载</strong><span>请重新打开完整试玩文件。</span>'}
   return
 }
 if(token!==session)return
 clearMotion()
 tell('')
 const changed=!!id
 id=k;s=scenes[id];map=places[id];plan=terrain(map)
 state=runs.get(k)||newRun(k)
 runs.set(k,state);hero=state.hero;cat=state.cat
 action=null;step=state.step;near=-1;paintKey='';cam=null
 town.dataset.style=id
 document.title='归乡 · '+id+' '+s.name
 document.documentElement.style.setProperty('--accent',s.accent)
 for(const key of ids)badge(key)
 refreshFav()
 $('boot').hidden=true
 for(const a of world.getAnimations())a.cancel()
 if(changed&&!reduced)world.animate([{opacity:.35},{opacity:1}],{duration:215,easing:'ease-out'})
 sound.scene(id==='F'?'秋':id==='G'?'夏':'春',id==='E'?'雨':'晴','',false)
 if(changed)sound.fx('letter')
 try{history.replaceState(null,'','#'+k)}catch{}
 updateTask();render()
}
function updateTask(){
 step=state.step
 const progress=step===2?icon('check'):'<i class="'+(step===0?'now':'did')+'"></i><i class="'+(step===1?'now':'')+'"></i>'
 $('clock').innerHTML=icon(id==='E'?'rain':'sun')+s.place+'　'+s.time+'　·　'+s.name
 $('todo').textContent=s.tasks[step]||'这一篮已送到 · 再逛逛'
 $('task').title=step===2?'下一幅画':'走到当前目标附近'
 $('step').innerHTML=progress
 $('target').hidden=step>=2
 badge(id);paintKey=''
}
function close(){
 if(paper.open)paper.close()
 clearMotion()
}
function panel(where,head,line,options){
 clearMotion();tell('')
 $('where').textContent=where
 $('headline').textContent=head
 $('copy').textContent=line
 const choices=$('choices')
 choices.replaceChildren()
 options.forEach(([text,fn])=>{
  const b=document.createElement('button');b.textContent=text;b.insertAdjacentHTML('beforeend',icon('arrow'))
  b.onclick=()=>{sound.fx('tap');fn()}
  choices.append(b)
 })
 if(!paper.open)paper.showModal()
 choices.firstElementChild.focus({preventScroll:true})
 paper.scrollTop=0
}
function help(){
 const count=[...runs.values()].filter(a=>a.done).length
 const listed=ids.filter(i=>favorites.has(i)).join('、')
 panel('归乡  /  七幅小镇　 '+count+' / 7 已送达','今天，送一篮菜',
 '沿着标记取菜，再把菜送到街坊手上。点地面走过去，点目标会走近并互动。'+
 (touch.matches?'左手推摇杆，右手点互动。':'WASD 或方向键移动，Shift 跑步，E 或空格互动。')+
 '\n\n底栏或数字 1–7 切换画风，H 隐藏界面。切换保留本次进度，刷新可重新体验。爱心标记喜欢的画面。'+
 (listed?'\n\n已喜欢　'+listed:''),
 [['继续走走',close],['重玩这一幅',()=>switchTo(id,true)],['下一幅 · '+scenes[nextId()].name,()=>switchTo(nextId())]])
}
function finish(i){
 state.done=true;state.step=2;updateTask()
 state.answer=i
 sound.fx('success')
 const count=[...runs.values()].filter(a=>a.done).length
 panel('送达 '+count+' / 7　·　'+s.name,s.receiver||s.person,s.replies[i][1],[
  ['再逛逛',close],['下一幅 · '+scenes[nextId()].name,()=>switchTo(nextId())],
  ['重玩这一幅',()=>switchTo(id,true)]
 ])
}
function startAction(k){
 if(action||paper.open)return
 const actorHere=map.stops[k]
 if(!actorHere)return
 hero.dir=actorHere.dir
 clearMotion()
 if(k===2){
  sound.fx(id==='E'?'water':'letter')
  panel(s.place+'  /  '+s.time,s.verbs[2],s.extra,[['继续走走',close]])
  return
 }
 if(k===1&&step===0){tell(s.hint,4150);sound.fx('tap');return}
 if(step===2){tell(k===1?s.again:'今天的菜已经送到了。');return}
 if(k===0&&step===1){tell('手里已经有一篮了，先去送菜。');return}
 action={type:k,t:0}
 sound.fx(k===0?'harvest':'confirm')
}
function advanceAction(dt){
 if(!action)return
 action.t+=dt
 if(action.t<.66)return
 const {type}=action;action=null
 if(type===0){
   hero.dir=map.stops[1].at[0]<hero.pos[0]?'left':'right'
   state.step=1;updateTask();tell(s.take,1900)
 }else{
   sound.fx('story')
   panel(s.place+'　·　'+s.title,s.receiver||s.person,s.say,s.replies.map(([line],i)=>[line,()=>finish(i)]))
 }
}
function pick(){
 let index=-1,closest=104
 for(const [i,spot] of map.stops.entries()){
   const d=distance(hero.pos,spot.at)
   if(d<closest&&plan.clear(hero.pos,spot.at)){index=i;closest=d}
 }
 return index
}
function interact(){
 if(isOpen()||action)return
 near=pick()
 if(near!==-1)return startAction(near)
 if(cat&&distance(cat.pos,hero.pos)<112){pet();return}
 tell(step===2?'看看附近的物件，或换一幅画走走。':'再靠近一点，或点场景里的目标。',1800)
}
function pet(){
 clearMotion()
 if(!cat)return
 cat.path=[];cat.dir='down';state.pet=state.t
 hero.dir=cat.pos[0]>hero.pos[0]?'right':'left'
 sound.fx('heart');tell('花卷用脑袋蹭了蹭你的手。',1700)
}
function approach(k,doIt=true){
 if(isOpen()||action)return
 clearMotion()
 hero.path=plan.route(hero.pos,map.stops[k].at)
 job={type:k,doIt}
 if(distance(hero.pos,map.stops[k].at)<44)arrive()
}
function arrive(){
 if(!job)return
 const {type,doIt}=job;job=null;hero.path=[]
 if(type==='cat'){if(cat&&distance(hero.pos,cat.pos)<137)pet();return}
 if(distance(hero.pos,map.stops[type].at)<117){
  hero.dir=map.stops[type].dir
  if(doIt)startAction(type)
 }else tell('这里过不去，换个落脚点试试。')
}
function pointTo(p){
 if(action||isOpen())return
 if(cat&&Math.hypot(p[0]-cat.pos[0],p[1]-cat.pos[1]+25)<53){
   if(distance(hero.pos,cat.pos)<133)return pet()
   cat.path=[];state.waitCat=state.t+7;hero.path=plan.route(hero.pos,cat.pos);job={type:'cat'};return
 }
 for(const [k,spot] of map.stops.entries()){
   const [x,y,w,h]=spot.box
   if(p[0]>=x&&p[0]<=x+w&&p[1]>=y&&p[1]<=y+h){approach(k);return}
 }
 job=null;hero.path=plan.route(hero.pos,p)
}

function gait(a,old,scale){
 const amount=distance(old,a.pos)
 a.walk=(a.walk+amount/scale)%(2*Math.PI)
 a.phase=amount>.01?a.walk:-1
 return amount
}
const held=(a,b)=>Number(keys.has(a)||keys.has(b))
function tick(dt){
 state.t+=dt
 const old=hero.pos
 if(action)advanceAction(dt)
 else{
  const dx=joy[0]+held('d','arrowright')-held('a','arrowleft')
  const dy=joy[1]+held('s','arrowdown')-held('w','arrowup')
  const len=Math.hypot(dx,dy)
  const speed=(keys.has('shift')||Math.hypot(...joy)>.90?401:254)*(step===1?.89:1)*dt
  if(len>.1){
   job=null;hero.path=[];hero.dir=direction(dx,dy)
   const v=speed/Math.max(1,len)
   hero.pos=plan.slide(old,dx*v,dy*v)
  }else if(hero.path.length)follow(hero,speed)
  if(job&&(hero.path.length===0||(job.type==='cat'&&distance(cat.pos,hero.pos)<110)))arrive()
 }
 const amount=gait(hero,old,map.height*.118)
 state.tread+=amount
 if(state.tread>map.height*.37){state.tread=0;sound.fx('foot')}
 if(cat){
  const last=cat.pos,dist=distance(last,hero.pos)
  if(dist>214&&state.t>(state.waitCat||0)&&state.t>(state.repath||0)){
   cat.path=plan.route(last,hero.pos)
   state.repath=state.t+.35
  }
  if(dist<124)cat.path=[]
  if(cat.path.length)follow(cat,Math.min(366,dist)*dt)
  gait(cat,last,11)
 }
}
// Match the camera to the playable part of the painting. Portrait follows the walker.
function camera(){
 const w=world.clientWidth,h=world.clientHeight
 const dpx=Math.min(devicePixelRatio||1,1.7)
 if(world.width!==Math.round(w*dpx)||world.height!==Math.round(h*dpx)){
  world.width=Math.round(w*dpx);world.height=Math.round(h*dpx)
 }
 const z=Math.max(w/W,h/H),portrait=w<h
 const ww=w/z,hh=h/z
 const [x,y]=hero.pos
 const left=clamp(x-ww*.50,0,Math.max(0,W-ww))
 const crop=Math.max(0,H-hh)
 const top=clamp(crop*.39+(y-475)*.27,0,crop)
 return {w,h,dpx,z,left,top,portrait,screen:([u,v])=>[(u-left)*z,(v-top)*z]}
}
function targetUI(){
 near=pick()
 const petting=near===-1&&cat&&distance(hero.pos,cat.pos)<112
 const key=[id,step,near,!!petting,!!action,job?.type].join('.')
 if(key!==paintKey){
  paintKey=key
  const doing=action||job
  const what=doing?'':near===0&&step>0?'看菜篮':near>=0?near===1&&step!==1?'聊一聊':s.verbs[near]:petting?'摸花卷':''
  $('near').innerHTML=what?'<kbd>E</kbd>'+what:''
  $('use').innerHTML=icon(near===1?'chat':petting?'heart':near===2?'info':'leaf')+'<span>'+(what||'互动')+'</span>'
  $('use').classList.toggle('enabled',!!what)
  $('target').innerHTML=step<2?'<span class="emblem">'+icon(step===0?'leaf':'chat')+'</span>'+s.verbs[step]+'<span class="orient"></span>':''
 }
 const node=$('target')
 node.hidden=!!(step===2||action||job)
 if(node.hidden)return
 let [x,y]=cam.screen(map.stops[step].pin)
 const side=node.offsetWidth/2+9
 const bound=cam.w<740&&cam.h>535?158:84
 const u=clamp(x,side,cam.w-side)
 const topGap=cam.h<510?52:bound
 let v=clamp(y-7,topGap,cam.h-90)
 for(const widget of [$('task'),document.querySelector('aside')]){
  if(u+side>=widget.offsetLeft&&u-side<widget.offsetLeft+widget.offsetWidth&&v-45<widget.offsetHeight+widget.offsetTop){
    v=widget.offsetTop+widget.offsetHeight+53
  }
 }
 const edge=Math.abs(x-u)>20||Math.abs(y-v)>28
 node.classList.toggle('edge',edge)
 const label=edge?['→','↘','↓','↙','←','↖','↑','↗'][(Math.round(Math.atan2(y-v,x-u)*4/Math.PI)+8)%8]:''
 const orient=node.querySelector('.orient')
 if(orient.textContent!==label)orient.textContent=label
 node.style.left=Math.round(u)+'px';node.style.top=Math.round(v)+'px'
}
function crate(x,y){
 ctx.save();ctx.translate(x,y)
 ctx.lineWidth=1.5;ctx.strokeStyle='#373f48'
 ctx.beginPath();ctx.ellipse(1,0,56,10,0,0,Math.PI*2);ctx.fillStyle='#39363d5c';ctx.fill()
 ctx.fillStyle='#495d71';ctx.fillRect(-46,-57,92,27)
 for(let i=0;i<11;i++){
  const v=i*3.78
  ctx.beginPath();ctx.ellipse(-36+i*7,-63+Math.cos(v)*5,8,17,Math.sin(v),0,2*Math.PI)
  ctx.fillStyle=['#546c4f','#738c62','#9daa75'][i%3];ctx.fill();ctx.stroke()
 }
 ctx.fillStyle='#5d7587';ctx.fillRect(-47,-46,94,44);ctx.strokeRect(-47,-46,94,44)
 ctx.fillStyle='#374c5d'
 for(let i=0;i<9;i++)ctx.fillRect(-38+i*9,-31,4,20)
 ctx.fillRect(-48,-45,96,4)
 ctx.restore()
}
function spark(x,y,sz,t){
 ctx.save();ctx.translate(x,y+Math.sin(3*t)*3);ctx.scale(sz,sz)
 ctx.beginPath();ctx.moveTo(0,-1.25)
 for(let i=0;i<4;i++){ctx.quadraticCurveTo(0,0,1.25,0);ctx.rotate(Math.PI/2)}
 ctx.fillStyle='#fff7c6';ctx.fill();ctx.lineWidth=.10;ctx.strokeStyle='#af7335';ctx.stroke()
 ctx.restore()
}
function render(){
 cam=camera()
 const {dpx,z,left,top}=cam
 const t=reduced?0:state.t
 ctx.setTransform(z*dpx,0,0,z*dpx,-left*z*dpx,-top*z*dpx)
 ctx.imageSmoothingEnabled=id!=='B'
 ctx.drawImage(photos[id],0,0,W,H)
 if(!reduced)atmosphere(ctx,id,t,step,'back')
 if(id==='E'&&step===0&&(!action||action.t<.32))crate(836,427)
 const end=hero.path.at(-1)
 if(end){
  ctx.beginPath();ctx.ellipse(...end,21+Math.sin(t*6)*3,9,0,0,Math.PI*2)
  ctx.strokeStyle='#543e22a6';ctx.lineWidth=5;ctx.stroke()
  ctx.strokeStyle='#fff4ce';ctx.lineWidth=3;ctx.stroke()
 }
 if(!photo){
  const p=map.stops[2].pin
  spark(p[0],p[1]+8,8,t)
  if(step===0&&id!=='F')spark(...map.stops[1].pin,7,t)
 }
 const act=action?Math.sin(Math.PI*action.t/.66):0
 const carry=action?(action.type===0?action.t>.315:action.t<.315):step===1
 const paintCat=()=>drawCat(ctx,{style:id,x:cat.pos[0],y:cat.pos[1],height:map.height*.33,dir:cat.dir,phase:cat.phase,time:t})
 if(cat&&cat.pos[1]<hero.pos[1])paintCat()
 drawActor(ctx,{style:id,x:hero.pos[0],y:hero.pos[1],height:map.height,dir:hero.dir,phase:hero.phase,time:t,carry,action:act})
 if(cat&&cat.pos[1]>=hero.pos[1])paintCat()
 if(!reduced)atmosphere(ctx,id,t,step,'front')
 if(!reduced&&action&&action.t>.3){
  const m=(action.t-.3)/.36
  for(let i=0;i<5;i++)spark(hero.pos[0]+Math.cos(3*i)*m*69,hero.pos[1]-84-90*m+i*10,7*(1-m),t)
 }
 if(!photo)targetUI()
}
function loop(t){
 const delta=Math.min(.05,(t-ms)/1000)
 if(!ms||t-ms>=15){
  ms=t
  if(!isOpen()&&world.clientWidth>0&&world.clientHeight>0){
   tick(delta);render()
  }
 }
 requestAnimationFrame(loop)
}
function toggleClean(){
 photo=!photo;$('tools').hidden=photo;$('restore').hidden=!photo;clearMotion()
}
$('restore').onclick=toggleClean
$('clean').onclick=toggleClean
$('task').onclick=()=>{if(step===2)switchTo(nextId());else approach(step,false)}
$('target').onclick=()=>approach(step)
$('near').onclick=$('use').onclick=interact
$('dismiss').onclick=close
$('help').onclick=help
$('audio').onclick=()=>{muted=!muted;mix();if(!muted)sound.fx('confirm')}
$('heart').onclick=()=>{
 if(favorites.has(id)){favorites.delete(id);sound.fx('tap')}else{favorites.add(id);sound.fx('heart')}
 refreshFav()
 let saved=true
 try{localStorage.setItem('liuxi-demo-faves',JSON.stringify([...favorites]))}catch{saved=false}
 tell((favorites.size?'喜欢的画风　'+ids.filter(k=>favorites.has(k)).map(k=>k+' '+scenes[k].name).join('、'):'已取消喜欢')+(saved?'':'（仅本次）'))
}
window.addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey||!id)return
 const k=e.key.toLowerCase()
 if(paper.open)return
 const moves=['arrowup','arrowleft','arrowright','arrowdown','a','s','w','d','shift']
 if(moves.includes(k)){keys.add(k);e.preventDefault();return}
 if(e.repeat)return
 if(/^[1-7]$/.test(k))switchTo(ids[Number(k)-1])
 if(k==='e'||k===' '){e.preventDefault();interact()}
 if(k==='h'||(k==='escape'&&photo))toggleClean()
 else if(k==='?'||k==='escape')help()
})
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()))
window.addEventListener('blur',clearMotion)
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearMotion()})
window.addEventListener('hashchange',()=>{const k=location.hash.slice(1).toUpperCase();if(ids.includes(k))switchTo(k)})
function stick(x,y,max){
 const mag=Math.max(max,Math.hypot(x,y));joy=[x/mag,y/mag]
}
const pad=$('pad')
function moveStick(e){
 if(pressed!==e.pointerId)return
 const b=pad.getBoundingClientRect()
 stick(e.clientX-b.left-b.width/2,e.clientY-b.top-b.height/2,b.width*.31)
 pad.firstElementChild.style.transform='translate('+(joy[0]*b.width*.27)+'px,'+(joy[1]*b.height*.27)+'px)'
}
pad.onpointerdown=e=>{
 if(isOpen())return
 clearMotion();pressed=e.pointerId;pad.setPointerCapture(pressed);moveStick(e)
}
pad.onpointermove=moveStick
pad.onlostpointercapture=pad.onpointercancel=pad.onpointerup=e=>{if(e.pointerId===pressed)clearMotion()}
world.onpointerdown=e=>{
 if(isOpen()||drag||pressed!==null||action||e.button!==0)return
 const box=world.getBoundingClientRect()
 world.setPointerCapture(e.pointerId)
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,p:[cam.left+(e.clientX-box.left)/cam.z,cam.top+(e.clientY-box.top)/cam.z],moved:false}
}
world.onpointermove=e=>{
 if(e.pointerId!==drag?.id)return
 const x=e.clientX-drag.x,y=e.clientY-drag.y
 if(Math.hypot(x,y)>8||drag.moved){drag.moved=true;stick(x,y,45)}
}
world.onpointerup=e=>{
 if(drag?.id!==e.pointerId)return
 const d=drag;drag=null;joy=[0,0]
 if(!d.moved)pointTo(d.p)
}
world.onpointercancel=world.onlostpointercapture=e=>{if(e.pointerId===drag?.id)clearMotion()}
world.oncontextmenu=e=>e.preventDefault()
buildTabs()
switchTo(ids.find(k=>k===location.hash.slice(1).toUpperCase())||'A')
requestAnimationFrame(loop)

