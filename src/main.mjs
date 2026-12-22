import {feedback} from './data/feedback.mjs'
import {source,load,art} from './render/assets.mjs'
import {castTiming} from './data/animation.mjs'
import {icon} from './shared/icons.mjs'
import {sound} from './audio/sound.mjs'
import {createControls} from './input/controls.mjs'
import {playAction} from './ui/actions.mjs'
import {world,nameOf} from './world/world.mjs'
import {saveKey,locations,crops} from './data/data.mjs'
import {farmRule,pumpkin} from './data/catalog.mjs'
import {chat,dismissTrip,eat,faceSpeaker,readNews} from './core/commands.mjs'
import {createSlots} from './platform/web-save.mjs'
import {mountNoodle} from './ui/noodle.mjs'
import {ct} from './data/career.mjs'
import {beginCareer,approachNoodles} from './systems/career/introductions.mjs'
import {mountCareerBook} from './ui/career-book.mjs'
import {enterRoom} from './ui/workroom.mjs'
import {mountLease} from './ui/lease.mjs'
import {mountSeedShop} from './ui/seed-shop.mjs'
import {rest,eatCarried,stateHint,shareLunch,joinFair,foragePoint} from './systems/life/diet.mjs'
import {cookMeal} from './systems/inventory/inventory.mjs'
import {restore,newGame,act,advance,currentLine,doWork,sleep,useItem,block,tick,clock,ready} from './core/state.mjs'
import {round,goal,dialogueHTML,panel} from './ui/paper.mjs'
import {dateOf,rememberPhoto} from './systems/life/life.mjs'
import {createHud,helpPage,shortcuts,obstacles} from './ui/hud.mjs'
import {lifePage} from './ui/life-pages.mjs'
import {openCamera} from './ui/camera.mjs'
import {createPack} from './ui/pack.mjs'
import {mountKitchen} from './ui/kitchen.mjs'
import {mountFreeCook} from './ui/free-cook/index.mjs'
import {available,practiced} from './systems/cooking/recipes.mjs'
import {prepare as cookDish,serve} from './ui/dinner.mjs'
import {finishObject,adjustLamp,evening,bus,meetAtDusk} from './systems/travel/trip.mjs'
import {nextHop,onBus,pointArea} from './systems/travel/town-walk.mjs'
import {drawDesk} from './render/trip-object-art.mjs'
import {drawBowl} from './render/kitchen-art.mjs'
import {mountTripObject} from './ui/trip-objects.mjs'
import {ledgerHTML,lightHTML} from './ui/trip-pages.mjs'
import {createGM,gmKey} from './debug/gm.mjs'
// 开发模式引用图集，离线包已经注入相同名称的内嵌图像。
globalThis.ART??=Object.fromEntries(art.map(name=>[name,source(name)]))
const lifeModes=['calendar','profile','social','business','journal','news']
const $=id=>document.getElementById(id)
const canvas=$('game'),front=$('front'),hud=$('hud'),talk=$('talk'),sheet=$('overlay'),marks=$('marks')
let pack=null,kitchenSource=null
let disposeObject=null
const slots=createSlots(saveKey,gmKey,restore)
let s,pending,mode='',selected='',busy=false,loaded=false,run=false,noticeTimeout,warning=false
let lastSave=0,nextGoal,actionText='',deferUntil=0,returning=''
const bar=createHud()
let gmActive=false,gmFrozen=false
const gm=createGM({
  apply(state,frozen){
    gmActive=true;gmFrozen=frozen
    begin(state)
  },
  leave(){
    gmActive=gmFrozen=false
    const normal=slots.read()
    if(normal)begin(normal)
    else title()
  }
})
let hall=null
const activeScene=()=>hall||scene
const stopMoving=()=>{scene.stop();hall?.stop();controls.clear()}
function interact(){
  returning=''
  if(hall)stopMoving()
  activeScene().interact()
}
const paused=()=>!s||!!(s.talk||mode||busy||gm.opened||hall?.paused()||deferUntil>performance.now())
const scene=world(canvas,marks,{act:perform,toast})
const controls=createControls({
  gm:openGM,
  canvas,paused,tap:e=>{returning='';activeScene().tap(e)},interrupt:()=>{returning='';scene.stop();hall?.stop()},
  interact,bike,home:()=>{persist();title()},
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
  lastSave=performance.now()
  if(!slots.write(s,gmActive)&&!warning){warning=true;toast(feedback('noStorage'),5500)}
}
// 堂屋接管街道的输入和常驻界面，门外坐标仍是存档和跨区导航的起点。
// 进操作台或布置时归还弹层。普通背包、地图等面板独立覆盖在堂屋上。
function attachHall(api){
  const previousMode=mode,host=api.canvas.getRootNode().host,room=$('shopScene')
  // 支持原位移动的浏览器保留焦点和已加载的 Shadow DOM 样式表。
  const moveTo=container=>{
    if(container.moveBefore)container.moveBefore(host,null)
    else container.append(host)
  }
  stopMoving()
  scene.p.ride=false
  canvas.inert=true
  hall=api
  mode=''
  moveTo(room)
  room.hidden=false
  sheet.hidden=true
  const unbind=controls.bindSurface(api.canvas)
  refresh(false)
  return ()=>{
    if(hall!==api)return
    stopMoving()
    unbind()
    hall=null
    canvas.inert=false
    mode=previousMode
    room.hidden=true
    sheet.hidden=false
    moveTo(sheet)
    refresh(false)
  }
}
function forgetHall(){
  if(!hall)return
  hall.dispose()
  sheet.replaceChildren()
}
function openGM(){
  if(!loaded)return toast(feedback('loading'))
  if(mode||busy||gm.opened||controls.opened)return
  returning='';stopMoving()
  persist()
  gm.open(s||slots.read()||newGame(),gmActive,gmFrozen,!gmActive&&slots.read(true))
}
$('file').onchange=async e=>{
  const file=e.target.files[0]
  e.target.value=''
  if(!file)return
  pending=await slots.importFile(file)
  if(!pending)return toast(feedback('badSave'))
  if(slots.hasSave)open('import')
  else begin(pending)
}
function title(){
  forgetHall()
  gmActive=gmFrozen=false
  scene.stop();s=null;busy=false;mode='';run=false
  controls.update({visible:false});sheet.hidden=talk.hidden=hud.hidden=marks.hidden=true
  front.hidden=false
  sound.scene('标题','晴',false,false)
  if(!loaded)return
  const save=slots.read()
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
    slots.load()
    title()
  }catch(e){
    broken=true
    $('titleButtons').innerHTML=`<p>画卷 ${e.message} 未能打开</p><button class="main" data-do="retry">重新加载</button>`
  }
}
function begin(state){
  if(!state||!loaded)return
  forgetHall()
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
  if(s.phase!=='free')return toast(feedback('bikeLocked'))
  if(hall||s.zone==='room')return toast(feedback('bikeOutside'))
  scene.p.ride=!scene.p.ride
  toast(scene.p.ride?feedback('mount'):feedback('dismount'),1250)
  sound.fx('coin')
}
function date(){bar.update(s,run,scene.p.ride,gmActive?(gmFrozen?'GM Ⅱ':'GM'):'',hall?.venue)}
function updateActions(){
  const near=activeScene().closest(),button=$('interact'),text=hall?near:nameOf(s,near)
  const mobile=controls.mobile,canBike=!hall&&s.phase==='free'&&s.zone!=='room'
  const label=near===foragePoint&&s.phase==='free'?text:near.startsWith('wood')||near==='vine'?'拾取':near==='chief'||near==='teacher'?'交谈':text
  controls.update({visible:!paused(),action:label,canBike,riding:scene.p.ride})
  if(actionText!==text){
    actionText=text
    button.innerHTML='<kbd>E</kbd> '+(near.startsWith('go-')&&near!=='go-room'&&s.zone!=='room'?'前往':'')+text
  }
  button.hidden=mobile||!near
  $('pc').hidden=mobile||innerHeight<490
  bar.direct(s,hall?.hero||scene.p,hall?.goal||nextGoal,mobile)
}
function refresh(save=true){
  if(!s)return
  if(save)persist()
  const playing=!(s.talk||mode||busy)
  const physical=['bag','seeds','kitchen','eat'].includes(mode)
  hud.hidden=!playing&&!physical
  marks.hidden=!!hall||hud.hidden
  $('shopScene').inert=!playing
  hud.inert=marks.inert=!playing
  if(!playing)stopMoving()
  controls.update({visible:playing})
  date()
  talk.hidden=!s.talk||busy||performance.now()<deferUntil
  if(s.talk&&!busy)talk.innerHTML=dialogueHTML(s,controls.mobile)+(gmActive?'<button data-do="gm" class="gm-tag" aria-label="GM 调试">GM</button>':'')
  else if(!s.talk)talk.innerHTML=''
  if(!playing)return
  nextGoal=goal(s)
  $('packet').hidden=!(s.phase==='free'&&s.zone==='farm')
  $('packet').innerHTML=icon('leaf')+crops[s.seed].seedName+' ×'+s.seeds[s.seed]
  updateActions()
  controls.layout()
  scene.reflow()
}
function step(choice){
  if(!s?.talk||busy||talk.hidden)return
  if(currentLine(s)[2]&&choice===undefined)return
  const before=s.zone,day=s.day,previousLine=s.talk
  const message=advance(s,choice)
  if(before!==s.zone||day!==s.day){
    scene.reset(s);controls.clear()
    if(before!==s.zone)rideTransition()
  }
  sound.fx(s.talk?'letter':'success')
  if(message?.open)return open(message.open,message.key)
  refresh()
  if(previousLine==='lit'&&!s.talk)toast([message,ct('noteReady')].filter(Boolean).join(' '),6000)
  else if(message)toast(message,3200)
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
  if(mode==='careers')return mountCareerBook(sheet,s,selected)
  const commit=message=>{persist();date();if(typeof message==='string')toast(message,2700)}
  // 试菜和营业由灶台自行处理。家里只在点「开饭」时走一次原有的单份用餐结算。
  const freeCook=options=>{
    let active=true
    function finish(serve){
      if(!active)return
      active=false
      if(serve&&mode==='kitchen'){
        const message=eat(s,options.meal)
        if(message)return finishMeal(message)
      }
      options.close()
    }
    mountFreeCook(sheet,s,{...options,attachHall,quit:close,commit,reduced:controls.prefs.reduced,close:()=>finish(false),
      done:options.mode==='meal'?()=>finish(true):undefined})
  }
  if(mode==='lease'&&!s.career.shop.opened){
    disposeObject=mountLease(sheet,s,{close,commit,enter(){
      disposeObject();disposeObject=null
      showPanel()
    }})
    return
  }
  if(['bench','lease','partner'].includes(mode))
    return enterRoom(sheet,s,{mode,close,commit,freeCook,attachHall,reduced:controls.prefs.reduced})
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
    sheet.innerHTML=`<article class="trip-light" aria-label="${pumpkin}粥之约"><button class="round" data-do="close" aria-label="待会儿再来">${icon('close')}</button>
      <button class="drawlamp" data-do="meet"><canvas width="800" height="480"></canvas><span>${feedback('waitDusk')}</span></button>
      <p>${feedback('returnTonight')}</p></article>`
    drawBowl(sheet.querySelector('canvas').getContext('2d'),'南瓜',400,245,455,420)
    sheet.querySelector('[data-do=meet]').focus({preventScroll:true})
    return
  }
  if(mode==='bag'||mode==='seeds')return pack.mount(sheet)
  if(mode==='noodle')return mountNoodle(sheet,s,{persist,close,reduced:controls.prefs.reduced})
  if(mode==='seedShop')return mountSeedShop(sheet,s,{persist,close,reduced:controls.prefs.reduced})
  if(mode==='kitchen')return mountKitchen(sheet,s,selected,freeCook)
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
  if(type==='news')readNews(s)
  $('notice').hidden=true
  sound.fx('letter')
  refresh()
  showPanel()
}
function close(){
  disposeObject?.();disposeObject=null
  if(mode==='trip'&&dismissTrip(s))persist()
  if(mode==='noodle'&&beginCareer(s,'cookChen'))persist()
  if(mode==='feast'&&(beginCareer(s,'mendAsk')||beginCareer(s,'mendReturn')))persist()
  if(mode==='seedShop'&&s.seedShop.orders===1&&sheet.querySelector('#seedShop[data-step=paid]'))toast(ct('noteSeedFirst',{cost:farmRule.stakeCost}),4300)
  mode='';sheet.hidden=true;sheet.innerHTML='';pack=kitchenSource=null
  refresh(false)
}
function submitObject(value){
  if(mode!=='trip'||!finishObject(s,selected,value))return
  sound.fx('success')
  persist();close()
}
function back(event){
  const lease=sheet.querySelector('.leaseScene')
  if(lease){
    event?.preventDefault()
    return lease.dispatchEvent(new Event('back'))
  }
  const cook=sheet.querySelector('#freeCook')
  if(cook){
    // 选料时按钮会重绘，焦点可能已回到页面。避免同一次 Esc 又关闭刚弹出的离开确认。
    event?.preventDefault()
    return cook.dispatchEvent(new Event('back'))
  }
  const station=sheet.querySelector('#craftBench [data-exit],#partnerShop [data-exit]')
  if(station)return station.click()
  const room=sheet.querySelector('#workroom')
  if(room?.shadowRoot){
    event?.preventDefault()
    return room.dispatchEvent(new Event('back'))
  }
  if(room)return room.querySelector('[data-return]').click()
  if(mode==='seedShop'&&sheet.querySelector('#seedShop[data-step=check]'))return sheet.querySelector('[data-back]').click()
  if(mode==='eat')return open('kitchen',selected,kitchenSource)
  if(mode==='kitchen'&&kitchenSource)return open('bag','',kitchenSource)
  if((mode==='bag'||mode==='seeds')&&pack.back())return
  close()
}
function finishMeal(message,fx='heart'){
  if(!message)return
  sound.fx(fx)
  if(fx==='heart'&&!s.talk&&!controls.prefs.reduced&&!scene.p.ride)scene.animate('eat')
  evening(s)
  persist();close()
  if(typeof message==='string')toast(message,3200)
}
function startDish(id,qty=0,quick=false){
  if(mode!=='kitchen'||available(s,id,qty))return
  if(quick){
    if(qty>0&&practiced(s,id))finishMeal(cookMeal(s,id,qty),'success')
    return
  }
  selected=id;busy=true;sheet.hidden=true;refresh()
  cookDish(id,controls.prefs.reduced,ok=>{
    busy=false
    if(ok&&qty>0)return finishMeal(cookMeal(s,id,qty),'success')
    open(ok?'eat':'kitchen',id,kitchenSource)
    if(ok)sound.fx('success')
  })
}
function eatDish(){
  if(mode!=='eat')return
  const message=eat(s,selected)
  if(!message)return back()
  finishMeal(message)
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
  if(hall)return hall.exit(()=>walkWithItem(item))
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
  if(!hall)scene.draw(performance.now()/1000,0,controls.prefs.reduced,controls.mobile)
  openCamera(hall?.canvas||canvas,s,{onPhoto:()=>{rememberPhoto(s);persist()},close:()=>{busy=false;refresh(false)}})
}
function goBack(action){
  if(mode)close()
  if(action==='sleep'&&!['sleep','free'].includes(s.phase)){
    const text=s.phase==='dinner'?feedback('beforeBed'):s.day===1?feedback('repairFirst'):feedback('lessonFirst')
    return toast(text)
  }
  if(s.zone==='room'&&action==='home')return toast(feedback('inside'))
  if(hall)return hall.exit(()=>goBack(action))
  returning=action
  if(s.zone==='home'&&s.day===1){
    returning=''
    if(s.phase==='door')scene.walk('chief')
    else if(ready(s))scene.walk('go-room')
    else toast(feedback('atDoor'))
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
      deferUntil=performance.now()+castTiming.inputDelay
      if(s.talk)setTimeout(()=>{if(s?.talk&&!busy)talk.hidden=false},castTiming.captionDelay)
    }
  }
  if(s.zone!==before||result.sound==='sleep'){
    controls.clear()
    scene.reset(s,ride)
    if(onBus(before,s.zone))rideTransition()
    else if(!controls.prefs.reduced)canvas.animate([{opacity:.3},{opacity:1}],{duration:380})
  }
  const direction=faceSpeaker(s)
  if(direction)scene.p.dir=direction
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
  if(hall){
    if(zone!==s.zone&&block(s,zone))return toast(block(s,zone))
    if(mode)close()
    return hall.exit(()=>route(zone))
  }
  if(zone===s.zone||s.zone==='room'&&zone==='home')return close()
  if(s.zone==='room'&&s.day===1)return toast(feedback('stay'))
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
function dispatch(key,value,qty){
  if(!s&&!['start','continue','retry','read','save','yes','settings','audio','restart','close'].includes(key))return
  if(s&&lifeModes.includes(key))return open(key)
  switch(key){
    case 'careers':return open('careers',value)
    case 'clue':{
      if(mode!=='careers'&&mode!=='bag')return
      const [zone,object,key]=value.split('/')
      if(['town','street','school'].includes(zone)&&object!=='seedShop'&&s.trip.stage!=='done')return toast(ct('noteLimit'))
      close()
      return walkWithItem({zone,object,key})
    }
    case 'readSlip':
      if(mode==='light'&&beginCareer(s,'cookHome')){persist();close()}
      return
    case 'partner':
      if(mode!=='noodle'||!s.career.invited||s.talk)return
      if(s.career.partner)return open('partner')
      if(beginCareer(s,'cookAgain')){persist();close()}
      return
    case 'pin':
      bar.toggle(!$('guide').hidden);controls.layout();scene.reflow()
      return
    case 'detail':{
      const top=sheet.firstElementChild.scrollTop
      selected=value;showPanel();sheet.firstElementChild.scrollTop=top
      return sound.fx('letter')
    }
    case 'meters':return open('profile','condition')
    case 'rest':if(mode==='profile')finishMeal(rest(s),'sleep');return
    case 'eat-food':if(mode==='bag')finishMeal(eatCarried(s,value));return
    case 'prepare-pack':case 'quick-pack':
      if(qty>0)startDish(value,qty,key==='quick-pack')
      return
    case 'audio':return controls.toggleMute()
    case 'fair':return open('news')
    case 'leisure':return photograph()
    case 'home':case 'sleep':return goBack(key)
    case 'help':return open('help')
    case 'start':return begin(newGame())
    case 'continue':return begin(slots.read())
    case 'retry':return prepare()
    case 'read':return $('file').click()
    case 'save':return slots.download(s,gmActive)
    case 'yes':return yes()
    case 'answer':return step(Number(value))
    case 'settings':stopMoving();return controls.open(!!s)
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
      if(hall&&!paused())return hall.guide()
      if(!paused()&&nextGoal.target)return walkWithItem({zone:nextGoal.zone,object:nextGoal.target})
      if(!paused())scene.walk(nextGoal.id)
      return
    case 'route':return route(value)
    case 'interact':return interact()
    case 'share-box':if(mode==='gift')finishMeal(shareLunch(s,value));return
    case 'join-fair':if(mode==='feast')finishMeal(joinFair(s));return
    case 'fair-chat':case 'chat':chat(s);persist();return close()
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
  if(btn){returning='';btn.blur();dispatch(btn.dataset.do,btn.dataset.key,Number(btn.dataset.qty))}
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
    if(key==='escape')return back(e)
    if(shortcuts[key]===mode||key==='q'&&mode==='seeds')return close()
    if(key==='e'&&mode==='sleep')return yes()
    if(key==='e'&&mode==='eat')return eatDish()
    if(key==='e'&&mode==='kitchen')return sheet.querySelector('[data-do=prepare]:enabled')?.click()
    return
  }
  if(e.target.tagName==='BUTTON'&&['enter',' '].includes(key))return
  if(e.repeat&&ok){e.preventDefault();return}
  if(!s){
    if(ok&&loaded){e.preventDefault();dispatch(slots.hasSave?'continue':'start')}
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
  if(ok){e.preventDefault();interact()}
  else if(key==='shift'){run=!run;toast(run?feedback('run'):feedback('walk'),900)}
  else if(key==='escape')dispatch('settings')
  else if(key==='b')bike()
  else if(shortcuts[key])dispatch(shortcuts[key])
  else if(key==='q'&&!$('packet').hidden)open('seeds')
})
addEventListener('keyup',e=>scene.keys.delete(e.key.toLowerCase()))
addEventListener('blur',()=>{stopMoving();persist()})
addEventListener('pagehide',persist)
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopMoving();persist()}})
let previous=0
function frame(now){
  const dt=Math.min(.06,(now-previous)/1000)
  if(dt<(controls.mobile||s?.talk||mode?1/34:1/70)){requestAnimationFrame(frame);return}
  previous=now
  if(hall){
    // 堂屋按订单结算用时。弹层、摆设与烹饪时不推进人物或街上剧情。
    if(!paused()&&!controls.opened){
      hall.move(dt,controls.vector,run,scene.keys)
      if(hall&&!paused()){date();updateActions()}
    }
  }else if(s){
    if(!paused()&&!controls.opened){
      const was=s.minute,night=s.night
      if(!gmFrozen)tick(s,dt)
      if(s.talk)refresh()
      else{
        if(night!==s.night||was<=bus.lastOut&&s.minute>bus.lastOut||was<bus.warn&&s.minute>=bus.warn)refresh()
        scene.move(dt,controls.vector,run)
        if(!paused()&&approachNoodles(s)){
          returning=''
          const direction=faceSpeaker(s)
          if(direction)scene.p.dir=direction
          sound.fx('story');refresh()
        }
      }
      if(!paused()){
        date();updateActions()
        if(!gmFrozen&&$('notice').hidden){
          const hint=stateHint(s)
          if(hint)toast(hint,3200)
        }
      }
      if(now-lastSave>3000)persist()
    }
    if(!busy)scene.draw(now/1000,dt,controls.prefs.reduced,controls.mobile,nextGoal?.id)
  }
  requestAnimationFrame(frame)
}
title()
prepare()
requestAnimationFrame(frame)
