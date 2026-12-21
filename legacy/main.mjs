import {mobileUI,mobileScreen,bikeButton,padIcon} from './mobile.mjs'
import {playSupper} from './supper-play.mjs'
import {completeChore} from './supper.mjs'
import {supperLeads} from './homecoming.mjs'
import {offerTicket,ticketReady,pickTicket,deferTicket} from './week-ticket.mjs'
import {weekLeads,weekInfo} from './week-state.mjs'
import {ticketPage,weekStub,weekNight} from './week-ui.mjs'
import {arcLeads,tradeFeedback} from './trade-arcs.mjs'
import {threadView} from './thread.mjs'
import {record,today,lastLine,nightNote} from './daybook.mjs'
import {motive,localStep,quietLine,threadText} from './intention.mjs'
import {workshop} from './joinery.mjs'
import {suppliers,supplierPage,orderStatus} from './suppliers.mjs'
import {leisure,frameScene} from './leisure.mjs'
import {walkPet,recordFish} from './fieldbook.mjs'
import {journalPages,fieldGuide} from './chronicle.mjs'
import {longStory,questions} from './long-story.mjs'
import {flecks,localFleck} from './flecks.mjs'
import {roomDistrict} from './lanes.mjs'
import {portraitStyle} from './artwork.mjs'
import {roomNames} from './lanes.mjs'
import {travelAction} from './travel.mjs'
import {townDay,additions,renovation,projects,projectAction} from './town.mjs'
import {districts} from './districts.mjs'
import {lanes,districtNames,initJourney,openRoad,visits} from './lanes.mjs'
import {townAtlas} from './atlas.mjs'
import {trades,storyLeads,nextEcho,mark,personalLeads,chooseGoal,pageLead,buyList} from './wayfinder.mjs'
import {dialogueState,activeDialogue,startDialogue,mountDialogue,greeting,albumPhoto} from './dialogue.mjs'
import {shopHint,shopView,dropMeal,clearMeal} from './shop-memory.mjs'
import {openShop} from './shopfront.mjs'
import {create,date,advance,spend,log,sleep,resolve,summary,toFree,stageInfo,handover,festival} from './engine.mjs'
import {world as rules,seasons} from './world-data.mjs'
import {people,socialPage,relation,personInfo,residents} from './social.mjs'
import {businessPage,localActions,itemActions,skillsText,businessSummary} from './business.mjs'
import {satchel} from './satchel.mjs'
import {marketStall} from './market-stall.mjs'
import {paperActions,bindPaperArt} from './scrapbook.mjs'
import {renderField} from './field-ui.mjs'
import {renderNPC} from './npc-ui.mjs'
import {routes} from './business-data.mjs'
import {farmStep,plotState,gardenNight} from './gardening.mjs'
import {url,loadAtlas,atmosphere} from './paint.mjs'
import {sites,seats,pass,distance} from './terrain.mjs'
import {walking} from './walk.mjs'
import {icon,blossom} from './icons.mjs'
import {sound} from './sound.mjs'
import {play} from './play.mjs'
import {holdDish,closeService} from './serving.mjs'
import {read,write,encode,decode} from './storage.mjs'

const $=id=>document.getElementById(id)
const root=$('root'),scene=$('scene'),hud=$('hud'),layer=$('layer'),note=$('note'),sky=$('weather')
const esc=value=>String(value??'').replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[v]))
const clk=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(Math.floor(n%60)).padStart(2,'0')
const small=mobileScreen
const seasonArt={春:'spring',夏:'summer',秋:'autumn',冬:'winter'}
const names=Object.fromEntries(Object.entries(sites).map(([k,v])=>[k,v[2]]))
const pictos={home:'home',farm:'leaf',market:'shop',street:'food',river:'fish',woods:'tree',square:'music',tea:'tea'}
const ordinal=['一','二','三','四','五']
let data=read(),s=null,stack=[],notice,loading=false,mini=false,coverFrame=0,screenStamp='',decorating=null,liveTip=''
let persistWarn=false
function persist(){
 const saved=write(data)
 if(!saved&&!persistWarn)tip('本地存储空间不足或受限，请从设置导出存档。',6200)
 persistWarn=!saved
 root.classList.toggle('unsaved',persistWarn)
 return saved
}
function clearMovementNotice(){
 if(!note.classList.contains('inside'))note.classList.remove('show')
}
function tip(t,ms=2850){
 note.classList.remove('receipt')
 note.classList.toggle('inside',!layer.hidden)
 clearTimeout(notice);note.textContent=t;note.classList.add('show')
 notice=setTimeout(()=>note.classList.remove('show'),ms)
}
function paintFace(id,large=false){
 const n=people.findIndex(a=>a.id===id);if(n===-1)return ''
 return `<span aria-hidden="true" class="face ${large?'big':''}" style="${portraitStyle(n)}"></span>`
}
function prop(idx){
 return `<i class="prop" style="background-position:${idx%3*50}% ${Math.floor(idx/3)*100}%" aria-hidden="true"></i>`
}
const button=(id,label,inner,cls='round')=>`<button type="button" class="${cls}" data-cmd="${id}" title="${label}" aria-label="${label}">${inner}</button>`
const circle=(k,label,id=k)=>button(id,label,icon(k))
function setVars(){
 for(const k of ['faces','faces1','faces2','faces3','district','landmarks','cottages','hobbies','props','cover','places','houses','snowhouses','trees','summertrees','falltrees','snowtrees'])root.style.setProperty('--'+k,'url("'+url(k)+'")')
 root.classList.toggle('reduced',!!data.settings.reduced)
 sound.configure(data.settings)
}
setVars()
scene.innerHTML='<canvas id="view" aria-label="柳溪镇自由探索场景"></canvas>'
const canvas=$('view')
root.insertAdjacentHTML('beforeend','<div id="joystick" aria-label="移动摇杆"><i></i></div>')
const paused=()=>!s||!layer.hidden||mini||document.hidden||loading||s.ended||!!s.event
const mobile=mobileUI({root,read:()=>data.settings.controls,write:value=>{data.settings.controls=value;persist()},
 show,refresh,pause:on=>{mini=on},resetInput:()=>{walk.clear();liveTip=''}})
const walk=walking(canvas,{controls:mobile.current,districts,save:persist,story:converse,greet:id=>greeting(s,id),paused,hud:drawHud,tip,interact,change:changeScene,still:()=>data.settings.reduced,placing:placeDecor})
function changeScene(arrival=''){
 decorating=null
 clearMovementNotice()
 if(s.walk.room!=='street'&&s.home.service){
  const line=closeService(s);log(s,line);tip(line)
 }
 walk.clear();walk.update();walk.render()
 screenStamp='';updatePanel();persist()
 const petLine=!s.walk.room&&s.town.pets?walkPet(s,s.walk.area):''
 if(s.town.pets)persist()
 if(petLine){log(s,petLine);tip(petLine);persist()}
 else if(arrival&&!walk.target){
  const lead=nextEcho(s,s.walk.area)
  tip(arrival+(lead?'　·　'+lead.label:''),2650)
 }
 if(!data.settings.reduced)canvas.animate([{opacity:.25},{opacity:1}],{duration:310})
}
function cover(){
 if(s)persist()
 s=null;walk.stop();closeAll();decorating=null;mini=false;loading=false
 root.className='title'+(data.settings.reduced?' reduced':'')+(persistWarn?' unsaved':'')
 sound.scene('标题','晴','',false)
 titleHud()
 cancelAnimationFrame(coverFrame)
 const c=sky.getContext('2d')
 let then=0
 const anim=t=>{
  if(s)return
  if(then+33<t){
   then=t
   if(sky.width!==innerWidth||sky.height!==innerHeight){sky.width=innerWidth;sky.height=innerHeight}
   c.clearRect(0,0,sky.width,sky.height)
   if(!data.settings.reduced)atmosphere(c,innerWidth,innerHeight,t/1000,'春','晴',false)
  }
  coverFrame=requestAnimationFrame(anim)
 }
 coverFrame=requestAnimationFrame(anim)
}
function titleHud(){
 const a=data.slots[data.active]
 hud.innerHTML=`<header class="tools">${circle(data.settings.music?'music':'mute','切换音乐','music')+circle('settings','设置')}</header>
 <div class="coverBody">
 <h1><img src="${url('logo')}" alt="归乡"></h1>
 <div class="verse"><b></b>柳溪镇的四季<b></b></div>
 </div>
 <div class="titleActions">
 ${button(a?'continue':'new',a?'继续生活':'开始游戏',icon('leaf')+(a?'继续生活':'开始游戏')+icon('arrow'),'enter')}
 <div class="second">
 ${a?button('new','新的人生',icon('sun')+'新的人生','subbtn'):''}
 ${button('slots','存档',icon('save')+'存档','subbtn')}
 ${button('help','玩法',icon('book')+'玩法','subbtn')}
 </div></div>
  <footer>归乡 &nbsp; · &nbsp; Web 4.4${globalThis.ART_SCALE===.5?' 手机版':''}</footer>`
}
let atlas,progress=''
function prepareAtlas(){
 // 只复用加载中或已成功的结果。失败时保留成功的图片，下一次从缺图继续。
 return atlas??=loadAtlas((done,total)=>{progress=done+' / '+total}).then(()=>null,err=>{
  atlas=null
  return err
 })
}
prepareAtlas()
async function enter(idx,state,first=false){
 if(loading)return
 loading=true
 note.classList.remove('show')
 const wait=setInterval(()=>tip('正在载入小镇  '+progress),400)
 const error=await prepareAtlas()
 clearInterval(wait)
 note.classList.remove('show')
 if(error){
  loading=false
  tip('场景载入失败（'+error.message+'）。请再次点按原按钮重试。',9000)
  return
 }
 data.active=idx;data.slots[idx]=state;s=state
 dialogueState(s,!first||s.mode==='free')
 initJourney(s,first,districts.station)
 if(!s.town)townDay(s,date(s))
 cancelAnimationFrame(coverFrame)
 root.className='game'+(data.settings.reduced?' reduced':'')
 screenStamp='';liveTip='';decorating=null
 hud.innerHTML=`<div id="topbar"></div>
 <nav class="dock" aria-label="日常生活">${[['bag','行囊',0],['social','街坊',1],['business','产业',2],['journal','日记',3],['home','归家',4],['sleep','休息',5]].map(([id,t,i])=>button(id,t,prop(i)+'<span>'+t+'</span>','tile')).join('')}</nav>
 <div id="guide"></div><div id="hot"><div class="key-prompt"></div>
 ${button('interact','互动',icon('leaf')+'<span>互动</span>','touch-action')}</div>${bikeButton}
 <div class="hint"><kbd>WASD</kbd> 移动　<kbd>Shift</kbd> 切换跑步　<kbd>E</kbd> 互动　<kbd>M</kbd> 地图</div>`
 loading=false
 mobile.apply();walk.start(s)
 closeAll()
 updatePanel()
 persist()
 if(activeDialogue(s)){converse(activeDialogue(s));return}
 if(s.event||s.ended){eventPanel();return}
 if(!s.dialogue.opening)converse('opening')
 else if(first)tip('全镇的路都通了。选一处想去的地方，或从日记里找一件旧事。',4500)
}
function response(label,line,next='',key=label){
 if(!line)return
 record(s,key,line,next)
 showResult(label,line)
}
function showResult(label,line){
 tip('',5500)
 note.classList.add('receipt')
 note.innerHTML='<span>'+icon('leaf')+esc(label)+'</span><b>'+esc(line)+'</b>'
}
function chore(kind){
 if(s.minute+10>1380){tip('夜深了。先休息，白梨会帮你收好桌上的碗。');return}
 closeAll();mini=true;root.classList.add('blocked');hud.inert=true;walk.clear()
 note.classList.remove('show')
 playSupper(kind,ok=>{
  mini=false
  const line=ok&&completeChore(s,kind)
  if(line&&s.journey.goal?.id==='supper:'+kind)s.journey.goal=null
  closeAll();walk.render()
  if(line){
   sound.fx(kind==='wash'?'letter':'success')
   response(kind==='wash'?'一顿饭，两副碗筷':'一碟时蔬',line,'','supper:'+kind)
  }else tip(kind==='cook'?'还没下刀，材料都在。随时能回来。':'水还温着，待会儿接着洗。')
  persist()
 },data.settings.reduced)
}
function drawHud(near,target){
 updatePanel()
 const p=s.walk
 const side=target&&near&&near!==target.object&&near.type!==target.object.type
 const action=decorating?'摆在脚边':near?.label
 const str=JSON.stringify([action,!!target,!!side,!!p.room])
 if(liveTip!==str){
  liveTip=str
  $('hot').querySelector('.key-prompt').innerHTML=action?button('interact','就近行动','<kbd>E</kbd>'+esc(action),'act'):''
  const it=hud.querySelector('.touch-action')
  $('hot').classList.toggle('beside',!!side)
  $('hot').classList.toggle('indoors',!!p.room)
  it.classList.toggle('enabled',!!action)
  it.classList.toggle('verbose',(action||'').length>8)
  it.querySelector('span').textContent=action||'互动'
   it.title=action||'互动'
  it.setAttribute('aria-label',action||'互动')
 }
 const guide=$('guide')
 let heading='',line='',direction='',steps='',ticket=false
 if(decorating){heading=decorating.label;line='走到空地，按互动摆放'}
 else if(s.minute>=1380&&!s.journey.paused){heading='夜深了';line='点「休息」睡到明天'}
 else if(target){
   const first=target.plan?.[0]||target
   const n=Math.ceil(distance(target,p)/28)
   const here=near&&near.type===target.object.type&&near.id===target.object.id&&near.index===target.object.index
   direction=here?'✓':['→','↘','↓','↙','←','↖','↑','↗'][(Math.round(Math.atan2(first.y-p.y,first.x-p.x)*4/Math.PI)+8)%8]
   steps=here?(small()?'互动':'按 E'):n+' 步'
   heading=motive(target.goal)
   line=localStep(target)
   if(!s.journey.moved)line=small()?mobile.intro(true):'按 D 向右走，靠近路牌按 E'
 }else if(!s.journey.paused){
   if(shopHint(s)){heading='手上的订单';line=shopHint(s)}
   else if(ticketReady(s)){
    ticket=true
    heading='翻到车票背面'
    line='点这里，挑一门手艺免费试试'
   }else if(s.supper&&s.mode==='life')[heading,line]=quietLine(s)
 }
 const msg=[heading,line,direction,steps].join('/')
 if(msg!==guide.dataset.msg){
  const showing=!!guide.children.length
  guide.dataset.msg=msg
  const detail='<span class="needle">'+(direction||icon('book'))+'</span><span class="intentCopy"><strong>'+esc(heading)+'</strong><small>'+esc(line)+'</small></span>'+(steps?'<b>'+steps+'</b>':'')
  guide.classList.toggle('hasTicket',ticket)
  guide.innerHTML=heading?button(decorating?'cancelGuide':ticket?'week':'journal',ticket?'翻到车票背面':'查看日记',detail,'intent')+button('cancelGuide','收起指引',icon('close'),'unpin'):''
  if(showing!==!!heading)mobile.schedule()
 }
}
function updatePanel(){
 if(!s||!$('topbar'))return
 const d=date(s),p=s.walk
 const marker=[s.days,s.minute,s.place,p.area,s.money,s.energy,s.mood,p.room,p.ride,walk.running,s.lastFair,s.home.read,s.home.bike].join()
 if(marker===screenStamp)return
 screenStamp=marker
 mobile.rideStatus(s)
 mobile.schedule()
 const weather=s.minute>1120?'moon':({雨:'rain',晴:'sun',雪:'snow',阴:'cloud'})[d.weather]
 const fest=festival(s)
 $('topbar').innerHTML=`<div class="left-tools">
 <button class="calendar" data-cmd="calendar" aria-label="日历与人生进度"><strong>${d.season}</strong><span><b>第${d.year}年 · ${d.season}${d.day}日</b><span>${icon(weather)}${d.weather}　${clk(s.minute)}</span></span></button>
 <div class="meters">${[['energy','精力',s.energy],['smile','心情',s.mood]].map(([i,k,n])=>`<div title="${k}">${icon(i)}<b><em style="width:${n}%"></em></b>${n}</div>`).join('')}</div></div>
 <div class="right-tools"><button class="cash" data-cmd="profile">${icon('coin')}${s.money.toLocaleString('zh-CN')}</button>
 ${circle('map','小镇地图')+circle('settings','设置')}</div>
 <div class="loc">${icon('pin')}${roomNames[p.room]||districtNames[p.area]}${p.ride?' · 骑行':!p.room&&walk.running?' · 奔跑':''}</div>
 <div class="letters">${button('news','柳溪镇报',icon('paper')+(s.home.read!==s.days?'<i></i>':''))}${button('leisure','闲来小住',icon('camera')+'闲趣','pastime')}${fest?button('fair','今日节庆',icon('star')+seasons[d.season].fair.title,'fair'):''}</div>`
}
function closeAll(){
 stack=[];layer.hidden=true;layer.replaceChildren()
 root.classList.remove('blocked');$('hud').inert=false
 walk.clear();liveTip=''
 if(s){walk.update();screenStamp='';updatePanel()}
}
function back(){
 if(!stack.length)return
 const last=stack.at(-1)
 if(last.locked)return
 if(stack.length>1){stack.pop();refresh(true)}
 else closeAll()
}
function show(spec,replace=false){
 if(!spec)return
 if(spec.kind==='store')spec=marketStall(s,spec,{esc,act,unavailable,tap:()=>sound.fx('tap')})
 note.classList.remove('show')
 walk.clear()
 const old=stack.at(-1)
 if(old)old.scroll=$('sheet')?.scrollTop||0
 if(replace||spec.replace)stack.pop()
 stack.push(spec);renderDialog()
}
function refresh(restore=false){
 if(!stack.length)return
 const prev=stack.at(-1)
 const scroll=restore?prev.scroll:$('sheet')?.scrollTop
 if(prev.refresh){
  const next=prev.refresh()
  // 只在当前弹层的生命周期内保留来处和手上正在看的物件。
  if(prev.encounter){
   next.encounter??=prev.encounter
   next.held=prev.held
  }
  stack[stack.length-1]=next
 }
 renderDialog(scroll||0)
}
function opt(label,icon,run,desc=''){return {label,icon,run,desc}}
function costNote(o){
 const costs=[o.time&&o.time+' 分',o.energy&&'精力 −'+o.energy,o.cost&&o.cost+' 元',...Object.entries(o.needs||{}).map(([n,v])=>n+' ×'+v)].filter(Boolean)
 return costs.join(' · ')
}
function unavailable(o){
 if(o.disabled)return o.disabled
 if(!s)return ''
 if(o.time&&s.minute+o.time>rules.bedtime)return '时间不够，明天再来'
 if(o.energy>s.energy)return '精力不足'
 if(o.cost>s.money)return '钱不够'
 const missing=Object.entries(o.needs||{}).filter(([n,v])=>v>(s.bag[n]||0))
 if(missing.length)return '缺 '+missing.map(([n,v])=>n+'×'+(v-(s.bag[n]||0))).join('、')
 return ''
}
function renderDialog(scroll=0){
 const sp=stack.at(-1)
 if(!sp)return
 root.classList.add('blocked');hud.inert=true;layer.hidden=false
 if(sp.kind==='satchel'||sp.kind==='stall'){sp.mount(layer,stack.length>1);return}
 if(sp.encounter){
  const view={layer,sp,s,id:sp.encounter.id,nested:stack.length>1,scroll,esc,icon,paintFace,costNote,unavailable,clk}
  const talking=['person','supply'].includes(sp.encounter.kind)
  if(talking?renderNPC(view):renderField({...view,tap:()=>sound.fx('tap')}))return
 }
 const photo=sp.photo||sp.place
 const artIndex=Object.keys(sites).indexOf(photo)
 const photoTag=artIndex<0?'':`<div class="placeArt" style="background-position:${artIndex%2*100}% ${Math.floor(artIndex/2)*100/3}%"></div>`
 const items=sp.paper?paperActions(sp.items||[],{esc,paintFace,prop,costNote,unavailable}):(sp.items||[]).map((o,i)=>{
   const no=unavailable(o),desc=[o.desc,costNote(o)].filter(Boolean).join('　')
   return `<button type="button" class="option ${o.primary?'primary':''}" data-option="${i}" ${no?'disabled':''}>${o.person?paintFace(o.person):'<i>'+(o.icon==='gamepad'?padIcon:icon(o.icon||'leaf'))+'</i>'}<span><b>${esc(o.label)}</b>${desc?'<small>'+esc(desc)+'</small>':''}${no?'<small class="reason">'+esc(no)+'</small>':''}</span>${icon('arrow')}</button>`
 }).join('')
 layer.innerHTML=`<article role="dialog" aria-modal="true" aria-label="${esc(sp.title)}" class="paper ${sp.kind||''}${sp.paper?' scrapbook '+sp.paper:''}">
 <div class="panelHead">
 ${blossom}
 ${stack.length>1&&!sp.locked?circle('back','返回'):'<span class="seal" aria-hidden="true">归<br>乡</span>'}
 <div>${sp.eyebrow?'<small>'+esc(sp.eyebrow)+'</small>':''}<h2>${esc(sp.title)}</h2></div>
 ${!sp.locked?circle('close','关闭'):''}
 </div>
 <div id="sheet">
 ${sp.banner?'<div class="banner" style="background-image:url('+url(sp.banner)+')"></div>':photoTag}
 <div class="sheetContent">
 ${sp.person?'<div class="portrait">'+paintFace(sp.person,true)+'<div>'+esc(sp.sub)+'</div></div>':sp.sub?'<div class="sub">'+esc(sp.sub)+'</div>':''}
 ${sp.text?'<p class="copy">'+esc(sp.text)+'</p>':''}
 ${sp.body||''}
 <div class="items">${items}</div>${sp.after||''}
 </div></div>
 ${s&&!sp.locked?'<div class="miniStats">'+icon('clock')+clk(s.minute)+icon('energy')+s.energy+icon('smile')+s.mood+icon('coin')+s.money+'</div>':''}
 </article>`
 if(sp.paper)bindPaperArt(layer.firstElementChild)
 $('sheet').scrollTop=scroll
 sp.mount?.()

}
function ask(text,yes,title='想好了吗'){
 show({title,kind:'decision',text,items:[{...opt('确定','check',()=>{stack.pop();yes()}),primary:true},opt('返回','back',back)]})
}
function act(o,confirmed=false){
 const reason=unavailable(o)
 if(reason){tip(reason);return}
 if(o.confirm&&!confirmed){ask(o.confirm,()=>{renderDialog();act(o,true)});return}
 if(o.helpBuild){
  show(workshop(o.helpBuild,()=>{closeAll();perform(o);walk.render()}));return
 }
 if(o.play){
   mini=true;walk.clear()
   play(o.play,o.label,win=>{mini=false;if(win)perform(o);else renderDialog()})
 }else perform(o)
}
function perform(o){
 if(o.speech){converse(o.speech);return}
 const prev=stack.at(-1)
 const cost=o.time||o.cost||o.energy||o.needs
 if(cost){
   const err=spend(s,o)
   if(err){tip(err);return}
 }
 const prevLog=s?.journal?.[0]
 const dish=o.dish&&holdDish(s,o)
 if(dish){log(s,dish);closeAll();walk.update();walk.render();persist();tip(dish,5300);sound.fx('success');return}
 let result=o.run?.()
 if(o.play==='fish'&&typeof result==='string'){const fish=recordFish(s);if(fish)result+=' '+fish}
 if(typeof result==='object'&&result?.title){
   if(!result.kind&&!result.encounter&&prev?.encounter?.kind==='person')result.encounter=prev.encounter
   show(result);return
 }
 if(typeof result==='string'&&result){
   if(s&&prevLog===s.journal[0])log(s,result)
   if(s&&cost)record(s,'act:'+o.label,result)
   if(s){
     sound.fx(o.cost?'coin':o.icon==='heart'?'heart':'success')
     walk.update();updatePanel()
   }
   if(prev?.refresh&&prev===stack.at(-1))refresh()
   if(result.length<49)tip(result,3400)
   else show({kind:'decision',encounter:prev?.encounter?.kind==='person'?prev.encounter:null,title:o.label,text:result,person:prev?.person,sub:prev?.sub,items:[opt('知道了','check',back)]})
 }else if(prev===stack.at(-1)&&prev?.refresh)refresh()
 persist()
}


function converse(key){
 if(key==='supper:cook'||key==='supper:wash'){chore(key.slice(7));return}
 const before=s.journal[0]
 if(!activeDialogue(s)&&!startDialogue(s,key)){
  tip(s.home.service?'手里的饭还没送到。':'这里的事已经变了，翻开日记看看。');return
 }
 closeAll();mini=true;walk.clear();walk.render()
 root.classList.add('blocked');hud.inert=true
 note.classList.remove('show')
 layer.hidden=false
 const done=(completed,next)=>{
  mini=false
  const id=completed.split(':')[1]
  const j=s.journey,g=j.goal
  if(g&&(g.kind==='person'&&g.id===id||g.kind==='story'&&g.id===completed)){
   if(completed.startsWith('trade:'))j.goal=arcLeads(s).find(a=>a.id===completed||a.id===id)||null
   else j.goal=completed.includes(':')?null:nextEcho(s,g.area)
  }
  if(completed==='supper:talk'&&s.supper.meal==='waiting'&&before===s.journal[0])j.goal=supperLeads(s).find(o=>o.id==='supper:cook')||null
  if(completed==='supper:walk'&&s.supper.walk==='carry'&&!j.goal)j.goal=supperLeads(s).find(o=>o.id==='supper:bank')||null
  const changed=before!==s.journal[0]
  const fresh=changed?lastLine(s):''
  const unfolded=completed==='supper:ticket'&&offerTicket(s)
  if(fresh)record(s,completed,completed==='week:help'?weekInfo(s).action:fresh,unfolded?'把五家店的地址抄进了日记。':'')
  if(completed==='week:reply'||unfolded)sound.fx('letter')
  if(completed==='week:help')sound.fx('success')
  if(completed==='dry'&&!s.dialogue.seen.dry){
   const who=walk.npcs.find(o=>o.id==='qiao')
   if(who&&who.place!=='river'&&(!g||g.id==='dry'))j.goal=mark(who.place,'找小桥取相片','qiao')
  }
  if(completed.startsWith('chron:')||completed.startsWith('fleck:')){
   if(g?.id===completed)j.goal=null
   if(completed.startsWith('chron:'))sound.fx('letter')
  }
  if(completed==='radio'&&s.dialogue.sound)sound.fx(s.dialogue.sound)
  if(['tree','shoes','skip'].includes(completed)){
   if(completed!=='skip')sound.fx('shutter')
   if(completed!=='skip'&&!data.settings.reduced)canvas.animate([{filter:'brightness(1.65)'},{filter:'none'}],{duration:380})
  }
  closeAll();walk.render();persist()
  if(s.ended||s.event){eventPanel();return}
  if(next==='social'&&id)show(meet(id))
  else if(completed==='gate')tip('想拍张照就去门槛或树下，想安静些就直接进屋。',4200)
  else if(fresh&&completed.startsWith('week:'))showResult(completed==='week:help'?'帮了'+weekInfo(s).name+'一个忙':'回信收进了日记',fresh)
  else if(fresh&&/^(thread|trade|supper):/.test(completed))showResult(completed.startsWith('trade:')?'街坊的回音':'记在今天',fresh)
  else if(completed==='event'&&fresh)showResult('这一页写下了',fresh)
  else if(fresh&&completed.startsWith('chron:')){
   const i=Number(id),c=longStory[i].choices[s.town.chapters[i]]
   if(c){record(s,completed,c[3]);showResult(longStory[i].title,c[3])}
  }
 }
 mountDialogue(s,layer,{persist,done,portrait:id=>paintFace(id,true),fx:key=>sound.fx(key)})
}
function runShop(id){
 if(s.home.service){tip('先把这份饭送到客桌，或到门边装盒。');return}
 let previous=s.journal[0]
 const tried=!!s.business.trials?.[id]
 let opened=!!s.business.shops[id]
 const noteChange=()=>{
  if(previous===s.journal[0])return
  previous=s.journal[0]
  const sample=!tried&&s.week?.trade===id&&!s.business.shops[id]
  record(s,'shop:'+id,sample?'我在'+routes[id].name+'留下了第一份样品。':lastLine(s))
 }
 closeAll();mini=true;root.classList.add('blocked');hud.inert=true
 openShop(s,id,(line='',place='',help=false)=>{
  mini=false;closeAll()
  if(!line&&!tried&&s.business.trials?.[id]&&!s.business.shops[id]){
   if(s.journey.goal?.id===id)s.journey.goal=null
   const lead=s.week?.trade===id&&weekLeads(s)[0]
   if(lead)showResult(lead.why,lead.desc)
   else response('留在'+routes[id].name+'的样品',lastLine(s),'想接第一位客人，再回到原来的工位开张。','shop:'+id)
  }
  if(line){
   log(s,line);noteChange()
   if(!s.business.plan&&s.journey.goal?.kind==='shop'&&s.journey.goal.id===id)
    s.journey.goal=arcLeads(s).find(g=>g.id===id||g.id==='trade:'+id)||null
   if(s.home.service)tip(line,5200)
   else showResult(routes[id].name,line)
  }
  if(help&&weekLeads(s).length)toPlace(weekLeads(s)[0])
  else if(place&&!s.business.plan)toPlace(place,districtNames[place])
  else if(s.business.plan?.id===id&&place){
   const ingredient=Object.keys(s.business.plan.needs).find(k=>(s.bag[k]||0)<s.business.plan.needs[k])
   s.journey.paused=false
   s.journey.goal={...mark(trades[id][0],routes[id].name,'',id),source:place,ingredient}
  }
  walk.update();walk.render();persist();updatePanel()
 },()=>{
  // 试工动画结束就会存档，即使在工位直接刷新也要能找到刚才那位街坊。
  const j=s.journey
  if(!tried&&s.business.trials?.[id]&&j.goal?.kind==='shop'&&
     (j.goal.id===id||s.week?.trade===id&&j.goal.id===s.weekTicket?.pick))j.goal=null
  if(!opened&&s.business.shops[id]){
   opened=true
   if(s.weekTicket&&j.goal?.kind==='shop'&&j.goal.id===s.weekTicket.pick)j.goal=null
   if(s.weekTicket&&!j.goal&&!weekLeads(s).length&&!s.business.plan&&!j.paused)
    j.goal=mark(trades[id][0],routes[id].name,'',id)
  }
  noteChange();persist();screenStamp='';updatePanel()
 })
}
function toPlace(id,label,person,shop){
 closeAll()
 if(shop&&(s.supper?.seat||s.weekTicket||ticketReady(s)))pickTicket(s,shop)
 walk.guide(id,label,person,shop);persist()
 if(!s.dialogue.photo)tip('记下了。先到院门口安顿行李。',2100)
}
function interact(o){
 if(decorating){placeDecor(s.walk);return}
 let spec
 switch(o.type){
  case 'visit':spec=travelAction(s,o);break
  case 'attic':case 'studio':case 'greenhouse':
   spec={title:'修缮'+additions[o.type][0],text:'备好材料修缮后，从这里进出。',items:[renovation(s,o.type)],refresh:()=>({title:additions[o.type][0],text:'门已经打开了。靠近这扇门再互动一次。'})};break
  case 'story':{
   const id=o.id.slice(5)
   if(projects[id])spec={title:projects[id][2],text:'街坊每到季末会来搭把手。一起动工，完工后惠及全镇。',items:[{...projectAction(s,id),helpBuild:id}],refresh:()=>({title:projects[id][2],text:s.town.works[id]?projects[id][3]:'今天这段工已做好。'})}
   break
  }
  case 'plot':{
    const task=plotState(s,o.index)
    const result=farmStep(s,o.index)
    if(task.state==='ready'&&plotState(s,o.index).state!=='ready'){
     s.journey.harvested=true
     const meal=s.supper?.meal==='waiting'&&!s.journey.goal
     response('收进菜篮',result,meal?'这把菜能拌一碟。白梨还在老宅。':'','plot:'+o.index)
    }else tip(result)
    walk.animate(task.action,o.x,o.y)
    persist();return
  }
  case 'pickup':{
    ;(s.home.gather??=[]).push(o.index)
    s.bag[o.kind]=(s.bag[o.kind]||0)+1
    const line='捡到了'+o.kind+' ×1'
    log(s,line);tip(line);advance(s,3);walk.animate('harvest',o.x,o.y)
    persist();return
  }
  case 'npc':converse('npc:'+o.id);return
  case 'material':
   ;(s.home.gather??=[]).push(181);s.bag['竹材']=(s.bag['竹材']||0)+1;advance(s,3)
   tip('竹节干透了，留作开料。竹材 +1');walk.animate('wood',o.x,o.y);persist();return
  case 'cat':
    if(s.home.cat!==s.days){
     s.home.cat=s.days;s.mood=Math.min(100,s.mood+5);tip('花卷蹭了蹭你的手心。心情 +5');sound.fx('heart')
    }else tip('花卷蜷成一团，睡着了。')
    persist();return
  case 'bike':s.home.bike=true;if(s.journey.goal?.id==='bike')s.journey.goal=null;ride();return
  case 'board':news();return
  case 'sleep':rest();return
  case 'seeds':spec=bag(true);break
  case 'journal':journal();return
  case 'decor':spec=decor();break
  case 'market':{
    if(s.business.plan&&walk.target?.goal?.kind==='supply')spec=localActions(s,'market')[0].run()
    else spec=localPage('market')
    break
   }
   case 'food':case 'workshop':case 'inn':case 'garden':case 'flower':case 'hall':case 'hall2':case 'box':{
   const table=o.type==='hall2'?2:1
   if(s.home.service&&['hall','hall2','box'].includes(o.type)){
    const dish=s.home.service
    const result=dropMeal(s,o.type==='box'?'box':'table',table)
    if(!s.home.service)walk.paid(dish,o.type==='box')
    if(result){
     log(s,result);walk.update();walk.animate(s.home.service?'success':'coin',o.x,o.y)
     if(!s.home.service)response(dish.guest+'收到了'+dish.label,result,'','meal:'+dish.person)
     else tip(result,5400)
     persist()
    }
    return
   }
   if(['box','hall','hall2'].includes(o.type)){
    const state=shopView(s,'food'),order=state.table===table?walk.guest:null
    if(o.type!=='box'&&state.tables.some(t=>t.table===table&&!t.ready)){
     const line=clearMeal(s,table)
     if(line){tip(line,3900);walk.update();walk.render();persist()}
     return
    }
    const intro=o.type!=='box'?order?order.guest+'　'+order.words:state.owned?state.last:'阳光照在空椅子上。灶头还空着，可以去试着做一锅菜饭。':
     state.box?'柜里有只蓝边的饭盒，盒盖上写了个“砚”字。':'外带的餐点交到这里。客人来拿时，再带走一双筷子。'
    tip(intro||'今天的客人已经回去了。',4900)
    if(order||!state.owned){walk.guide('street','去灶边备菜','','food');persist()}
    return
   }
   runShop(o.type==='workshop'?'craft':o.type);return
  }
  case 'rest':case 'bench':act(localActions(s,'home')[2]);return
  case 'cook':spec=kitchen();break
  case 'craft':spec=localActions(s,'street')[0].run();break
  default:spec=localPage(o.id)
 }
 if(spec){
  if(!spec.kind&&!spec.encounter)spec.encounter={kind:'repair',id:o.type}
  show(spec)
 }
}
function kitchen(){
 const spec=localActions(s,'home')[1].run()
 spec.items.unshift({...itemActions(s,'时蔬')[0]||{needs:{时蔬:1}},label:'拌一碟时蔬',icon:'leaf',disabled:s.bag['时蔬']?'':'还缺时蔬'})
 spec.refresh=kitchen
 return spec
}
function rideButton(){
 if(!s||paused())return
 if(s.walk.room||s.home.bike)return ride()
 const bike=lanes.home.objects.find(o=>o.type==='bike')
 if(s.walk.area==='home'&&distance(s.walk,bike)<=71&&s.dialogue.photo){interact(bike);return}
 toPlace({kind:'story',id:'bike',label:'在老宅门左边取车',area:'home',why:'找回我的自行车'})
 if(s.dialogue.photo)tip('自行车在老宅门口左边，走近后点互动取车。')
}
function ride(){
 if(s.walk.room){tip('出门后再骑车');return}
 if(!s.home.bike){tip('老宅门口左边停着一辆自行车。');return}
 s.walk.ride=!s.walk.ride;sound.fx('confirm')
 tip(s.walk.ride?(small()?'骑上自行车 · 点「下车」停骑':'骑上自行车 · 按 B 或点行囊下车'):'收起自行车')
 updatePanel()
 persist()
}
function localPage(id){
 const items=localActions(s,id).filter(o=>!Object.values(routes).some(r=>r.name===o.label))
 if(id==='square'&&festival(s))items.unshift({...festival(s),festival:true})
 if(id==='woods')items.push({...opt('去老街的手作坊','work',()=>toPlace('street',routes.craft.name,'','craft')),menu:'workshop'})
 if(id==='market')items.push({...opt('去旁边的花摊','leaf',()=>toPlace('market',routes.flower.name,'','flower')),menu:'flowers'})
 return {title:names[id],place:id,encounter:{kind:'place',id},sub:seasons[date(s).season].news[(s.days+Object.keys(names).indexOf(id))%seasons[date(s).season].news.length],
  items,refresh:()=>localPage(id)}
}
function placeDecor(pos){
 if(!decorating)return false
 if(s.walk.room!=='home'){decorating=null;return false}
 const {i,cost}=decorating,x=Math.round(pos.x),y=Math.round(pos.y)
 if(x<85||x>710||y<198||y>456||!pass(x,y,'home')||seats.home.some(([a,b])=>Math.hypot(a-x,b-y)<66)||(s.home.deco||[]).some(p=>Math.hypot(p.x-x,p.y-y)<52)){
  tip('这里有些挤，换一处空地吧。');return true
 }
 if(s.money>=cost){
  s.money-=cost;(s.home.deco??=[]).push({x,y,i,cost})
  log(s,'给老宅添了'+decorating.label+'。')
  sound.fx('wood');tip('安置好了。到衣柜前可以收回。')
 }
 decorating=null;persist();return true
}
function decor(){
 const rows=[['窗边竹凳',5,12],['青花盆栽',7,26],['原木长椅',8,46],['院中花箱',11,39],['小茶桌',4,58]]
 const items=rows.map(([label,i,cost])=>({...opt(label,'home',()=>{
   closeAll();decorating={i,cost,label};tip('走到空地按互动，或直接选地面。')
  },cost+' 元 · 放下后付款'),furniture:i,disabled:s.money<cost?'钱不够':(s.home.deco||[]).length>=10?'屋里已摆满':''}))
 if(s.home.deco?.length)items.unshift(opt('收回最近一件','back',()=>{
  const item=s.home.deco.pop();s.money+=item.cost||0;return '已收回，费用一并退还。'
 }))
 return {title:'布置老宅',encounter:{kind:'decor',id:'home'},sub:'选好后在屋内摆放',items,refresh:decor}
}
function bag(openSeeds=false){
 return satchel(s,{esc,act,unavailable,clk,openSeeds,tap:()=>sound.fx('tap'),bike:()=>{closeAll();ride()}})
}
function meet(id){
 const page=socialPage(s,id)
 page.encounter={kind:'person',id}
 if(suppliers[id]&&s.town){
  page.items.unshift(opt('谈谈供货','bag',()=>supplierPage(s,id),orderStatus(s,id)))
  page.refresh=()=>meet(id)
 }
 return page
}
function directory(){
 const a=socialPage(s)
 for(const item of a.items)if(item.person){
   const id=item.person,p=personInfo(s,id)
   item.run=()=>{
    const n=walk.npcs.find(n=>n.id===id)
    if(id==='li'&&threadView(s).liAway)return {title:p.name,person:id,text:'白梨今天到柳湾试工，明早回来。'}
    if(n&&s.walk.area===n.place&&s.walk.room===n.room&&distance(s.walk,n)<80)return meet(id)
    if(id===s.home.service?.person||id===walk.guest?.person||shopView(s,'food').tables.some(t=>!t.ready&&t.person===id))return {title:p.name,person:id,text:'他在巷口食堂等你端饭。'}
    return {title:p.name,paper:'handnotes',sub:p.role+' · '+relation(s,id),person:id,text:p.desc+'\n喜欢 '+p.likes.join('、'),items:[
      opt('去找'+p.name,'pin',()=>toPlace(n?.place||'square',p.name,id),item.desc)
    ]}
   }
 }
 a.paper='residents'
 a.refresh=directory
 return a
}
const visitNotes={
 food:'周砚下班总没个准点，能不能替他留口热饭？',
 garden:'宋伯说水过不去，最末那畦总是干的。',
 inn:'有位客人天黑才到，想让他在巷口就看见灯。',
 craft:'有人想拎着篮子赶集。提把扎手可不行。',
 flower:'白梨剪下的短枝，够不够扎一小束？'
}
function enterprises(){
 const a=businessPage(s)
 a.items.forEach(o=>{
  const [id]=Object.entries(routes).find(([,v])=>v.name===o.label)
  const [place,, ,how]=trades[id],state=shopView(s,id)
  o.trade=id
  o.desc=districtNames[place]+' · '+how+'\n'+state.label+(state.last?' · '+state.last:'')
  if(s.supper&&!state.owned&&s.stageIndex===0)o.desc=visitNotes[id]+'\n'+o.desc
  o.run=()=>toPlace(place,routes[id].name,'',id)
 })
 a.text=s.supper?.seat&&!s.stageIndex&&!Object.keys(s.business.shops).length?'司机在票背写了五个地址。挑一个去，先免费试工，喜欢了再开张。':'先到店里免费试工，也可以直接开张。选一家，我会把去工位的路记在日记里。'
 a.items.push(opt('街坊供货','bag',()=>({title:'街坊供货',paper:'residents',sub:'跟着指引当面找人，交谈时打开人物页谈供货。订好后，镇报每天会有送货消息。',items:Object.keys(suppliers).map(id=>{
   const p=personInfo(s,id),a=walk.npcs.find(n=>n.id===id)
   return {...opt(p.name+' · '+suppliers[id][0],'person',()=>{
    if(a&&a.room===s.walk.room&&a.place===s.walk.area&&distance(s.walk,a)<80)return supplierPage(s,id)
    toPlace(a?.place||'home',p.name,id)
   },orderStatus(s,id)),person:id}
 })}),'见面订货，送到家里'))
 a.items.push(opt('查看总账','book',()=>({title:'经营收支',text:businessSummary(s)})))
 a.paper='businessAlbum';a.refresh=enterprises;return a
}
function townMap(){
 const j=s.journey,n=Object.keys(districtNames).filter(id=>openRoad(s,id)).length
 show({title:'柳溪镇',kind:'town',paper:'mapNotes',eyebrow:'走过 '+j.visited.length+' / '+n+' 处',sub:'朱点是你，虚线地名是没走过的路。选一处沿路前往。',body:townAtlas(s,date(s).season),
 items:[opt('查看街坊去向','person',directory),opt('在日记找线索','book',journal)]})
}
function entry(title,lines){
 if(!lines.length)return ''
 return '<section class="entry"><strong>'+esc(title)+'</strong>'+lines.map(t=>'<p>'+esc(t)+'</p>').join('')+'</section>'
}
function unfoldTicket(){
 const page=ticketPage(s,{esc,icon})
 if(!page)return
 sound.fx('letter')
 show(page)
}
function journal(){
 const j=s.journey,t=s.town,pages=journalPages(s),f=localFleck(s,s.walk.area)
 const active=walk.target?.goal||chooseGoal(s,walk.npcs,true)
 const g=active||(!s.supper&&pages.length?pageLead(s,pages[0]):null)
 const a=today(s),last=a[0]||s.daybook?.[0]
 const saved=last?[last.line,last.next].filter(Boolean):[]
 const route=walk.target?localStep(walk.target):g?.label
 const step=g?[route,g.desc].filter((x,i)=>x&&x!==motive(g)&&(i===0||x!==route)).join(' · '):''
 const resume=()=>{if(g&&!active)return toPlace(g);j.paused=false;closeAll();walk.update();persist()}
 const leads=[...personalLeads(s),...pages.map(p=>pageLead(s,p)),...storyLeads(s)]
 const others=leads.filter((p,i)=>p.id!==g?.id&&leads.findIndex(v=>v.id===p.id)===i&&
   (p.kind!=='crop'||!s.journey.harvested)&&!(p.id==='dry'&&s.dialogue.photo==='skip'))
 const browse=()=>({title:'今天还可以',paper:'destinations',sub:'只跟一条路。放下的事，随时可以回来接着做。',items:[
   opt('看看五门生意','work',enterprises,'到店亲手试一次，试工免费'),
   ...others.map(p=>({...opt(p.label,'pin',()=>toPlace(p),districtNames[p.area]+(p.desc?' · '+p.desc:'')),person:p.kind==='person'?p.id:undefined})),
   opt('去见一个人','person',directory,'看看街坊今天在哪里'),
   ...(f===undefined||s.walk.room||!s.dialogue.photo?[]:[opt('身边小事 · '+flecks[f].label,'flower',()=>toPlace({kind:'story',area:s.walk.area,id:'fleck:'+f,label:flecks[f].label}),flecks[f].intro)]),
   opt('看看小镇地图','map',townMap),opt('散步和闲趣','leaf',pastimes)
 ]})
 const history=()=>({title:'翻看手记',paper:'handnotes',body:entry('记得的事',threadText(s).split('\n').filter(Boolean)),items:[
   ...(s.week?.read?[opt('重读'+weekInfo(s).name+'的信','paper',unfoldTicket)]:[]),
   opt('近日变化','heart',()=>({title:'后来呢',body:(s.daybook||[]).map(r=>entry((r.day===s.days?'今天':(s.days-r.day)+' 天前')+(r.key==='morning'?' · 收到的消息':''),[r.line,r.next].filter(Boolean))).join('')||'从这一页开始记。'})),
   opt('往事 · '+Object.keys(t.chapters).length+' / '+longStory.length,'book',()=>({title:'这些年',text:fieldGuide(s)}),'错过的往事可以回原地补看'),
   opt('街头巷尾 · '+t.flecks.length+' / '+flecks.length,'flower',()=>({title:'街头巷尾',text:t.flecks.slice().reverse().map(i=>districtNames[flecks[i].area]+' · '+flecks[i].label+'\n'+flecks[i].outcome+'。').join('\n\n')||'留意路边的蝴蝶。'})),
   opt('这一生的片段','heart',()=>({title:'值得记住的事',body:albumPhoto(s),text:[...s.memories,...s.social.history].join('\n\n')||'日子还长。'})),
   opt('手艺与成长','leaf',profile),
   opt('翻看近日记录','book',()=>({title:'近日记录',body:'<div class="log">'+s.journal.slice(0,80).map(t=>'<p>'+esc(t)+'</p>').join('')+'</div>'}))
 ]})
 const follow=opt((j.paused?'继续指引 · ':'')+motive(g),'pin',resume,step)
 const other=opt('换件事做','leaf',browse,'找人、试工或接着看一件往事')
 const items=g?[{...follow,primary:true},other]:[{...other,primary:true},opt('回家休息','moon',rest)]
 if(j.paused&&!g)items.unshift(opt('恢复指引','pin',resume))
 if(!j.paused&&g)items.push(opt('暂时收起指引','back',()=>{walk.cancel();closeAll();persist()}))
 items.push(opt('翻看手记','book',history,'昨日的回音、相片和街坊的故事'))
 show({title:'柳溪日记',kind:'day',paper:'handnotes',eyebrow:s.mode==='life'?date(s).stage+' · '+questions[s.stageIndex]:'留在心上的事',
  body:weekStub(s,esc)+entry(last?.day!==s.days?'上一次':last?.key==='morning'?'清早有人捎话':'今天记下的',saved),items,after:albumPhoto(s)})
}
function profile(){
 return {title:s.name,paper:'handnotes',sub:date(s).age+' 岁 · '+date(s).stage,place:'home',text:skillsText(s)+'\n\n'+stageInfo(s),items:[opt('我的产业','work',enterprises),opt('街坊邻里','heart',directory)]}
}
function calendar(){
 const d=date(s)
 const strip=rules.seasons.map(k=>`<div><b>${k}</b>${[1,2,3].map(n=>`<i class="${k===d.season&&d.day===n?'today':''}">${n}</i>`).join('')}<small>${seasons[k].fair.title}</small></div>`).join('')
 const items=[opt('今日镇报','book',news),opt('人生小传','person',profile)]
 if(s.mode==='free'&&s.rules.heir)items.push(opt('交接家业','home',()=>{handover(s);persist();eventPanel()}))
 show({title:'柳溪岁时',paper:'handnotes',sub:s.name+' · '+d.age+' 岁 · 第'+d.year+'年',body:'<div class="calgrid">'+strip+'</div>',text:stageInfo(s)+'\n每季三天，第二天广场有节庆。',items})
}
function news(){
 s.home.read=s.days;updatePanel();persist();sound.fx('letter')
 const d=date(s)
 show({title:'柳溪镇报',paper:'newsSheet',eyebrow:'第'+d.year+'年 · '+d.season+d.day+'日',banner:seasonArt[d.season],text:[s.town.bulletin,...s.news].join('\n\n'),items:[opt('今日行情和街坊修缮','work',townHelp),...(festival(s)?[opt('去节庆广场','star',()=>toPlace('square'))]:[]),opt('看看街坊','person',directory)]})
}
function pastimes(){
 if(!s.dialogue.photo){tip('先安顿行李，再拿出相机和画本。');return}
 show(leisure(s,{show,go:toPlace,projects:townHelp,tip,save:persist,close:closeAll,frame:sketch=>{
  walk.render(true);mini=true
  frameScene(s,canvas,layer,sketch,line=>{
    mini=false
    if(line){closeAll();walk.update();walk.render();persist();tip(line,3600)}
    else {walk.render();refresh()}
  })
 }}))
}
function townHelp(){
 const t=s.town,market=Object.entries(t.prices).map(([key,v])=>key+' '+(v===100?'平':v>100?'↑'+(v-100)+'%':'↓'+(100-v)+'%')).join('　')
 const guest=Object.entries(t.flow).map(([id,n])=>routes[id].name+' '+['冷清','平常','热闹','旺盛'][n+1]).join('　')
 return {title:'柳溪邻里',paper:'noticeboard',sub:t.bulletin,text:'今晨行价（相对平日）\n'+market+'\n\n来客预报\n'+guest+'\n\n每季末，街坊会帮一项工程出一份工。到当地寻找木料堆，一起出力。',items:Object.entries(projects).filter(([,r])=>openRoad(s,r[1])).map(([id,[name,area,title,desc,count]])=>({...opt(name+' · '+title+'　'+(t.works[id]?'已完工':(t.work[id]||0)+'/'+count),'work',()=>toPlace({area,kind:'story',id:'life:'+id,label:title}),desc),disabled:t.works[id]?'已完工':''}))}
}
function rest(){
 if(!s.dialogue.photo){tip('先到老宅安顿行李，进屋就能休息。');return}
 const remaining=festival(s)
 const recent=today(s).filter(r=>r.key!=='morning').slice(0,2).map(r=>r.line)
 const tomorrow=nightNote(s),echo=tradeFeedback(s)
 if(echo&&!recent.some(t=>t.includes(echo)))tomorrow.push(echo)
 const stub=weekStub(s,esc,true)
 show({title:'今晚早点睡',photo:recent.length||stub?'':'home',kind:'day atNight',body:stub+entry('今天留下的',recent)+entry('睡前还惦记着',tomorrow),text:(stub?weekNight(s):'回到老宅，一觉睡到明早七点。精力会恢复，店长、作物与镇上的生活也会继续。')+(remaining?'\n还没去今天的'+seasons[date(s).season].fair.title+'。':''),
 items:[{...opt('睡到明天','moon',()=>{
   const added=closeService(s);if(added)log(s,added)
   const notice=gardenNight(s);s.home.gather=[]
   sleep(s)
   if(notice)s.news.push(notice)
   if(added)s.news.push(added)
   if(s.journey.goal?.kind==='person'&&!s.social.invite)s.journey.goal=null
   closeAll();walk.home();changeScene();sound.fx('sleep')
   if(s.event||s.ended)eventPanel()
   else {
     const change=today(s).find(r=>r.key==='morning')
     if(change)showResult('早安，'+s.name,change.line)
     else if(notice||!s.supper)tip('早安，'+s.name+'。'+(notice||s.news[0]||''),3700)
    }
 }),primary:true},opt('再逛一会儿','back',back)]})
}
function eventPanel(){
 closeAll()
 if(s.ended){
  show({title:'此生 · '+s.name,banner:'autumn',text:summary(s),locked:true,items:[
    ...(s.mode==='life'?[opt('留在柳溪 · 转自由生活','leaf',()=>freeSetup(true))]:[]),
    opt('再启一生','sun',()=>slots('new')),opt('返回标题','home',cover)
  ]});return
 }
 const e=s.event;if(!e)return
 if(e.kind==='story'){converse('event');return}
 show({title:e.title,eyebrow:'柳溪 · '+date(s).stage,banner:seasonArt[date(s).season],text:e.text,person:e.person,locked:true,
 items:e.choices.map((label,i)=>opt(label,'leaf',()=>{
  resolve(s,i);sound.fx('story')
   if(e.kind==='recap'&&s.mode==='life'){
    const id=visits[s.stageIndex],lead=nextEcho(s,id)
    if(lead){s.news.unshift('新路通了 · '+districtNames[id]+'。'+lead.label+'。');if(!s.journey.goal)s.journey.goal=lead}
   }
  if(s.ended){
    if(s.mode==='life')data.cleared=true
    data.books.unshift({title:s.name+' · '+date(s).age+' 岁',text:summary(s)})
    data.books=data.books.slice(0,24)
  }
  persist();walk.reset(s);walk.render();eventPanel()
  if(!s.event&&!s.ended)tip((e.kind==='recap'?s.news[0]:s.news.at(-1))||'新的一天开始了。')
 }))})
}


function newGame(){
 const empty=data.slots.indexOf(null)
 if(data.cleared){
  show({title:'又一年春天',items:[opt('新的人生','leaf',()=>slots('new'),'从二十五岁再次出发，五章人生'),opt('自由生活','sun',()=>freeSetup(false),'自选衰老、居民婚育与世代规则')]})
 }else if(empty<0)slots('new')
 else setup(empty)
}
function setup(idx,mode='life',config={}){
 const intro=mode==='free'?'柳溪镇的路都通了。往后的日子，自己慢慢安排。':'在城里漂了七年，退掉出租屋那天，我只装满了一只箱子。班车停在柳溪镇口，司机还没关门。'
 show({title:'春风又到柳溪',eyebrow:mode==='life'?'第一章　·　归乡':'自由生活',banner:'spring',text:intro,
  body:'<label class="field">我叫<input id="name" maxlength="8" autocomplete="off" value="小满" aria-label="名字"></label>',
  items:[{...opt('回到老宅','home',()=>{
   const name=$('name').value.trim()||'小满'
   enter(idx,create(name,mode,config,Math.floor(Math.random()*2147483646)+1),true)
  },small()?mobile.intro():'WASD 移动 · E 互动 · Shift 切换跑步'),primary:true}],mount(){
   $('name').onfocus=()=>$('name').select()
   $('name').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)layer.querySelector('.primary').click()}
  }})
}
function freeSetup(continuing){
 const keys=['playerAge','npcAge','romance','birth','death','heir']
 const labels=['主角衰老','居民衰老','居民自主恋爱','居民自主婚育','自然死亡','家族传承']
 const template=`<div class="rules"><label>生活预设<select id="preset"><option>悠闲岁月</option><option>真实人生</option><option>世代相传</option><option>自定义</option></select></label>
 ${keys.map((k,i)=>`<label>${labels[i]}<input type="checkbox" id="rule-${k}" ${[2,3].includes(i)?'checked':''}></label>`).join('')}
 <label>年龄增长<select id="speed"><option value=".5">缓慢</option><option value="1" selected>正常</option><option value="2">快速</option></select></label></div>`
 show({title:'自由生活',sub:continuing?'沿用小镇、钱物和关系，在当前存档继续。':'每个季节都有新日子，不再强制跳年。',body:template,
 text:'居民自主婚育不影响你主动恋爱和领养。关闭本人衰老可一直生活，开启后自然寿终时可按传承规则交棒。',
 mount(){
  $('preset').onchange=()=>{
   const i=$('preset').selectedIndex
   if(i<3){keys.forEach((k,j)=>$('rule-'+k).checked=i===2||(i===1&&j!==5)||[2,3].includes(j));$('speed').value='1'}
  }
  for(const el of document.querySelectorAll('.rules input,#speed'))el.onchange=()=>$('preset').selectedIndex=3
 },items:[{...opt('按此设定生活','check',()=>{
   const config=Object.fromEntries(keys.map(k=>[k,$('rule-'+k).checked]))
   config.speed=Number($('speed').value)
   if(continuing)ask('保留人生回顾，将当前存档转为自由生活。',()=>{toFree(s,config);enter(data.active,s)})
   else slots('new',config)
 }),primary:true}]})
}
function slots(kind='load',config){
 const items=data.slots.map((v,i)=>{
  const d=v&&date(v)
  const title='卷'+ordinal[i]+'  ·  '+(v?v.name:'空白')
  const run=()=>{
   if(kind==='new'){
    const begin=()=>setup(i,config?'free':'life',config)
    if(v)ask('重新开始会覆盖「'+v.name+'」的这个存档。',begin)
    else begin()
   }else if(kind==='copy'){
    const save=()=>{
     const next={...data,slots:[...data.slots],active:i}
     next.slots[i]=JSON.parse(JSON.stringify(s))
     if(!write(next)){renderDialog();tip('无法保存副本，请检查存储空间。原有存档未替换。',5000);return}
     data=next;s=next.slots[i];walk.reset(s);closeAll();tip('已另存为卷'+ordinal[i])
    }
    if(v)ask('替换卷'+ordinal[i]+'的进度？',save)
    else save()
   }else if(v)enter(i,v)
   else setup(i)
  }
  return opt(title,v?'book':'leaf',run,v?[(v.mode==='free'?'自由':d.stage),d.age+' 岁',d.season+d.day+'日',clk(v.minute),v.ended?'已完结':s&&i===data.active?'游玩中':''].filter(Boolean).join(' · '):'开始一段新生活')
 })
 if(kind==='load')items.push(opt('导出全部存档','down',backup),opt('导入存档文件','up',upload))
 show({title:({copy:'另存为',load:'我的存档',new:'选择新存档'})[kind],sub:'每次行动后自动保存 · 当前浏览器本地',items})
}
function backup(){
 try{
  const a=document.createElement('a');a.download='归乡-'+new Date().toISOString().slice(0,10)+'.json'
  a.href=URL.createObjectURL(new Blob([encode(data)],{type:'application/json'}))
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),12000)
 }catch(e){tip(e.message)}
}
function upload(){
 const f=document.createElement('input');f.type='file';f.accept='.json'
 f.onchange=async()=>{
  const file=f.files[0];if(!file)return
  try{
   if(file.size>16e6)throw Error('文件太大')
   const value=decode(await file.text())
   ask('导入会替换本机所有存档、回忆和设置。确认已备份当前进度？',()=>{
    if(!write(value)){renderDialog();tip('浏览器存储空间不足或受限，未替换原有进度。',5000);return}
    data=value;s=null;persistWarn=false;setVars();cover();tip('已读入存档。')
   },'替换本机存档')
  }catch(e){tip(e.message,5000)}
 };f.click()
}
function help(){
 return {title:'初到柳溪',place:'home',text:'沿路走走\\n用 WASD、方向键或摇杆移动，在户外按一下 Shift 开始奔跑，再按一下切回走路。手机上可在「设置 → 移动与按键」选择触屏点地行走、固定或自由摇杆。拖动调整键位，横竖屏各自保存。靠近有星光的物件或人物，按 E、空格或点互动键。遇到路牌，靠近后互动进入下一片街区。门口按互动进屋，在门垫处出去。点「找车」去老宅门左边取车，之后点「骑车」和「下车」切换。键盘可用 B，也能从行囊骑车。\\n\\n与人说话\\n路过时街坊会先打招呼。停下来互动就能聊一会儿。对话时 E 继续，A 自动，R 回顾，F 快进到需要回答的地方。日记能找回故事和指路。\\n\\n先过好今天\\n老宅右边是菜畦，靠近翻土、播种、浇水，睡一晚就能收。到河边控线钓鱼，到灶台切菜、掌火。想开店就点产业找方向，走到现场再接单。约了朋友，记得当天去见面。\\n\\n时光不等人\\n按 M 看地图，I 打开行囊，J 翻日记，L 打开闲趣，Esc 返回。信笺是人生往事，蝴蝶是当季小事，木材堆可以帮工。想看价钱和路况，读右上角的镇报。每季三天，第二天有集会。晚上十一点停止计时，点月亮回家休息。读故事和打开菜单会暂停。每章一至两年，走过五章可开启自由生活。\\n\\n存档保存在这台设备的当前浏览器。换设备或更换游戏文件前，可在设置中导出。'.replaceAll('\\n','\n')}
}
function settings(){
 const controls=[['music','音乐'],['effects','音效']]
 const body=`<div class="rules">${controls.map(([k,t])=>`<label>${t}<input type="range" min="0" max="100" id="volume-${k}" value="${Math.round(data.settings[k]*100)}"></label>`).join('')}<label>减弱动效<input type="checkbox" id="reduced" ${data.settings.reduced?'checked':''}></label></div>`
 const items=[opt('移动与按键','gamepad',mobile.settings,'触屏模式、摇杆与键位布局'),opt('游玩指引','info',help),opt('已有存档','save',()=>slots())]
 if(s)items.push(opt('保存一份副本','book',()=>slots('copy')))
 if(data.books.length)items.push(opt('旧日人生','heart',()=>({title:'旧日人生',items:data.books.map(a=>opt(a.title,'book',()=>({title:a.title,text:a.text})))})))
 if(s)items.push(opt('保存并回到标题','home',cover))
 show({title:'设置',body,items,mount(){
  for(const [k] of controls)$('volume-'+k).oninput=e=>{data.settings[k]=Number(e.target.value)/100;sound.configure(data.settings);if(!s)titleHud();persist()}
  $('reduced').onchange=e=>{data.settings.reduced=e.target.checked;setVars();persist()}
 }})
}
function command(id){
 const actions={
 continue:()=>enter(data.active,data.slots[data.active]),new:newGame,slots:()=>slots(),settings,help:()=>show(help()),
 close:()=>{if(!stack.at(-1)?.locked){if(s?.ended||s?.event)eventPanel();else closeAll()}},back,
 music:()=>{data.settings.music=data.settings.music?0:.38;sound.configure(data.settings);persist();titleHud()},
 map:townMap,calendar,bag:()=>show(bag()),profile:()=>show(profile()),social:()=>show(directory()),business:()=>show(enterprises()),
 home:()=>{if(s.walk.room==='home'){show(decor());return}toPlace('home')},
 leisure:pastimes,news,journal,week:unfoldTicket,ride:rideButton,sleep:rest,fair:()=>toPlace('square'),interact:()=>decorating?placeDecor(s.walk):walk.interact(),
 cancelGuide:()=>{if(decorating){decorating=null;liveTip='';return}walk.cancel();liveTip='';persist();tip('指引已收起，在日记里可以继续。')}
 }
 actions[id]?.()
}
// 第二根手指在部分触屏浏览器不会生成 click，独立处理这次按键。
let thumb=null
root.addEventListener('pointerdown',e=>{
 const key=e.target.closest('.touch-action,.ride-action')
 if(!key||e.isPrimary||e.pointerType!=='touch'||key.disabled||paused()||thumb)return
 thumb={key,id:e.pointerId}
 key.setPointerCapture(e.pointerId)
})
root.addEventListener('pointerup',e=>{
 if(e.pointerId!==thumb?.id)return
 const {key}=thumb
 thumb=null
 if(!paused()&&!key.disabled&&key.contains(document.elementFromPoint(e.clientX,e.clientY))){
  e.preventDefault()
  sound.fx('tap');command(key.dataset.cmd)
 }
})
for(const event of ['pointercancel','lostpointercapture'])root.addEventListener(event,e=>{
 if(thumb?.id===e.pointerId)thumb=null
})
window.addEventListener('blur',()=>{thumb=null})
root.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(loading||mini)return
 if(!b){
  if(e.target===layer)back()
  return
 }
 if(b.disabled)return
 sound.fx('tap')
 if(b.dataset.cmd){command(b.dataset.cmd);return}
 if(b.dataset.weekTrade){
  const id=b.dataset.weekTrade
  if(!Object.hasOwn(trades,id))return

  toPlace(trades[id][0],routes[id].name,'',id)
  return
 }
 if(b.hasAttribute('data-week-later')){
  if(deferTicket(s))persist()
  closeAll();tip('收进了日记。想去的时候，再翻出票根就好。')
  return
 }
 if(b.hasAttribute('data-week-lead')){
  const lead=weekLeads(s)[0]
  if(lead)toPlace(lead)
  return
 }
 if(b.dataset.room){
   const id=b.dataset.room
   if(additions[id]&&!s.town.works[id]){toPlace({area:'home',kind:'story',id:'room:home',label:'回家修缮'+roomNames[id]});return}
   toPlace({area:roomDistrict[id],kind:'story',id:'room:'+id,label:roomNames[id]});return
  }
  if(b.dataset.where){toPlace(b.dataset.where);return}
 const actionIndex=b.dataset.option??b.dataset.execute
 if(actionIndex!==undefined){
  const opt=stack.at(-1)?.items?.[Number(actionIndex)]
  if(opt)act(opt)
 }
})
for(const evt of ['pointerdown','keydown'])window.addEventListener(evt,()=>sound.unlock(),{once:true,capture:true})
window.addEventListener('keydown',e=>{
 if(mini||loading||e.repeat)return
 if(e.key==='Escape'){
  if(!layer.hidden)back()
  else if(decorating){decorating=null;liveTip=''}
  else settings()
  return
 }
 if(!s||paused())return
 if(e.ctrlKey||e.altKey||e.metaKey)return
 const k=e.key.toLowerCase()
 if(k==='b')ride()
 const cmd=({m:'map',l:'leisure',i:'bag',j:'journal',n:'social',p:'business',h:'help'})[k]
 if(cmd)command(cmd)
})
window.addEventListener('pagehide',()=>{if(s)persist()})
document.addEventListener('visibilitychange',()=>{if(s&&document.hidden){walk.clear();persist()}})
setInterval(()=>{if(s&&!paused())persist()},12000)
cover()

