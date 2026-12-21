import {arcLeads} from './trade-arcs.mjs'
import {supperLeads,firstPhone,inOpening} from './homecoming.mjs'
import {ticketReady} from './week-ticket.mjs'
import {weekLeads} from './week-state.mjs'
import {threadLeads} from './thread.mjs'
import {longStory} from './long-story.mjs'
import {catalog} from './shop-catalog.mjs'
import {roomDistrict,roomNames} from './lanes.mjs'
import {additions,projects} from './town.mjs'
import {nextPage} from './chronicle.mjs'
import {localFleck} from './flecks.mjs'
import {branches,bridgeClosed,districtNames,chapters,adjacent,directions,openRoad,visits} from './lanes.mjs'
import {routes} from './business-data.mjs'
import {plotState} from './gardening.mjs'

export const trades={
 food:['street','street','food','走到左侧的灶台'],
 garden:['farm','','garden','田边看看水渠'],
 craft:['street','workshop','workshop','走到开料台'],
 inn:['tea','tea','inn','看看靠窗的客床'],
 flower:['market','','flower','到花摊前挑枝'],
}
export const echoes={
 station:[['bench','车站那位迷路的姑娘'],['sign','看看站牌有何变化']],
 dye:[['seam','去布行后门问问旧钥匙'],['drawer','打开缝纫机的抽屉'],['dye','到染院挑一块布']],
 ferry:[['record','找带录音机的学生'],['reeds','到芦苇荡听一听'],['radio','去广播站听录音']],
 school:[['bowl','找那只青边碗'],['cook','见一见禾师傅'],['desk','在公共食堂坐一坐']],
 post:[['letter','陪背箱的年轻人问路'],['post','问问驿站的老邮差'],['ridge','一起走到山脊路牌前']],
}
export function nextEcho(s,area){
 const d=s.dialogue
 const pair=echoes[area]?.find(([key])=>!d.seen[key])
 if(!pair)return null
 return {area,kind:'story',id:pair[0],label:pair[1]}
}
export const mark=(area,label=districtNames[area],person='',shop='')=>({
 area,label:label||districtNames[area],id:shop||person||area,kind:shop?'shop':person?'person':'place'
})
export const clue=(area,id,label)=>({kind:'story',area,id,label})
const firstCrop={kind:'crop',id:'0',area:'home',label:'摘下右边的时蔬'}
export function storyLeads(s){
 const d=s.dialogue,out=[]
 if(!d.photo)return [clue('home',d.gate?'tree':'gate',d.gate?'放在树下，或进屋':'去老宅门前见白梨')]
 if(!d.legacy&&!d.seen.dry)out.push(clue('river','dry','去河埠看看晾着的相纸'))
 if(!s.journey.harvested&&plotState(s,0).state==='ready')out.push(firstCrop)
 if(!d.he&&s.stageIndex===0)out.push(clue('square','paper','戏台边的纸被风吹走了'))
 if(openRoad(s,'post')&&!d.seen.treeBack)out.push(clue('home','treeBack','回到当年的树下'))
 for(const id of [...visits].reverse()){
  if(openRoad(s,id)&&nextEcho(s,id))out.push(nextEcho(s,id))
 }
 return out
}
export function pageLead(s,page){
 if(!page)return null
 const i=+page.id.slice(6),row=longStory[i],phone=i===0&&firstPhone(s)
 return {...page,room:phone?'home':'',why:phone?'旧手机又亮了':row.title,
  label:phone?'到书桌读未投递的信':'找'+row.prop,desc:row.intro}
}
export function buyList(s,source){
 const p=s.business.plan
 if(!p)return null
 const missing=Object.entries(p.needs).filter(([k,n])=>n>(s.bag[k]||0)).map(([k,n])=>k+' ×'+(n-(s.bag[k]||0)))
 const label=catalog(p.id)[p.index].label
 if(source&&source!=='market'&&missing.length){
  return {kind:'supply',id:source,area:source,why:'备好'+label+'的料',label:'去'+districtNames[source]+'找'+missing[0],desc:'亲手采买或采集，早市也卖这些材料。'}
 }
 if(missing.length)return {kind:'supply',id:'stock',area:'market',why:'备好'+label+'的料',label:'逛集市 · 缺'+missing[0],desc:'买菜和日用品 · 还差'+missing.join('、')+'。买齐后回工位。'}
 return {...mark(trades[p.id][0],routes[p.id].name,'',p.id),why:'给客人做'+label,desc:'备齐了，回'+routes[p.id].name+'。'}
}
export const personalLeads=s=>[...threadLeads(s),...arcLeads(s),...weekLeads(s),...supperLeads(s)]
function familyGoal(s,npcs){
 const family=threadLeads(s),moments=supperLeads(s),trades=arcLeads(s)
 const a=s.supper,d=s.dialogue
 const step=k=>a[k+'LaterDay']===s.days?null:moments.find(g=>g.id==='supper:'+k)
 const today=family.find(o=>['watch','meet','supper'].includes(o.id.slice(7)))
 if(today)return today
 if(step('wash'))return step('wash')
 if(trades.length)return trades[0]
 const invite=s.social.invite
 if(s.days>0&&invite&&!invite.done){
  const n=npcs.find(o=>o.id===invite.id)
  if(n)return {...mark(n.place,'去找'+n.name,n.id),room:n.room,why:n.name+'今天约了我',desc:'当面交谈，打开人物页赴约。'}
 }
 const [week]=weekLeads(s)
 if(week)return week
 if(family.length)return family[0]
 if(inOpening(s)){
  if(step('cook')){
   if(!s.journey.harvested&&!s.walk.room&&s.walk.area==='home'&&plotState(s,0).state==='ready')
    return {...firstCrop,why:'白梨在家等我吃饭',desc:'右边菜畦有一把时蔬，也能直接进屋，用白梨备的菜。'}
   return step('cook')
  }
  if(!s.days)return step('bowl')||pageLead(s,nextPage(s))
  // 票背由 HUD 接手，让玩家先挑一门手艺，保留日记里其余线索。
  if(ticketReady(s))return null
  if(step('print'))return step('print')
  if(s.days===1){
   if(step('ticket'))return step('ticket')
   if(step('bowl'))return step('bowl')
   if(a.walk==='bag')return null
   if(d.photo==='skip'||d.seen.dry){
    if(step('walk'))return step('walk')
   }else{
    const who=npcs.find(o=>o.id==='qiao')
    return who&&who.place!=='river'?mark(who.place,'找小桥取相片','qiao'):{...clue('river','dry','到河埠取相片'),why:'小桥把那天洗出来了'}
   }
  }
  if(s.days===2&&!s.weekTicket&&step('ticket'))return step('ticket')
  if(s.days===2&&step('walk'))return step('walk')
 }
 const page=nextPage(s),extra=nextEcho(s,visits[s.stageIndex])
 if(extra&&s.stageIndex>0)return extra
 return pageLead(s,page)
}
export function chooseGoal(s,npcs=[],preview=false){
 const j=s.journey,d=s.dialogue
 let chosen=j.goal
 if(chosen?.kind==='story'&&/^(supper|thread|trade|week):/.test(chosen.id)||chosen?.kind==='shop'&&chosen.why&&!s.business.plan){
  const k=chosen.id.replace(/^trade:/,'')
  chosen=j.goal=personalLeads(s).find(g=>g.id===chosen.id||g.id==='trade:'+k||g.kind==='shop'&&g.id===k)||null
 }
 if(chosen?.id==='chron:0'&&s.supper&&chosen.room!==(firstPhone(s)?'home':''))chosen=j.goal=pageLead(s,chosen)
 if(chosen?.kind==='story'){
  const id=chosen.id
  if(id.startsWith('chron:')&&nextPage(s,Math.floor(+id.slice(6)/10))?.id!==id||
     id.startsWith('fleck:')&&'fleck:'+localFleck(s,chosen.area)!==id||
     id.startsWith('life:')&&s.town.works[id.slice(5)])j.goal=null
  if(id==='bike'&&s.home.bike)j.goal=null
  if(d.photo&&['gate','tree','shoes','skip'].includes(id)||id==='paper'&&(d.he||s.stageIndex>0)||id==='dry'&&(d.legacy||d.seen.dry&&d.print!=='later'))j.goal=null
 }
 if(j.paused&&!preview)return null
 if(!d.photo&&d.gate&&chosen?.id==='tree')return chosen
 if(!d.photo)return {...clue('home',d.gate?'shoes':'gate',d.gate?'门槛或树下放箱 · 也可进屋':'到院门前见白梨'),why:d.gate?'把行李安顿好':'白梨在老宅门前等我'}
 if(s.home.service?.person==='yan'&&s.home.service.fresh&&s.arcs?.food?.phase==='work'&&s.arcs.food.choice===0)
  return {area:'street',room:'street',kind:'serve',why:'答应给周砚留一份',id:'box',label:'门边矮柜 · 给周砚装盒'}
 if(s.home.service)return {area:'street',room:'street',kind:'serve',why:'给'+(s.home.service.guest||'客人')+'送餐',id:s.home.service.table===2?'hall2':'hall',label:s.home.service.table===2?'右边二号桌 · 端菜上桌':s.home.service.fresh?'左边堂食 · 右边装盒':s.home.service.step==='tidy'?'客桌清台':'把菜端到左边客桌'}
 if(inOpening(s)&&(s.supper.meal==='carry'||s.supper.walk==='carry')){
  const step=s.supper.walk==='carry'&&(s.supper.meal!=='carry'||s.walk.area==='river')?'bank':'table'
  return supperLeads(s).find(g=>g.id==='supper:'+step)
 }
 const selected=j.goal
 if(selected){
  if(selected.kind==='shop'&&s.business.plan?.id===selected.id){
   const p=s.business.plan,item=selected.ingredient
   const missing=item&&p.needs[item]>(s.bag[item]||0)
   return buyList(s,missing?selected.source:'')
  }
  if(selected.kind==='shop'&&selected.id===s.weekTicket?.pick&&!s.business.trials?.[selected.id]&&!s.business.shops[selected.id]){
   return {...selected,why:'去'+routes[selected.id].name+'免费试工',desc:trades[selected.id][3]+'，店里备好了材料。'}
  }
  if(selected.kind==='person'){
   const who=npcs.find(n=>n.id===selected.id)
   if(who)return {...selected,area:who.place,room:who.room||''}
   j.goal=null
  }else if(selected.kind==='story'&&d.seen[selected.id]&&selected.id!=='dry'){
   j.goal=nextEcho(s,selected.area)
  }else if(selected.kind==='crop'&&j.harvested)j.goal=null
  else return selected
  if(j.goal)return j.goal
 }
 if(s.business.plan)return buyList(s)
 if(s.supper&&s.mode==='life')return familyGoal(s,npcs)
 if(arcLeads(s).length)return arcLeads(s)[0]
 if(s.mode==='free'||d.legacy)return null
 if(s.stageIndex>0)return nextEcho(s,visits[s.stageIndex])||nextPage(s)
 if(s.days<=2&&!j.harvested&&plotState(s,0).state==='ready'&&s.walk.area==='home')return firstCrop
 if(!d.seen.dry&&s.days<=2){
  const who=npcs.find(o=>o.id==='qiao')
  return who&&who.place!=='river'?mark(who.place,'找小桥取相片','qiao'):clue('river','dry','到河埠看相片')
 }
 return nextPage(s)||null
}
export function waypoint(s,npcs,objects){
 const goal=chooseGoal(s,npcs)
 if(!goal)return null
 const p=s.walk,here=p.area
 const {kind,area,id}=goal
 const trade=kind==='shop'?trades[id]:null
 let o,label=goal.label,short=label
 const interior=id.startsWith('room:')?id.slice(5):''
 const room=trade?.[1]??goal.room??interior
 if(interior&&here===area&&p.room===interior){s.journey.goal=null;return null}
 if(interior&&here===area&&p.room==='home'&&additions[interior]){
  o=objects.find(a=>a.type===interior);short=label=roomNames[interior]
 }else if(p.room&&p.room!==room){
  o=objects.find(a=>a.type==='exit');short='出门';label='先出门 · '+districtNames[area]
 }else if(area!==here){
  const to=directions(s,here,area)[1]
  o=objects.find(a=>a.type==='gate'&&a.id===to)
  if(!o||o.locked)return null
  short=o.sign;label=short+(area!==to?' · 往'+districtNames[area]:'')
 }else if(room&&!p.room){
  o=objects.find(a=>a.type==='enter'&&a.id===(additions[room]?'home':room));short=label=o?.label
  if(room==='home'&&id==='supper:cook')label=s.journey.harvested?'菜有了，进老宅找灶台':'进老宅找右侧灶台'
 }else if(kind==='supply'){
  o=objects.find(a=>a.type===area)
  if(area!=='market'&&o)label=o.label+' · '+goal.label.split('找').at(-1)
 }
 else if(kind==='place'){
  o=objects.find(a=>a.type==='visit')||objects.find(a=>a.type===area)||objects.find(a=>a.type==='enter'||a.type==='story')
 }else if(kind==='person')o=objects.find(a=>a.type==='npc'&&a.id===id)
 else if(kind==='story'){
  o=objects.find(a=>id==='bike'?a.type==='bike':a.type==='story'&&a.id===id);short=o?.label
  if(id==='supper:cook')label='右侧灶台 · 拌一碟菜'
 }else if(kind==='crop')o=objects.find(a=>a.type==='plot'&&a.index===0)
 else if(trade){
  o=objects.find(a=>a.type===trade[2]);short=label=trade[3]
 }else if(kind==='serve'){
  o=objects.find(a=>a.type===id);short=id==='box'?'装盒':id==='hall2'?'右桌':'堂食'
 }
 if(!o)return null
 if(kind==='place'&&here===area&&!p.room&&Math.hypot(o.x-p.x,o.y-p.y)<72){s.journey.goal=null;return null}
 return {x:o.x,y:o.y,object:o,label,short,goal}
}
export function gates(s,area){
 const here=s.walk.area
 return adjacent(here).map(id=>{
  const [x,y]=area.doors?.[id]||area.gate,wet=bridgeClosed(s,here,id),locked=wet||!openRoad(s,id)
  const sign=(here==='market'&&id==='square'?'石桥 · ':here==='river'&&id==='street'?'木桥 · ':'')+districtNames[id]
  const short=wet?'涨水封桥':branches[id]?districtNames[id]+'未通':({dye:'布行旧门',ferry:'渡口停航',school:'戏台后墙',post:'封山旧路'})[id]
  const reason=wet?'木桥漫水。请由老宅、早市和广场绕行；也能到河埠加固木桥。':branches[id]?['归乡','扎根','盛年','岁月'][branches[id][1]]+'篇开放通往'+districtNames[id]+'的路。':''
  return {type:'gate',x,y,id,locked,reason,short,sign,label:locked?short+' · 看告示':'去'+sign}
 })
}
export const gateNote={
 dye:'布行门上的锁锈住了。扎根篇，旧钥匙会寄回镇里。',
 ferry:'今日停航。等到盛年篇，船会重新开往对岸。',
 school:'墙那头是旧学校。岁月篇，校后巷会重新开放。',
 post:'山路还没修好。余晖篇，可以从这里去山中驿站。'
}
export function landing(s,map,from){
 const [x,y]=map.spawn||map.doors[from]
 if(map.spawn)return {x,y}
 const [hx,hy]=map.hub,scale=87/Math.hypot(hx-x,hy-y)
 for(const n of [1,.85,.55,.25,0]){
  const u=Math.round(x+(hx-x)*scale*n),v=Math.round(y+(hy-y)*scale*n)
  if(map.pass(u,v))return {x:u,y:v}
 }
 return {x:hx,y:hy}
}
