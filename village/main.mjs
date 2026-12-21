import {source,load,art} from './assets.mjs'
import {icon} from '../icons.mjs'
import {sound} from '../sound.mjs'
import {createControls} from './controls.mjs'
import {playAction} from './actions.mjs'
import {world,nameOf} from './world.mjs'
import {saveKey,locations} from './data.mjs'
import {restore,newGame,act,advance,currentLine,doWork,sleep,useItem,block,tick,clock,ready} from './state.mjs'
import {round,goal,dialogueHTML,panel} from './paper.mjs'
import {dateOf,rememberPhoto} from './life.mjs'
import {createHud,helpPage,shortcuts,obstacles} from './hud.mjs'
import {lifePage} from './life-pages.mjs'
import {openCamera} from './camera.mjs'
import {createPack} from './pack.mjs'
import {mountKitchen} from './kitchen.mjs'
import {available} from './recipes.mjs'
import {prepare as cookDish,serve,eat} from './dinner.mjs'
import {finishObject,adjustLamp,evening,bus,meetAtDusk} from './trip.mjs'
import {nextHop,onBus,pointArea} from './town-walk.mjs'
import {drawDesk} from './trip-object-art.mjs'
import {drawBowl} from './kitchen-art.mjs'
import {mountTripObject} from './trip-objects.mjs'
import {ledgerHTML,lightHTML} from './trip-pages.mjs'
import {createGM,gmKey} from './gm.mjs'
// 共享的旧版绘制模块以项目根目录为基准，开发入口位于 village 子目录。
globalThis.ART??=Object.fromEntries(art.map(name=>[name,source(name)]))
const lifeModes=['calendar','profile','social','business','journal','news']
const $=id=>document.getElementById(id)
const canvas=$('game'),front=$('front'),hud=$('hud'),talk=$('talk'),sheet=$('overlay'),marks=$('marks')
let pack=null,kitchenSource=null
let disposeObject=null
let s,saveData,pending,mode='',selected='',busy=false,loaded=false,run=false,noticeTimeout,warning=false
let lastSave=0,nextGoal,actionText='',deferUntil=0,returning=''
const bar=createHud()
let gmActive=false,gmFrozen=false,gmSave=''
const gm=createGM({
  apply(state,frozen){
    gmActive=true;gmFrozen=frozen
    begin(state)
  },
  leave(){
    gmActive=gmFrozen=false
    const normal=saveData&&restore(saveData)
    if(normal)begin(normal)
    else title()
  }
})
const paused=()=>!s||!!(s.talk||mode||busy||gm.opened||deferUntil>performance.now())
const scene=world(canvas,marks,{act:perform,toast})
const controls=createControls({
  gm:openGM,
  canvas,paused,tap:e=>{returning='';scene.tap(e)},interrupt:()=>{returning='';scene.stop()},interact:()=>{returning='';scene.interact()},bike,home:()=>{persist();title()},
  settings(p){
    sound.configure(p.muted?{music:0,effects:0}:p)
    document.body.classList.toggle('reduced',p.reduced)
    $('titleTools').innerHTML=round('audio',p.muted?'开启声音':'静音',p.muted?'mute':'music')+round('settings','设置')
    scene.reflow()
  },
  obstacles
})
for(const name of ['cover','props','satchel','goods1','goods2','goods3','goods4','castFaces']){
  document.body.style.setProperty('--'+name,'url("'+source(name)+'")')
}
$('logo').src=source('logo')
$('cover').style.backgroundImage='url("'+source('cover')+'")'
$('petals').innerHTML=Array.from({length:22},(_,i)=>`<i style="left:${(i*37)%130}%;animation-delay:-${i*1.37}s;animation-duration:${11+i%8}s;opacity:${.46+i%4/8}"></i>`).join('')
function toast(message,delay=2350){
  if(!message)return
  const bar=$('notice')
  bar.hidden=false;bar.textContent=message
  clearTimeout(noticeTimeout);noticeTimeout=setTimeout(()=>bar.hidden=true,delay)
}
function persist(){
  if(!s)return
  const data=JSON.stringify(s)
  if(gmActive)gmSave=data
  else saveData=data
  lastSave=performance.now()
  try{localStorage.setItem(gmActive?gmKey:saveKey,data)}
  catch{if(!warning){warning=true;toast('此浏览器无法保存，请从地图导出存档。',5500)}}
}
function openGM(){
  if(!loaded)return toast('画卷还在加载，请稍后再试。')
  if(mode||busy||gm.opened||controls.opened)return
  returning='';scene.stop();controls.clear()
  persist()
  gm.open(s||restore(saveData)||newGame(),gmActive,gmFrozen,!gmActive&&restore(gmSave))
}
function fileSave(){
  const data=s?JSON.stringify(s):saveData
  if(!data)return
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}))
  a.download=(gmActive?'归乡·GM-第':'归乡·回村篇-第')+JSON.parse(data).day+'天.json'
  document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
$('file').onchange=async e=>{
  const file=e.target.files[0]
  e.target.value=''
  if(!file)return
  try{pending=file.size<=200000&&restore(await file.text())}catch{pending=null}
  if(!pending)return toast('这份存档不完整，或属于其他版本。')
  if(saveData)open('import')
  else begin(pending)
}
function title(){
  gmActive=gmFrozen=false
  scene.stop();s=null;busy=false;mode='';run=false
  controls.update({visible:false});sheet.hidden=talk.hidden=hud.hidden=marks.hidden=true
  front.hidden=false
  sound.scene('标题','晴',false,false)
  if(!loaded)return
  const save=saveData&&restore(saveData)
  $('titleButtons').innerHTML=save?
    `<button class="main" data-do="continue">继续生活 ${icon('arrow')}</button><button class="sub" data-do="restart">重新开始</button>`:
    `<button class="main" data-do="start">踏上归途 ${icon('arrow')}</button>`
  $('ticketHead').innerHTML=save?`<span>第 ${save.day} 天 · ${clock(save)}</span><span class="track">·······</span><span>${locations[save.zone]}</span>`:'<span>始发 · 城里</span><span class="track">·········</span><span>终到 · 柳溪村</span>'
  $('foot').innerHTML=`<button data-do="read">${icon('up')}读入存档</button>`+(save?`<button data-do="save">${icon('down')}导出存档</button>`:'')
}
async function prepare(){
  let broken=false
  try{
    await load((n,total)=>{if(!broken)$('titleButtons').textContent='正在铺开画卷　'+Math.floor(n/total*100)+'%'})
    loaded=true
    try{const old=localStorage.getItem(saveKey);if(restore(old))saveData=old}catch{}
    try{gmSave=localStorage.getItem(gmKey)||''}catch{}
    title()
  }catch(e){
    broken=true
    $('titleButtons').innerHTML=`<p>画卷 ${e.message} 未能打开</p><button class="main" data-do="retry">重新加载</button>`
  }
}
function begin(state){
  if(!state||!loaded)return
  s=state;mode='';sheet.hidden=true;front.hidden=true
  scene.reset(s)
  returning='';bar.toggle(false);deferUntil=0;run=false;busy=false
  sound.fx('story')
  if(s.trip.pending)return open('trip',s.trip.pending)
  evening(s)
  refresh()
}
function bike(){
  if(paused())return
  if(s.phase!=='free')return toast('学完种地就能骑车了。')
  if(s.zone==='room')return toast('到外面再骑车吧。')
  scene.p.ride=!scene.p.ride
  toast(scene.p.ride?'骑上自行车':'下车步行',1250)
  sound.fx('coin')
}
function date(){bar.update(s,run,scene.p.ride,gmActive?(gmFrozen?'GM Ⅱ':'GM'):'')}
function updateActions(){
  const near=scene.closest(),button=$('interact'),text=nameOf(s,near)
  const mobile=controls.mobile,canBike=s.phase==='free'&&s.zone!=='room'
  const label=near.startsWith('wood')||near==='vine'?'拾取':near==='chief'||near==='teacher'?'交谈':text
  controls.update({visible:!paused(),action:label,canBike,riding:scene.p.ride})
  if(actionText!==text){
    actionText=text
    button.innerHTML='<kbd>E</kbd> '+(near.startsWith('go-')&&near!=='go-room'&&s.zone!=='room'?'前往':'')+text
  }
  button.hidden=mobile||!near
  $('pc').hidden=mobile||innerHeight<490
  bar.direct(s,scene.p,nextGoal,mobile)
}
function refresh(save=true){
  if(!s)return
  if(save)persist()
  const playing=!(s.talk||mode||busy)
  const physical=['bag','seeds','kitchen','eat'].includes(mode)
  hud.hidden=marks.hidden=!playing&&!physical
  hud.inert=marks.inert=!playing
  if(!playing){scene.stop();controls.clear()}
  controls.update({visible:playing})
  date()
  talk.hidden=!s.talk||busy||performance.now()<deferUntil
  if(s.talk&&!busy)talk.innerHTML=dialogueHTML(s,controls.mobile)+(gmActive?'<button data-do="gm" class="gm-tag" aria-label="GM 调试">GM</button>':'')
  else if(!s.talk)talk.innerHTML=''
  if(!playing)return
  nextGoal=goal(s)
  $('packet').hidden=!(s.phase==='free'&&s.zone==='farm')
  $('packet').innerHTML=icon('leaf')+s.seed+'籽 ×'+s.seeds[s.seed]
  updateActions()
  controls.layout()
  scene.reflow()
}
function step(choice){
  if(!s?.talk||busy||talk.hidden)return
  if(currentLine(s)[2]&&choice===undefined)return
  const before=s.zone,day=s.day
  const message=advance(s,choice)
  if(before!==s.zone||day!==s.day){
    scene.reset(s);controls.clear()
    if(before!==s.zone)rideTransition()
  }
  sound.fx(s.talk?'letter':'success')
  if(message?.open)return open(message.open,message.key)
  refresh()
  if(message)toast(message,3200)
}
function rideTransition(){
  sound.fx('story')
  if(!controls.prefs.reduced)canvas.animate([{opacity:.2,filter:'sepia(.65)'},{opacity:1,filter:'none'}],{duration:700})
}
function nearPlot(){
  const id=s?.zone==='farm'&&scene.closest()
  return id&&id.startsWith('plot')?Number(id.slice(4)):-1
}
function showPanel(){
  sheet.hidden=false
  if(mode==='trip'){
    if(selected==='ledger'){
      sheet.innerHTML=ledgerHTML(s)
      sheet.querySelector('[data-do=match]').focus({preventScroll:true})
    }else disposeObject=mountTripObject(sheet,selected,s,{done:submitObject,close:back,reduced:controls.prefs.reduced})
    return
  }
  if(mode==='light'){
    sheet.innerHTML=lightHTML(s)
    drawDesk(sheet.querySelector('canvas').getContext('2d'),s.trip)
    sheet.querySelector('.drawlamp').focus({preventScroll:true})
    return
  }
  if(mode==='invite'){
    sheet.innerHTML=`<article class="trip-light" aria-label="南瓜粥之约"><button class="round" data-do="close" aria-label="待会儿再来">${icon('close')}</button>
      <button class="drawlamp" data-do="meet"><canvas width="800" height="480"></canvas><span>等到傍晚，和许老师喝粥</span></button>
      <p>也可以先去忙别的，今晚再回来。</p></article>`
    drawBowl(sheet.querySelector('canvas').getContext('2d'),'南瓜',400,245,455,420)
    sheet.querySelector('[data-do=meet]').focus({preventScroll:true})
    return
  }
  if(mode==='bag'||mode==='seeds')return pack.mount(sheet)
  if(mode==='kitchen')return mountKitchen(sheet,s,selected)
  if(mode==='eat')return serve(sheet,selected)
  sheet.innerHTML=lifeModes.includes(mode)?lifePage(s,mode,selected,{date:dateOf(s),goal:goal(s)}):
    mode==='help'?helpPage():panel(s,mode,selected)
  const preferred=selected&&['gift','crate'].includes(mode)&&[...sheet.querySelectorAll('.goods')].find(b=>b.dataset.key===selected)
  if(preferred)preferred.classList.add('pickedGoods')
  ;(preferred||sheet.querySelector('.round'))?.focus({preventScroll:true})
}
function open(type,key='',previous=null){
  returning='';mode=type;selected=key
  if(type==='bag'||type==='seeds')pack=previous||createPack(s,{nearPlot:nearPlot(),ride:scene.p.ride,openSeeds:type==='seeds'})
  if(type==='kitchen')kitchenSource=previous
  if(type==='news')s.readDay=s.day
  $('notice').hidden=true
  sound.fx('letter')
  refresh()
  showPanel()
}
function close(){
  disposeObject?.();disposeObject=null
  if(mode==='trip'&&s?.trip.pending){s.trip.pending='';persist()}
  mode='';sheet.hidden=true;sheet.innerHTML='';pack=kitchenSource=null
  refresh(false)
}
function submitObject(value){
  if(mode!=='trip'||!finishObject(s,selected,value))return
  sound.fx('success')
  persist();close()
}
function back(){
  if(mode==='eat')return open('kitchen',selected,kitchenSource)
  if(mode==='kitchen'&&kitchenSource)return open('bag','',kitchenSource)
  if((mode==='bag'||mode==='seeds')&&pack.back())return
  close()
}
function startDish(id){
  if(mode!=='kitchen'||available(s,id))return
  selected=id;busy=true;sheet.hidden=true;refresh()
  cookDish(id,controls.prefs.reduced,ok=>{
    busy=false
    open(ok?'eat':'kitchen',id,kitchenSource)
    if(ok)sound.fx('success')
  })
}
function eatDish(){
  if(mode!=='eat')return
  const message=eat(s,selected)
  if(!message)return back()
  sound.fx('heart');persist();close()
  if(typeof message==='string')toast(message,3200)
}
function bringItem(action,key){
  const [zone,object]=action==='pack-cook'?['room','stove']:action==='pack-gift'?['center','teacher']:['farm','crate']
  const item={zone,object,key,from:object==='stove'?pack:null}
  close()
  walkWithItem(item)
}
function walkWithItem(item){
  if(s.talk)return
  if(item.zone!==s.zone){
    const message=block(s,item.zone)
    if(message)return toast(message)
  }
  returning=item
  scene.walk(item.zone===s.zone?item.object:'go-'+hop(item.zone))
}
function minigame(kind){
  busy=true;refresh()
  playAction(kind,{
    reduced:controls.prefs.reduced,
    finish(){busy=false;doWork(s,kind);scene.reset(s);refresh()},
    cancel(){busy=false;refresh(false)}
  })
}
function photograph(){
  if(mode)close()
  returning='';busy=true;refresh()
  scene.draw(performance.now()/1000,0,controls.prefs.reduced,controls.mobile)
  openCamera(canvas,s,{onPhoto:()=>{rememberPhoto(s);persist()},close:()=>{busy=false;refresh(false)}})
}
function goBack(action){
  if(mode)close()
  if(action==='sleep'&&!['sleep','free'].includes(s.phase)){
    const text=s.phase==='dinner'?'先到灶台做顿饭，再上床吧。':s.day===1?'先修缮房屋吧。':'先跟村长学完种地吧。'
    return toast(text)
  }
  if(s.zone==='room'&&action==='home')return toast('已经到家了。')
  returning=action
  if(s.zone==='home'&&s.day===1){
    returning=''
    if(s.phase==='door')scene.walk('chief')
    else if(ready(s))scene.walk('go-room')
    else toast('已经在老屋门前了。')
  }else scene.walk(s.zone==='room'?'bed':'go-'+hop('room'))
}
function perform(id){
  if(paused())return
  const before=s.zone,ride=scene.p.ride,continuation=returning
  returning=''
  const result=act(s,id)
  if(result.open){
    if(result.open==='repair')return minigame('repair')
    const carried=continuation?.object===id?continuation:null
    if(id==='stove')return open('kitchen',carried?.key,carried?.from)
    return open(result.open,result.key||carried?.key)
  }
  if(result.sound)sound.fx(result.sound)
  if(result.message)toast(result.message)
  if(result.animation){
    scene.animate(result.animation,result.crop)
    if(!controls.prefs.reduced){
      deferUntil=performance.now()+520
      if(s.talk)setTimeout(()=>{if(s?.talk&&!busy)talk.hidden=false},530)
    }
  }
  if(s.zone!==before||result.sound==='sleep'){
    controls.clear()
    scene.reset(s,ride)
    if(onBus(before,s.zone))rideTransition()
    else if(!controls.prefs.reduced)canvas.animate([{opacity:.3},{opacity:1}],{duration:380})
  }
  if(s.talk&&['teacher','door','morning','field'].includes(s.talk)){
    scene.p.dir=s.dir=['teacher','door'].includes(s.talk)?'right':'left'
  }
  refresh()
  if(continuation&&before!==s.zone&&!s.talk){
    if(typeof continuation==='object')return walkWithItem(continuation)
    if(continuation.startsWith('map-')){
      const to=continuation.slice(4)
      if(s.zone!==to)route(to)
    }else if(continuation==='sleep'||s.zone!=='room'&&s.day>1)goBack(continuation)
  }
}
// 进出镇子一定经过村西车站。村内各条支路在老屋前相接。
function hop(zone){
  return nextHop(s.zone,zone)
}
function route(zone){
  if(zone===s.zone||s.zone==='room'&&zone==='home')return close()
  if(s.zone==='room'&&s.day===1)return toast('今晚就待在屋里吧。')
  const message=block(s,zone)
  if(message)return toast(message)
  close()
  const next=hop(zone)
  if(next!==zone)returning='map-'+zone
  scene.walk('go-'+next)
}
function yes(){
  if(mode==='restart')return begin(newGame())
  if(mode==='import')return begin(pending)
  if(mode==='sleep'){
    const message=sleep(s)
    sound.fx('sleep');scene.reset(s);persist();close();toast(message,3700)
  }
}
function dispatch(key,value){
  if(!s&&!['start','continue','retry','read','save','yes','settings','audio','restart','close'].includes(key))return
  if(s&&lifeModes.includes(key))return open(key)
  switch(key){
    case 'pin':
      bar.toggle(!$('guide').hidden);controls.layout();scene.reflow()
      return
    case 'detail':{
      const top=sheet.firstElementChild.scrollTop
      selected=value;showPanel();sheet.firstElementChild.scrollTop=top
      return sound.fx('letter')
    }
    case 'meters':return open('profile')
    case 'audio':return controls.toggleMute()
    case 'fair':return open('news')
    case 'leisure':return photograph()
    case 'home':case 'sleep':return goBack(key)
    case 'help':return open('help')
    case 'start':return begin(newGame())
    case 'continue':return begin(restore(saveData))
    case 'retry':return prepare()
    case 'read':return $('file').click()
    case 'save':return fileSave()
    case 'yes':return yes()
    case 'answer':return step(Number(value))
    case 'settings':scene.stop();return controls.open(!!s)
    case 'gm':return openGM()
    case 'bag':case 'map':case 'seeds':case 'restart':return open(key)
    case 'close':return back()
    case 'match':return submitObject()
    case 'meet':
      if(mode==='invite'&&meetAtDusk(s)){persist();close();sound.fx('heart')}
      return
    case 'light':{
      const message=adjustLamp(s,value)
      if(message){sound.fx('tap');persist();showPanel();toast(message)}
      return
    }
    case 'area':
      selected=value;showPanel();sound.fx('tap')
      sheet.querySelector('.lx-stops button')?.focus({preventScroll:true})
      return
    case 'local':close();return walkWithItem({zone:pointArea(value),object:value})
    case 'pack-lamp':close();return walkWithItem({zone:'room',object:'lamp'})
    case 'prepare':return startDish(value)
    case 'eat':return eatDish()
    case 'pack-bike':close();return bike()
    case 'pack-cook':case 'pack-crate':case 'pack-gift':return bringItem(key,value)
    case 'guide':
      returning='';bar.toggle(false);controls.layout();scene.reflow()
      if(mode)close()
      if(!paused()&&nextGoal.target)return walkWithItem({zone:nextGoal.zone,object:nextGoal.target})
      if(!paused())scene.walk(nextGoal.id)
      return
    case 'route':return route(value)
    case 'interact':return scene.interact()
    case 'chat':s.talk='chat';s.line=0;persist();return close()
    case 'seed':case 'gift':case 'pack':case 'unpack':case 'stake':{
      const message=useItem(s,key,value,nearPlot())
      if(!message)return
      sound.fx(key==='gift'?'heart':'letter')
      persist()
      if(mode==='crate')showPanel()
      else close()
      toast(message,1500)
    }
  }
}
document.addEventListener('pointerdown',()=>sound.unlock(),true)
document.addEventListener('click',e=>{
  if(busy||controls.opened||gm.opened)return
  const btn=e.target.closest('[data-do]'),point=e.target.closest('[data-point]')
  if(btn){returning='';btn.blur();dispatch(btn.dataset.do,btn.dataset.key)}
  else if(point&&!paused()){returning='';scene.walk(point.dataset.point)}
  else if(e.target===sheet)back()
  else if(!talk.hidden&&talk.contains(e.target))step()
})
const directions=['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright']
addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||busy||controls.opened||gm.opened)return
  const key=e.key.toLowerCase(),ok=[' ','enter','e'].includes(key)
  if(key==='f8'&&!e.repeat&&!mode){e.preventDefault();return openGM()}
  sound.unlock()
  if(mode){
    if(e.repeat)return
    if(mode==='trip'&&selected!=='ledger')return
    if(mode==='trip'&&key==='e')return submitObject()
    if(mode==='invite'&&key==='e')return dispatch('meet')
    if(mode==='light'&&key==='e')return dispatch('light','switch')
    if(key==='escape')return back()
    if(shortcuts[key]===mode||key==='q'&&mode==='seeds')return close()
    if(key==='e'&&mode==='sleep')return yes()
    if(key==='e'&&mode==='eat')return eatDish()
    if(key==='e'&&mode==='kitchen')return sheet.querySelector('[data-do=prepare]:enabled')?.click()
    return
  }
  if(e.target.tagName==='BUTTON'&&['enter',' '].includes(key))return
  if(e.repeat&&ok){e.preventDefault();return}
  if(!s){
    if(ok&&loaded){e.preventDefault();dispatch(saveData?'continue':'start')}
    return
  }
  if(s.talk){
    if(ok){e.preventDefault();step()}
    if(currentLine(s)?.[2]&&['1','2'].includes(key))step(Number(key)-1)
    return
  }
  if(paused())return
  if(directions.includes(key)){returning='';e.preventDefault();scene.keys.add(key);return}
  if(e.repeat)return
  if(ok){returning='';e.preventDefault();scene.interact()}
  else if(key==='shift'){run=!run;toast(run?'切换为奔跑':'切换为步行',900)}
  else if(key==='escape')dispatch('settings')
  else if(key==='b')bike()
  else if(shortcuts[key])dispatch(shortcuts[key])
  else if(key==='q'&&!$('packet').hidden)open('seeds')
})
addEventListener('keyup',e=>scene.keys.delete(e.key.toLowerCase()))
addEventListener('blur',()=>{scene.stop();persist()})
addEventListener('pagehide',persist)
document.addEventListener('visibilitychange',()=>{if(document.hidden){scene.stop();persist()}})
let previous=0
function frame(now){
  const dt=Math.min(.06,(now-previous)/1000)
  if(dt<(controls.mobile||s?.talk||mode?1/34:1/70)){requestAnimationFrame(frame);return}
  previous=now
  if(s){
    if(!paused()&&!controls.opened){
      const was=s.minute,night=s.night
      if(!gmFrozen)tick(s,dt)
      if(s.talk)refresh()
      else{
        if(night!==s.night||was<=bus.lastOut&&s.minute>bus.lastOut||was<bus.warn&&s.minute>=bus.warn)refresh()
        scene.move(dt,controls.vector,run)
      }
      if(!paused()){date();updateActions()}
      if(now-lastSave>3000)persist()
    }
    if(!busy)scene.draw(now/1000,dt,controls.prefs.reduced,controls.mobile,nextGoal?.id)
  }
  requestAnimationFrame(frame)
}
title()
prepare()
requestAnimationFrame(frame)
