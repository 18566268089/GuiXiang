import {date,resolve,spend,log} from './engine.mjs'
import {world,chapters} from './world-data.mjs'
import {spokenTalk,spokenStory,residents,personInfo} from './social.mjs'
import {bindGoodsArt,drawing} from './satchel.mjs'
import {districtScene,districtKeys,act,me,scene,printScene} from './dialogue-scenes.mjs'
import {chapterScene} from './dialogue-chapters.mjs'
import {villageScene,known,sideStory,giftScene} from './dialogue-village.mjs'
import {albumPhoto} from './dialogue-photo.mjs'
import {finishCalendar,newStory,threadPlace} from './thread.mjs'
import {familyScene,finishFamily} from './dialogue-family.mjs'
import {validEncounters,rememberEncounter} from './dialogue-shop.mjs'
import {meeting} from './week-memory.mjs'
export {albumPhoto}
export {greeting} from './dialogue-village.mjs'
export {photoLocation} from './social.mjs'

const choices={
  photo:['','shoes','tree','skip'],print:['','keep','later','driver','pass'],he:['','help','watch'],
  cloth:['','yellow','blue'],sound:['','market','oar','cloth','reed'],route:['','map','steps'],
  seat:['','table','names'],meal:['','noodle','special'],welcome:['','walk','chair'],
  signboard:['','address','chair'],message:['','home','rest']
}
const everyday=['opening','gate','shoes','tree','skip','dry','paper',...Object.keys(districtKeys)]
const archiveKeys=[...everyday,'driver','postponed','weekMet',...Array.from({length:15},(_,i)=>'chapter'+i)]
const record=x=>x&&typeof x==='object'&&!Array.isArray(x)
const natural=x=>Number.isSafeInteger(x)&&x>=0
// 注册的是脚本工厂，存档中仍只有命名空间、片段 ID 与读到的位置。
const providers=new Map()
export function registerDialogue(prefix,provider){
  if(!/^[a-z][a-z0-9_-]*$/i.test(prefix)||['gift','npc','story','photo','family'].includes(prefix)||
    typeof provider?.script!=='function'||typeof provider.finish!=='function')throw new TypeError('对白脚本接口不完整')
  providers.set(prefix,provider)
}
function extension(s,key){
  const cut=key.indexOf(':')
  const provider=providers.get(key.slice(0,cut))
  if(!provider||cut<1||key.length>150)return null
  const id=key.slice(cut+1),card=provider.script(s,id)
  if(!card||!Array.isArray(card.lines)||!card.lines.length)return null
  return {title:card.title||'柳溪',lines:card.lines,choices:card.choices||[],provider,id}
}
export function dialogueState(s,legacy=false) {
  if(!s.dialogue)s.dialogue={
    legacy,opening:legacy,gate:legacy,photoDay:0,seen:{},talks:{},paused:{},pending:null,auto:true,
    ...Object.fromEntries(Object.keys(choices).map(k=>[k,''])),photo:legacy?'skip':''
  }
  return s.dialogue
}
export const activeDialogue=s=>s?.dialogue?.pending?.key||''

function script(s,key){
  const d=s.dialogue
  if(key==='event'){
    if(s.event?.kind!=='story')return null
    const a=chapterScene(s,d)
    if(s.event.part>0&&s.echo&&d.seen['chapter'+(s.stageIndex*3+s.event.part-1)])a.lines.unshift(act(s.echo))
    return a
  }
  if(s.event||s.ended)return null
  if(/^(npc|story|gift):li(:|$)/.test(key)&&threadPlace(s,'li')==='away')return null
  if(key.startsWith('family:'))return familyScene(s,key)
  if(providers.has(key.split(':')[0]))return extension(s,key)
  if(key==='photo:qiao'){
    if(s.generation!==1||s.social.byId.qiao.arrival||!d.photo||d.photo!=='skip'&&d.print!=='later')return null
    return {...printScene(date(s),d.photo==='skip'?{...d,legacy:true,print:''}:d,false),photoTalk:true}
  }
  if(key.startsWith('npc:')){
    const id=key.slice(4)
    if(!known(id))return null
    const card=villageScene(s,d,id),memory=meeting(s,id)
    if(memory&&card.subject!==undefined){
      card.lines.unshift([id,memory.say],me(memory.reply))
      card.weekMet=true
    }
    return card
  }
  if(key.startsWith('story:')){
    const id=key.slice(6)
    if(!known(id))return null
    const card=sideStory(s,id)
    if(!card||card.cost+s.minute>world.bedtime)return null
    return card
  }
  if(key.startsWith('gift:')){
    const [,id,name,...rest]=key.split(':')
    if(!known(id)||rest.length)return null
    return giftScene(s,id,name)
  }
  if(!everyday.includes(key))return null
  if(s.mode!=='free'&&s.stageIndex<districtKeys[key]&&key!=='radio')return null
  if(key==='opening'&&d.opening||key==='gate'&&d.gate)return null
  if(['shoes','tree','skip'].includes(key)&&(!d.gate||d.photo))return null
  if(key==='dry'&&!d.photo)return null
  if(key==='dry'&&s.walk?.area==='river'&&!residents(s,'river').includes('qiao')&&!s.social.byId.qiao.arrival){
    return {...scene('绳上的木夹',[act('木夹底下压着一张纸条。'),act('“我去忙一会儿。相纸都在我包里，来找我就好。”')]),away:true}
  }
  if(key==='radio'&&!d.sound&&s.walk?.room)return scene('窗边的收音机',[
    act('旋钮拧过一格，锣鼓点从杂音里穿出来。'),
    me('是周医生常哼的那折戏。'),act('茶杯里的水，跟着鼓点晃了晃。')
  ])
  return districtScene(s,d,key,date(s))
}

// 仅保存脚本索引，台词由地点、章次和未改变的世界状态重建。拒绝伪造跳章或越界选项。
export function validDialogue(s) {
  if(s.dialogue===undefined)return true
  const d=s.dialogue
  if(!record(d)||!record(d.seen)||!record(d.talks)||!natural(d.photoDay)||d.photoDay>s.days||
    !['legacy','opening','gate','auto'].every(k=>typeof d[k]==='boolean')||
    !Object.keys(choices).every(k=>choices[k].includes(d[k]))||
    !Object.entries(d.seen).every(([k,v])=>archiveKeys.includes(k)&&v===true))return false
  if(d.photo&&!d.gate||d.print&&!d.photo||d.sound==='cloth'&&!d.cloth)return false
  if(d.seen.weekMet&&!s.week?.read)return false
  if(d.photoAge!==undefined&&!natural(d.photoAge)||!validEncounters(d.shop))return false
  if(d.paused!==undefined&&(!record(d.paused)||!Object.entries(d.paused).every(([id,r])=>
    known(id)&&record(r)&&natural(r.day)&&natural(r.position)&&r.position<40&&
    (r.scene===undefined||typeof r.scene==='string'&&r.scene.length<128))))return false
  for(const [id,item] of Object.entries(d.talks)){
    if(!known(id)||!record(item)||![0,1,2,3,'box','table','shop'].includes(item.subject)||
      ![0,1].includes(item.answer)||!['','box','table'].includes(item.meal)||
      !natural(item.generation)||!natural(item.arrival))return false
  }
  const p=d.pending
  if(p===null)return true
  if(!record(p)||typeof p.key!=='string'||!natural(p.position)||!Number.isInteger(p.option)||p.option< -1)return false
  try{
    const a=script(s,p.key)
    if(!a||p.option>=a.choices.length||a.giftPicker&&p.option!==-1||a.gift&&p.option===1)return false
    return p.option<0?p.position<a.lines.length:p.position>=a.lines.length&&p.position<=a.lines.length+a.choices[p.option].reply.length
  }catch{return false}
}

// 交谈中途送礼、去店里做饭或听往事后，同一人的开场可能已经变了。
const bookmark=a=>[a.title,a.subject,a.lines.length].join('/')
export function startDialogue(s,key){
  const d=dialogueState(s)
  if(d.pending)return d.pending.key===key
  if(typeof key!=='string')return false
  const a=script(s,key)
  if(!a)return false
  const id=key.startsWith('npc:')?key.slice(4):''
  const paused=d.paused?.[id]
  const position=paused?.day===s.days&&paused.scene===bookmark(a)?Math.min(paused.position,a.lines.length-1):0
  if(paused)delete d.paused[id]
  d.pending={key,position,option:-1}
  return true
}
function memory(s,text){
  const line=date(s).age+' 岁 · '+text
  s.memories.push(line)
  if(s.memories.length>world.memoryLimit)s.memories.shift()
  log(s,line)
}
function finish(s,a,p){
  const d=s.dialogue,key=p.key,i=p.option,answer=a.choices[i]
  const patch={...a.patch,...answer?.patch}
  const note=answer?.note||a.note
  d.pending=null
  if(a.family){
    finishFamily(s,a,i)
    return {key,done:true,next:''}
  }
  if(a.provider){
    a.provider.finish(s,a.id,i)
    return {key,done:true,next:''}
  }
  if(key==='event'){
    const stage=s.stageIndex,part=s.event.part
    const idx=Math.max(0,Math.min(i,1))
    const old=chapters[stage].story[part]
    const ordinal=stage*3+part
    const line=(newStory(s)?a.title:old.title)+' · '+(note||a.lines.at(-1)[1])
    resolve(s,idx)
    finishCalendar(s,ordinal,idx)
    // 先到现场做过的选择和第三种录音均可能与旧的两项文字不同。统一校正日记、回忆和尾声。
    if(note||!a.choices.length||i>1){
      s.news[0]=line
      s.echo=''
      const dated=part===2?date(s).age+' 岁 · '+line:line
      if(part===2)s.memories[s.memories.length-1]=dated
      s.journal[0]=s.journal[0].split('　')[0]+'　'+dated
    }
    d.seen['chapter'+ordinal]=true
  }else if(a.gift&&i===0){
    if(!a.gift.disabled&&!spend(s,a.gift))log(s,a.gift.run())
  }else if(key.startsWith('story:')){
    const item=a.story.items[i]
    if(item&&!item.disabled&&!spend(s,item))log(s,item.run())
  }else if(key.startsWith('npc:')&&a.subject!==undefined&&answer){
    const id=key.slice(4),r=s.social.byId[id]
    const item=spokenTalk(s,id,r.name+' · '+answer.label+'　'+answer.reply[0][1])
    if(item&&!item.disabled&&!spend(s,item)){
      log(s,item.run())
      d.talks[id]={generation:s.generation,arrival:r.arrival,subject:a.subject,answer:i,meal:a.meal}
      if(a.weekMet)d.seen.weekMet=true
      rememberEncounter(s,d,id,a,answer)
      if(note)memory(s,note)
    }
  }else if(note)memory(s,note)
  if(d.print==='later'&&i===1&&a.photoTalk)d.seen.postponed=true
  if(patch.photo){d.photoDay=s.days;d.photoAge=date(s).age}
  if(patch.driver){d.seen.driver=true;delete patch.driver}
  Object.assign(d,patch)
  // 旧店的戏曲与试播前的询问都不算听过采风录音。
  if(!a.away&&everyday.includes(key)&&(key!=='radio'||d.sound))d.seen[key]=true
  if(a.photoTalk)d.seen.dry=true
  if(patch.print==='later'&&d.photo==='shoes'&&s.social.invite?.id==='qiao'&&s.social.invite.day===s.days&&s.walk?.area==='river')s.social.invite.done=true
  return {key,done:true,next:''}
}

function transcript(a,p){
  const out=a.lines.slice()
  if(p.option!==-1){
    const b=a.choices[p.option]
    out.push(b.label.startsWith('（')?act(b.label.slice(1,-1)):me(b.label),...b.reply)
  }
  return out
}
export function dialogueView(s){
  const p=s.dialogue?.pending
  if(!p)return null
  const a=script(s,p.key)
  if(!a)return null
  const lines=transcript(a,p)
  const wait=p.option===-1&&p.position===a.lines.length-1&&a.choices.length>0
  const id=p.key.startsWith('npc:')?p.key.slice(4):''
  const [speaker,text]=lines[p.position]
  const story=id&&p.option<0&&spokenStory(s,id)
  const showStory=story&&s.minute+story.items[0].time<=world.bedtime
  // 只传递可显示的礼物信息。顺序完全沿用当次脚本，交付和结算仍由 advanceDialogue 处理。
  const gift=wait&&(a.giftPicker||a.gift)?{
    recipient:p.key.split(':')[1],offer:a.gift?.label,items:a.items?.map(o=>o.label)
  }:null
  return {key:p.key,id,title:a.title,speaker,text,history:lines.slice(0,p.position+1),
    gift,
    options:wait?a.choices.map(x=>x.label):[],cost:wait?a.cost:0,energy:wait?a.energy||0:0,
    last:p.position===lines.length-1&&!wait,auto:s.dialogue.auto,
    photo:id==='qiao'&&p.option<0&&!a.photoTalk&&s.generation===1&&!s.social.byId.qiao.arrival&&
      (s.dialogue.photo==='skip'?'补拍':s.dialogue.print==='later'?'取相片':''),
    story:showStory?story.title:'',chosen:p.option>=0}
}

// 回顾、自动与快进均只推进已经确定的台词。立约或回答时始终等待玩家。
export function advanceDialogue(s,command='next'){
  const d=s.dialogue,p=d?.pending
  if(!p)return null
  const a=script(s,p.key)
  if(!a)return null
  const v=dialogueView(s)
  if(command==='auto'){d.auto=!d.auto;return dialogueView(s)}
  if(v.id&&p.option===-1&&['social','gift','leave','photo','story'].includes(command)){
    d.paused??={}
    d.paused[v.id]={day:s.days,position:p.position,scene:bookmark(a)}
  }
  if(typeof command==='number'){
    if(!natural(command)||command>=v.options.length)return v
    if(a.giftPicker||a.gift&&command===1){
      const id=p.key.split(':')[1]
      d.pending=null
      startDialogue(s,'gift:'+id+(a.giftPicker?':'+a.items[command].label:''))
    }else{p.option=command;p.position++}
  }else if(command==='photo'&&v.photo){
    d.pending=null
    startDialogue(s,'photo:qiao')
  }else if(command==='gift'&&v.id&&p.option===-1){
    d.pending=null
    startDialogue(s,'gift:'+v.id)
  }else if((command==='social'||command==='story')&&v.id){
    if(command==='story'&&v.story){
      d.pending=null;startDialogue(s,'story:'+v.id)
    }else if(command==='social'){
      if(p.option!==-1)finish(s,a,p)
      d.pending=null
      return {done:true,key:v.key,next:'social'}
    }
  }else if(command==='leave'&&p.key!=='event'&&!['opening','gate','shoes','tree','skip'].includes(p.key)){
    if(p.option!==-1)return finish(s,a,p)
    d.pending=null
    return {done:true,key:v.key,next:''}
  }else if(command==='next'||command==='fast'){
    if(v.options.length)return v
    if(command==='fast'&&p.option===-1&&a.choices.length)p.position=a.lines.length-1
    else if(command==='fast'||v.last)return finish(s,a,p)
    else p.position++
  }
  return dialogueView(s)
}

// 只在浏览器挂载时访问 DOM。脚本和进度可在无视图环境中保存、恢复与测试。
const mounts=new WeakMap()
const escapeText=x=>String(x??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]))
export function mountDialogue(s,layer,{persist=()=>{},done=()=>{},portrait=()=>'',fx=()=>{}}={}){
  if(!activeDialogue(s))return false
  mounts.get(layer)?.()
  const root=layer.closest('#root'),hud=root?.querySelector('#hud')
  const wasBlocked=root?.classList.contains('blocked'),wasInert=hud?.inert
  root?.classList.add('blocked')
  if(hud)hud.inert=true
  layer.hidden=false
  layer.classList.add('storyLayer')
  let timer,review=false,closed=false,pocketScroll=0
  const who=id=>id==='@'?s.name:id?s.social.byId[id]?.name||id:''
  const button=(cmd,label,hint='',cls='')=>'<button type="button" class="'+cls+'" data-tale="'+cmd+'" title="'+escapeText(hint)+'">'+escapeText(label)+'</button>'
  function replies(v){
    const answers=v.options.map((o,i)=>button(i,o,(i+1)+' · '+o,'storyAnswer')).join('')
    if(v.gift?.items){
      const {items,recipient}=v.gift
      const {likes}=personInfo(s,recipient)
      const goods=items.map((name,i)=>{
        const liked=likes.includes(name)
        const hint=escapeText(v.options[i]+(liked?' · '+who(recipient)+'喜欢':''))
        return `<button type="button" class="storyGift" data-tale="${i}" aria-label="${hint}" title="${hint}">
          ${drawing(name)}<b>${escapeText(name)}</b><small>×${s.bag[name]}</small>
          ${liked?'<em>喜欢</em>':''}</button>`
      }).join('')
      return '<div class="storyPocket">'+goods+'</div>'
    }
    if(v.gift?.offer)return '<div class="storyOffer">'+drawing(v.gift.offer)+'<div class="storyOptions">'+answers+'</div></div>'
    const bill=v.cost?'<small>相处 '+v.cost+' 分钟 · 精力 '+v.energy+'</small>':''
    return '<div class="storyVoice">'+bill+'<b>'+escapeText(s.name)+'</b></div><div class="storyOptions">'+answers+'</div>'
  }
  function unmount(){
    if(closed)return
    closed=true;clearTimeout(timer)
    window.removeEventListener('keydown',press,true)
    document.removeEventListener('visibilitychange',visibility)
    layer.removeEventListener('click',click)
    layer.classList.remove('storyLayer')
    layer.replaceChildren();layer.hidden=true
    if(!wasBlocked)root?.classList.remove('blocked')
    if(hud)hud.inert=wasInert
    mounts.delete(layer)
  }
  function go(cmd){
    if(closed||!activeDialogue(s))return
    if(cmd==='review'){review=!review;render();return}
    if(review)return
    const r=advanceDialogue(s,cmd)
    if(!r)return
    persist()
    if(r.done){unmount();done(r.key,r.next);return}
    if(typeof cmd==='number')fx('tap')
    render()
  }
  function click(e){
    e.stopPropagation()
    const b=e.target.closest('[data-tale]')
    if(!b)return
    const cmd=b.dataset.tale
    go(/^\d+$/.test(cmd)?Number(cmd):cmd)
  }
  function press(e){
    if(closed||e.ctrlKey||e.altKey||e.metaKey)return
    const k=e.key.toLowerCase()
    const cmd=({r:'review',a:'auto',f:'fast',e:'next',enter:'next',' ':'next',escape:review?'review':'leave'})[k]
    const digit=/^[1-9]$/.test(k)
    if(!cmd&&!digit)return
    if((k==='enter'||k===' ')&&document.activeElement?.matches('[data-tale]'))return
    e.stopImmediatePropagation();e.preventDefault()
    if(!e.repeat)go(digit?Number(k)-1:cmd)
  }
  function visibility(){
    if(document.hidden)clearTimeout(timer)
    else render()
  }
  function render(){
    clearTimeout(timer)
    pocketScroll=layer.querySelector('.storyPocket')?.scrollTop??pocketScroll
    const v=dialogueView(s)
    if(closed||!v)return
    const wait=!!v.options.length
    const name=who(v.speaker)
    const face=v.gift?portrait(v.gift.recipient):known(v.speaker)?portrait(v.speaker):''
    const toolbar=button('review',review?'返回对白':'回顾','R')+(review?'':[
      button('auto',v.auto?'自动中':'手动','A · 切换自动或手动',v.auto?'on':''),
      !wait&&button('fast','快进','F · 到回答处或结束'),
      v.id&&!v.chosen&&button('gift','递礼','打开行囊挑一件礼物','storyAct'),
      v.id&&button('social','来往','送礼、邀约、回忆与感情','storyAct'),
      v.photo&&button('photo',v.photo),
      v.id&&v.story&&button('story','听往事',v.story),
      v.key!=='event'&&!['opening','gate','shoes','tree','skip'].includes(v.key)&&button('leave',v.gift?'收回':v.chosen?'结束':'先走','Esc')
    ].filter(Boolean).join(''))
    const history=review?'<div class="storyHistory" tabindex="0">'+v.history.map(([person,text])=>'<p><b>'+escapeText(who(person))+'</b>'+escapeText(text)+'</p>').join('')+'</div>':''
    const text='<div class="storySpeaker">'+escapeText(name||v.title)+'</div><div class="storyText">'+escapeText(v.text)+'</div>'
    const spoken='<div class="storyTalk">'+face+'<div class="storyLine">'+text+'</div></div>'
    const status=wait?'':v.last?'离开':'继续'
    const main=wait?spoken:'<button type="button" class="storyNext" data-tale="next" aria-label="'+status+'">'+spoken+'<span class="storyMore" aria-hidden="true">'+status+'  ›</span></button>'
    const options=wait?replies(v):''
    const print=['相纸的背面','多出来的一笔','取相片'].includes(v.title)&&(wait||v.chosen)
    const photo=print?albumPhoto(s,true):v.key==='treeBack'||v.key==='event'&&s.stageIndex===4&&s.event.part!==1?albumPhoto(s):''
    layer.innerHTML='<section class="storyCard" role="dialog" aria-modal="true" aria-label="'+escapeText(v.title)+'"><div class="storyBar">'+toolbar+'</div>'+
      (review?history:photo+'<div class="storyContent" aria-live="polite">'+main+options+'</div>')+'</section>'
    if(v.gift&&!review){
      bindGoodsArt(layer.querySelector('.storyContent'))
      const pocket=layer.querySelector('.storyPocket')
      if(pocket)pocket.scrollTop=pocketScroll
    }
    if(review){
      const el=layer.querySelector('.storyHistory')
      el.scrollTop=el.scrollHeight
    }else if(!wait&&v.auto&&!document.hidden&&!(v.id&&v.last&&!v.chosen)){
      const quick=['opening','gate'].includes(v.key)
      timer=setTimeout(()=>go('next'),Math.min(5100,(quick?950:1400)+v.text.length*(quick?55:78)))
    }
  }
  layer.addEventListener('click',click)
  window.addEventListener('keydown',press,true)
  document.addEventListener('visibilitychange',visibility)
  mounts.set(layer,unmount)
  persist();render()
  return true
}
