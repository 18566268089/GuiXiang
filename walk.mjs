import {supperMarkers,firstPhone,dining,byTheRiver} from './homecoming.mjs'
import {bindStick} from './stick.mjs'
import {arcMarkers} from './trade-arcs.mjs'
import {weekMarkers} from './week-state.mjs'
import {threadMarkers} from './thread.mjs'
import {districts} from './districts.mjs'
import {additions} from './town.mjs'
import {lifeMarkers} from './chronicle.mjs'
import {residentPlace} from './social.mjs'
import {nearSite,roomDistrict} from './lanes.mjs'
import {W,H,RW,RH,sites,start,pass,path,closestSite,distance,outside,plot,center,riverHalf,onPier,buildings,seats,treeList,rng} from './terrain.mjs'
import {date,advance} from './engine.mjs'
import {people,residents,personInfo} from './social.mjs'
import {ground,drawWorld,atmosphere} from './paint.mjs'
import {plotState} from './gardening.mjs'
import {lanes,chapters,findFooting,routeTo,stream,isPier,districtNames} from './lanes.mjs'
import {gates,gateNote,landing,waypoint,mark} from './wayfinder.mjs'
import {paintLane} from './lane-art.mjs'
import {shopView,shopCustomer} from './shop-memory.mjs'
import {photoLocation} from './social.mjs'
import {sound} from './sound.mjs'
const clamp=(a,b,x)=>Math.min(b,Math.max(a,x))
const approach=(p,dest,v)=>{
 const a=dest.x-p.x,b=dest.y-p.y,l=Math.hypot(a,b)
 if(l<.1)return true
 p.dir=Math.abs(a)>Math.abs(b)?(a<0?'left':'right'):(b<0?'up':'down')
 const n=Math.min(l,v)/l
 p.x+=a*n;p.y+=b*n
 return v>=l
}
export const spots=s=>{
 if(s.walk?.area){
  const area=lanes[s.walk.area]
  if(!area)return []
  const index=Object.keys(lanes).indexOf(area.id),rand=rng(s.days*47+index*11+42),items=[]
  for(let i=0;i<65&&items.length<(area.id==='woods'?9:4);i++){
   const x=201+Math.floor(rand()*(area.w-396)),y=241+Math.floor(rand()*(area.h-440))
   if(!area.pass(x,y,22)||area.id==='home'&&y>610||items.some(o=>Math.hypot(o.x-x,o.y-y)<126)||area.objects.some(o=>Math.hypot(o.x-x,o.y-y)<116)||Object.values(area.doors).some(([u,v])=>Math.hypot(u-x,v-y)<100)||Math.hypot(area.hub[0]-x,area.hub[1]-y)<161)continue
   const kind=area.id==='woods'?(i%3?'竹材':'山菇'):area.id==='river'?'河石':i%2?'野花':'山菇'
   items.push({x,y,type:'pickup',index:200+index*100+i,kind,label:'拾取'+kind})
  }
  const reserved=weekMarkers(s,area.id,'')
  return items.filter(a=>!s.home.gather?.includes(a.index)&&!reserved.some(m=>distance(m,a)<72))
 }
 const data=rng(s.days+68),out=[]
 for(let i=0;i<120;i++){
  const x=140+Math.floor(data()*(W-280)),y=170+Math.floor(data()*(H-330))
  if(!pass(x,y)||out.some(o=>Math.hypot(o.x-x,o.y-y)<130)||outside.some(([a,b])=>Math.hypot(a-x,b-y)<105)||x>300&&x<1030&&y>600&&y<930)continue
  let kind=Math.abs(center(y)-x)<215?'河石':x>1680&&y<560?'竹材':i%2?'野花':'山菇'
  out.push({x,y,kind,label:'拾取'+kind,type:'pickup',index:i})
 }
 return out.filter(a=>!s.home.gather?.includes(a.index))
}
export function crowd(s){
 if(s.walk?.area){
  const out=[],loc=photoLocation(s),food=shopView(s,'food')
  const reserved=new Map()
  const stations=place=>{
   if(!reserved.has(place))reserved.set(place,[...threadMarkers(s,place),...arcMarkers(s,place),...supperMarkers(s,place,''),...weekMarkers(s,place,'')])
   return reserved.get(place)
  }
  const eating=new Set([s.home.service?.person,...(food.tables||[]).filter(o=>!o.ready).map(o=>o.person)])
  if(s.walk.room==='street'&&food.accepting&&!s.home.service)eating.add(shopCustomer(s,'food',s.business.plan?.id==='food'?s.business.plan.index:food.nextIndex).person)
  for(const [index,{id}] of people.entries()){
   if(eating.has(id))continue
   const stop=residentPlace(s,id),room=stop.startsWith('room:')?stop.slice(5):stop.startsWith('house_')?stop:''
   const place=room?roomDistrict[room]:stop,area=lanes[place]||districts[place]
   if(!area)continue
   const {name,age}=personInfo(s,id)
   const group=out.filter(o=>o.place===place&&o.room===room), j=group.length
   let x,y,fixed=!!room
   const at=!room&&stations(place).find(m=>m.id==='thread:meet'&&id==='li'||m.id==='thread:supper'&&s.thread?.guest===id&&s.minute>=960)
   if(at){x=at.x+65;y=at.y;fixed=true}
   else if(room==='home'&&id==='li'&&dining(s)){x=213;y=323}
   else if(room){x=room==='home'?494:402;y=room==='home'?341:330
    if(!pass(x,y,room)){x=400;y=405}
   }else if(loc==='home'&&place==='home'&&['qiao','li'].includes(id)){
    x=id==='li'?496:632;y=id==='li'?790:820;fixed=true
   }else if(place==='river'&&id==='qiao'&&byTheRiver(s)){
    const bank=byTheRiver(s)==='bank'
    x=bank?380:521;y=bank?621:531;fixed=true
   }else if(place==='river'&&id==='qiao'&&loc==='river'){x=597;y=397;fixed=true}
   else{
    const [cx,cy]=area.hub
    for(let t=0;t<85;t++){
     const k=j+t,rad=98+Math.floor(k/7)*68,theta=(k%7)*.898+index*.033
     const first=place==='square'&&k<8
     const u=first?658+(k%4-1.5)*94:Math.round(cx+rad*Math.cos(theta))
     const v=first?(k<4?528:616):Math.round(cy+rad*Math.sin(theta)*.86)
     if(!area.pass(u,v)||stations(place).some(m=>Math.hypot(m.x-u,m.y-v)<96)||group.some(a=>Math.hypot(u-a.x,v-a.y)<78)||place==='home'&&u>695&&u<976&&v>655&&v<876||
       (area.ground?area.objects(s):area.objects).some(o=>Math.hypot(u-o.x,v-o.y)<67))continue
     x=u;y=v;break
    }
    if(x===undefined){const pin=findFooting(area,cx,cy);x=pin.x;y=pin.y}
   }
   out.push({id,place,room,name,index,age,x,y,anchor:{x,y},timer:1+index*.39,steps:[],dir:'down',phase:-1,type:'npc',label:'和'+name+'说话',fixed})
  }
  return out
 }
 const a=[]
 for(const [place,[u,v]] of Object.entries(sites)){
  residents(s,place).forEach((id,j)=>{
   const index=people.findIndex(p=>p.id===id),info=personInfo(s,id)
   const n={name:info.name,age:info.age,index,id,dir:'down',phase:-1,type:'npc',label:'和'+info.name+'说话',place}
   let x=u+(j%3-1)*77,y=v+96+Math.floor(j/3)*58
   if(place==='river'){x=[1015,1115,972][j%3];y=[950,1004,1040][j%3]+Math.floor(j/3)*70}
   for(let t=0;t<18&&!pass(x,y);t++){x=u-50+t*11;y=v+57+t*4}
   if(!pass(x,y)){x=u;y=v+51}
   Object.assign(n,{x,y,anchor:{x,y},timer:1+index*.66,steps:[]})
   a.push(n)
  })
 }
 return a
}
export function walking(canvas,callbacks){
 const c=canvas.getContext('2d',{alpha:false})
 let s,base,keybase='',moment='',cam={},npcs=[],objects=[],real=0,step=0,fxEnd=0,frame=0,prior=0,motion=[],living=0
 let dtDay=0,target=null,phase=-1,action='',burst=null,gathered=null
 const keys=new Set()
 // 跑步模式随本次游玩保留，清除方向键或换区时不重置。
 let running=false
 const maps={...lanes,...callbacks.districts}
 const stage={markers:[],pickups:[]}
 let justDone=null,explicit=null,local=[],greeted=new Set(),greetEnd=0,saveAt=0
 const input=bindStick(canvas,document.querySelector('#joystick'),{
  controls:callbacks.controls,paused:()=>!s||callbacks.paused(),interrupt:stopPath,tap
 })
 const can=(x,y,room)=>room?pass(x,y,room):stage.area.pass(x,y)
 const travel=dest=>routeTo(s.walk,dest,stage.area)
 function reset(s0){
  s=s0
  stage.area=maps[s.walk.area]
  if(!can(s.walk.x,s.walk.y,s.walk.room)){
   const [x,y]=stage.area.spawn||stage.area.hub
   Object.assign(s.walk,s.walk.room?{x:400,y:423}:{x,y})
  }
  clear();justDone=null;target=null;moment='';gathered=null;dtDay=0
  action='';burst=null;fxEnd=0;greeted.clear();stage.pet=null
  Object.assign(stage,{near:null,phase:-1,action,burst,dest:null,target:null,greet:null,still:callbacks.still()})
  update()
 }
 function stopPath(){explicit=null;motion=[]}
 function clear(){stopPath();stage.greet=null;phase=-1;keys.clear();input.clear()}
 function update(){
  const d=date(s),{room,area}=s.walk,a=maps[area],tag=d.season+'/'+room+'/'+area
  stage.area=a
  if(keybase!==tag){
    base=room?ground(room,d.season):a.ground?a.ground(d.season):paintLane(a,d.season)
    keybase=tag
    stage.greet=null;stage.paid=null;target=null;stage.target=null;stage.near=null
  }
  stage.shop=Object.fromEntries(['food','flower','inn','garden','craft'].map(k=>[k,shopView(s,k)]))
  const momentKey=[room,s.days,Math.floor(s.minute/30),stage.shop.food.tables?.map(t=>t.person+String(t.ready)).join(','),s.business.shops.food?.count,s.social.partner,s.social.married,s.minute>=1200,s.minute>=960,s.minute>=660,s.generation,d.stage,photoLocation(s),s.home.service?.person,s.supper?.meal,byTheRiver(s),s.thread?.stall,s.thread?.met,s.thread?.dinner,s.social.invite?.done,s.week?.trade,s.week?.helpDay,s.week?.read].join('/')
  if(moment!==momentKey){
    const next=crowd(s)
    if(moment&&moment.split('/')[1]===String(s.days))for(const a of next){
     const old=npcs.find(n=>n.id===a.id&&n.place===a.place&&!a.fixed&&!n.fixed)
     if(old&&old.room===a.room&&![...threadMarkers(s,a.place),...arcMarkers(s,a.place),...weekMarkers(s,a.place,'')].some(m=>distance(old,m)<75)){a.x=old.x;a.y=old.y;a.steps=old.steps;a.timer=old.timer}
    }
    npcs=next;moment=momentKey
  }
  local=npcs.filter(a=>a.place===area&&a.room===room)
  const food=s.business.shops.food
  stage.waiting=null
  if(room==='street'&&food&&stage.shop.food.accepting&&!food.scene?.retired&&!s.home.service){
   const i=s.business.plan?.id==='food'?s.business.plan.index:stage.shop.food.nextIndex
   stage.waiting=shopCustomer(s,'food',i)
  }
  const gatherTag=[s.days,area,s.week?.trade,s.week?.helpDay,s.week?.read].join('/')
  if(gathered!==gatherTag){stage.pickups=spots(s);gathered=gatherTag}
  sound.scene(d.season,d.weather,room,s.minute>=1120,area)
  updateObjects();refreshTarget()
 }
 function updateObjects(){
  const p=s.walk,r=p.room,q=s.dialogue,a=stage.area
  const story=(x,y,id,label,caption)=>({type:'story',x,y,id,label,caption})
  stage.markers=[];stage.radio=null
  if(!r){
   const markers=gates(s,a)
   if(a.ground)markers.push(...a.objects(s))
   objects=a.ground?[]:a.objects.slice()
   if(p.area==='home'){
    for(let i=0;i<12;i++){
     const [x,y]=plot(i);objects.push({x,y,type:'plot',index:i,label:plotState(s,i).label})
    }
    if(!q.gate)markers.push(story(484,811,'gate','和白梨推开门','白梨'))
    else if(!q.photo){
     markers.push(story(547,806,'shoes','把箱子推进门内','门槛'),story(382,685,'tree','靠着树放下箱子','小树'))
    }else if(s.stageIndex>=4||s.mode==='free')markers.push(story(374,674,'treeBack','回到树下'))
   }
   if(p.area==='square'&&s.stageIndex===0&&!q.he)markers.push(story(393,644,'paper','捡起那张练习纸','风里的字帖'))
   if(p.area==='river'){
    if(!q.legacy&&q.photo&&(!q.seen.dry||q.print==='later'))markers.push(story(577,374,'dry','看看晾着的照片','晾相绳'))
    if(isPier(a,p.x,p.y)||Math.abs(p.x-stream(a,p.y))<192)objects.push({type:'river',x:stream(a,p.y)-107,y:p.y,id:'river',label:'河边垂钓'})
   }
   if(s.home.gather?.includes(181))objects=objects.filter(o=>o.type!=='material')
   if(q.photo){
    markers.push(...supperMarkers(s,p.area,r),...threadMarkers(s,p.area,r),...arcMarkers(s,p.area,r),...weekMarkers(s,p.area,r))
    markers.push(...lifeMarkers(s,a,[...markers,...objects,...stage.pickups]).filter(m=>m.id!=='chron:0'||!firstPhone(s)))
   }
   if(s.town?.pets?.type==='cat')objects=objects.filter(o=>o.type!=='cat')
   stage.markers=markers
   objects.push(...markers,...stage.pickups,...local)
  }else{
   objects=seats[r].filter(a=>a[3]).map(([x,y,,type,label])=>({x,y,type,label,id:r}))
   stage.markers=[...supperMarkers(s,p.area,r),...threadMarkers(s,p.area,r),...arcMarkers(s,p.area,r)]
   objects=objects.filter(o=>!stage.markers.some(m=>distance(m,o)<5))
   objects.push(...stage.markers,...local)
   const hall=objects.find(o=>o.type===((s.home.service?.table||stage.shop.food.table)===2?'hall2':'hall'))
   if(r==='street'&&!s.home.service){
    for(const t of stage.shop.food.tables||[])if(!t.ready)objects.find(o=>o.type===(t.table===2?'hall2':'hall')).label=t.canClear?'收碗清台':t.guest+'在用餐'
    if(stage.waiting)hall.label='招呼'+stage.waiting.guest
    else if(!stage.shop.food.tables?.length)hall.label='看看窗边的桌子'
    objects.find(o=>o.type==='box').label=stage.shop.food.box?'看看饭盒柜':'看看外带矮柜'
   }
   if(r==='street'&&s.home.service){
    hall.label=s.home.service.step==='carry'?'端菜上桌':'清台收款'
    objects.find(o=>o.type==='box').label=s.home.service.fresh?'装好外带饭盒':'外带矮柜'
   }
   if((q.sound||stage.shop.food.radio)&&(r==='tea'||r==='home'||r==='street'&&stage.shop.food.radio)){
    objects.push(stage.radio=story(r==='home'?510:r==='street'?224:285,r==='home'?363:234,'radio','听收音机'))
   }
   objects.push({type:'exit',x:400,y:493,label:'出门'})
  }
 }
 function refreshTarget(){
  const next=waypoint(s,npcs,objects)
  if(next&&target&&next.label===target.label&&distance(next,target)<20){next.plan=target.plan;next.last=target.last}
  target=next;stage.target=target
 }
 const identity=o=>o&&[o.type,o.id,o.index,o.label].join('/')
 function nearby(){
   const p=s.walk
   let pick,score=Infinity
   for(const o of objects){
    if(o.type==='bike'&&p.ride)continue
    const d=distance(o,p)
    if(d>(o.type==='plot'?43:o.type==='pickup'?50:o.type==='npc'?79:p.room?81:71))continue
    if(explicit===identity(o))return o
     if(!explicit&&o.type==='enter'&&o.id==='home'&&!s.dialogue.photo&&p.y<779&&d<29)return o
     const focused=target&&identity(target.object)===identity(o)&&!(o.id==='shoes'&&p.y<779)
     if(!explicit&&target&&p.room==='home'&&(s.supper?.meal==='carry'&&o.type==='cook'||s.supper?.meal==='wash'&&o.type==='rest'||target.goal.id==='supper:cook'&&o.type==='exit'&&p.y<439))continue
     const v=d-(focused?120:0)+(o.type==='story'?-13:o.type==='npc'?-3:0)
    if(v<score){score=v;pick=o}
   }
   return pick
 }
 function interact(){
  if(callbacks.paused())return
  if(callbacks.placing?.(s.walk))return
  updateObjects();refreshTarget()
  const o=nearby()
  if(!o){callbacks.tip(target?'跟着脚下的光点走 · '+target.label:'靠近门口、人物、河岸或菜畦再行动');return}
  if(input.isHolding())stopPath()
  else clear()
  const p=s.walk,q=s.dialogue
  if(o.type==='gate'){
   if(o.locked){callbacks.tip(o.reason||gateNote[o.id]||'山路还未开放。',4200);return}
   if(!q.photo&&p.area==='home'&&o.id!=='station'){
    if(!q.gate){callbacks.story('gate');return}
    callbacks.tip('白梨扶着门。先把箱子搁在门内或小树旁，也可以直接进屋。',4300);return
   }
   const area=o.id,a=maps[area],pos=landing(s,a,p.area)
   const [cx,cy]=a.start||a.hub
   s.walk={area,...pos,room:'',dir:pos.x>cx?'left':'right',ride:p.ride}
   s.place=nearSite(area)
   const first=!s.journey.visited.includes(area)
   if(first)s.journey.visited.push(area)
   sound.fx('door');update();callbacks.change(first?districtNames[area]:'');return
  }
  if(additions[o.type]||o.type==='exit'&&additions[p.room]){
    const enter=o.type!=='exit'
    if(enter&&!s.town.works[o.type]){callbacks.interact(o);return}
    const [x,y]=seats.home.find(a=>a[3]===(enter?o.type:p.room))
    Object.assign(p,enter?{room:o.type,x:400,y:423,dir:'up'}:{room:'home',x,y:y+31,dir:'down'})
    if(!pass(p.x,p.y,p.room)){p.x=400;p.y=423}
    sound.fx('door');update();callbacks.change();return
  }
  if(o.type==='enter'||o.type==='exit'){
    const enter=o.type==='enter',id=enter?o.id:p.room,door=stage.area.objects.find(a=>a.type==='enter'&&a.id===id)
    if(id==='home'&&enter&&!q.gate){callbacks.story('gate');return}
    s.walk=enter?{area:p.area,room:id,x:id==='home'&&s.supper&&canvas.clientWidth<450?355:400,y:423,dir:'up',ride:false}:{area:p.area,...findFooting(stage.area,door.x,door.y+44),dir:'down',room:'',ride:false}
    sound.fx('door');update();callbacks.change()
    if(id==='home'&&enter&&!q.photo)callbacks.story('skip')
    return
  }
  if(o.type==='story'&&!o.id.startsWith('life:')){callbacks.story(o.id);return}
  if(o.type==='npc'&& !p.room && o.fixed){
   const visit=stage.markers.find(m=>distance(o,m)<80&&(m.id==='thread:meet'&&o.id==='li'||m.id==='thread:supper'&&s.thread?.guest===o.id))
   if(visit){callbacks.story(visit.id);return}
  }
  if(o.type==='npc'&&p.room==='home'&&o.id==='li'&&dining(s)){
   if(s.supper.meal==='wash'){callbacks.tip('白梨在擦桌子。她指了指床边的水池。');return}
   callbacks.story(s.supper.meal==='carry'?'supper:table':'supper:talk');return
  }
  if(o.type==='npc'&&p.area==='home'&&!q.gate){callbacks.story('gate');return}
  if(o.type==='npc'&&o.id==='qiao'&&p.area==='river'&&byTheRiver(s)==='bench'){callbacks.story('supper:walk');return}
  if(o.type==='npc'&&o.id==='qiao'&&p.area==='river'&&byTheRiver(s)==='together'){
   callbacks.tip('小桥抬手指了指左下方。“往回水湾走，就到水边。”');return
  }
  if(o.type==='npc'&&o.id==='qiao'&&!q.legacy&&q.photo&&p.area==='river'&&!q.seen.dry){callbacks.story('dry');return}
  if(o.type==='pickup'){stage.pickups=stage.pickups.filter(a=>a!==o);updateObjects()}
  callbacks.interact(o)
 }
 function animate(k,x=s.walk.x,y=s.walk.y){
  if(k==='harvest'&&s.supper?.meal==='waiting')justDone={...s.walk}
  action=k;fxEnd=real+.48;burst={x,y,start:real};sound.fx(k);updateObjects()
 }
 function guide(id,label,person,job){
  s.journey.goal=typeof id==='object'?id:mark(id,label,person,job)
  s.journey.paused=false;clear();update()
 }
 function tick(dt){
  if(!s)return
  real+=dt
  const p=s.walk,r=p.room
  if(real>fxEnd)action=''
  dtDay+=dt
  if(dtDay>2){
   dtDay-=2;advance(s,1);update()
  }
  if(!r)for(const a of local){
    if(a.id==='qiao'&&p.area==='river'&&byTheRiver(s)==='together'){
     // 和主角共用河堤的可行走路径，走近了停步，不穿过围栏。
     if(distance(p,a)<69){a.steps=[];a.phase=-1}
     else{
      if(!a.steps.length||distance(a.steps.at(-1),p)>64)a.steps=routeTo(a,p,stage.area)
      if(a.steps.length&&approach(a,a.steps[0],dt*157))a.steps.shift()
      a.phase+=dt*9
     }
     continue
    }
    if(a.fixed)continue
    if(a.steps.length){
     if(approach(a,a.steps[0],dt*72))a.steps.shift()
     a.phase+=dt*9
    }else{
     a.phase=-1;a.timer-=dt
     if(a.timer<=0&&distance(p,a)>90){
       a.timer=4+Math.random()*5
       const x=a.anchor.x+Math.random()*160-80,y=a.anchor.y+Math.random()*125-62
       if(stage.area.pass(x,y)&&!stage.markers.some(m=>m.type==='story'&&distance(m,{x,y})<72))a.steps=routeTo(a,{x,y},stage.area)
     }
    }
  }
  let dx=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)
  let dy=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0)
  const analog=!dx&&!dy&&input.isHolding()
  if(analog){dx=input.vector.x;dy=input.vector.y}
  const len=Math.hypot(dx,dy),speed=(r?145:p.ride?347:running||analog?248:169)*dt
  const old={...p}
  if(len>0){
    stopPath();dx*=speed/Math.max(1,len);dy*=speed/Math.max(1,len)
    p.dir=Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'up':'down')
    if(can(p.x+dx,p.y,r))p.x+=dx
    if(can(p.x,p.y+dy,r))p.y+=dy
  }else if(motion.length){
   const done=approach(p,motion[0],speed)
   if(!can(p.x,p.y,r)){Object.assign(p,old);motion=[]}
   else if(done)motion.shift()
  }
  const change=distance(old,p)
  if(change>.01){
   phase=(Math.max(0,phase)+change*.077)%(2*Math.PI)
   step+=change
   if(step>49){step=0;if(!p.ride)sound.fx('foot')}
   s.journey.moved=true;saveAt=real+.18
   if(p.area==='river'&&!r)updateObjects()
  }else {
   phase=-1
   if(saveAt&&saveAt<real){saveAt=0;callbacks.save()}
  }
  if(p.area==='home'&&!s.dialogue.gate&&!r&&Math.hypot(p.x-484,p.y-811)<88){
   clear();callbacks.story('gate');return
  }
  if(!r&&real>greetEnd){
    stage.greet=null
    const n=local.find(n=>!greeted.has(n.id)&&!n.fixed&&distance(p,n)<133)
    if(n){
     greeted.add(n.id);greetEnd=real+3.5
     const line=callbacks.greet(n.id)
     if(line)stage.greet={id:n.id,line}
    }
  }
  refreshTarget()
  if(target){
   if(!target.plan||real-target.last>1.1){
    const o=target.object
    target.plan=travel({x:o.x,y:o.y+(o.type==='exit'?-12:o.type==='plot'||o.type==='enter'?6:16)});target.last=real
   }
   while(target.plan.length>1&&distance(target.plan[0],p)<21)target.plan.shift()
  }
  const pet=s.town?.pets
  if(pet?.follow&&!r){
   const follower=stage.pet
   if(!follower||follower.area!==p.area||distance(follower,p)>165){
    stage.pet={...findFooting(stage.area,p.x-41,p.y+9),dir:'right',area:p.area}
   }else if(distance(follower,p)>53)approach(follower,p,dt*(p.ride?370:265))
  }else stage.pet=null
  if(justDone&&(explicit||p.area!==justDone.area||p.room!==justDone.room||distance(p,justDone)>24))justDone=null
  const closest=nearby()
  const near=justDone&&closest?.type==='plot'?null:closest
  Object.assign(stage,{near,phase,action,burst,dest:motion.at(-1),target,still:callbacks.still()})
  callbacks.hud(near,target)
 }
 function render(photograph=false){
   const p=s.walk,r=p.room,d=date(s),ww=canvas.clientWidth,hh=canvas.clientHeight
   const density=Math.min(1.6,window.devicePixelRatio||1)
   const cw=Math.round(ww*density),ch=Math.round(hh*density)
   if(!cw||!ch)return
   if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}
   c.setTransform(density,0,0,density,0,0)
   const normal=Math.max(.83,Math.min(1.46,Math.max(ww/1090,hh/765)))
   const zoom=(r?Math.min(1.52,Math.max(.8,Math.min(ww/715,hh/660),ww<hh?Math.min(1.12,hh/810):.8)):Math.max(normal,ww/stage.area.w,hh/stage.area.h))
   const w=ww/zoom,h=hh/zoom, mapW=r?RW:stage.area.w,mapH=r?RH:stage.area.h
   const x=w>mapW?(mapW-w)/2:clamp(0,mapW-w,p.x-w/2)
   const ratio=ww<hh?.46:hh>510?.599:.53
   const y=h>mapH?(mapH-h)/2:clamp(0,mapH-h,p.y-h*ratio)
   cam={x,y,w,h,zoom}
   drawWorld(c,s,local,cam,base,real,d,photograph===true?{...stage,photograph:true,target:null,near:null,dest:null,markers:[],pickups:[]}:stage)
   if(!r&&!callbacks.still())atmosphere(c,ww,hh,real,d.season,d.weather,s.minute>=1120)
 }
 function loop(t){
   const dt=Math.min(.046,(t-prior)/1000)
   if(t-prior>15){
    prior=t
    if(!callbacks.paused()){tick(dt);render()}
   }
   frame=requestAnimationFrame(loop)
 }
 function startLoop(s0){running=false;reset(s0);render();cancelAnimationFrame(frame);frame=requestAnimationFrame(loop)}
 function stop(){cancelAnimationFrame(frame);clear();s=null}
 const onDown=e=>{
  if(callbacks.paused()||!s)return
  const k=e.key.toLowerCase()
  if(k==='shift'){
   if(!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.isComposing&&!s.walk.room&&!s.walk.ride)running=!running
   return
  }
  if(['w','a','s','d','arrowleft','arrowright','arrowup','arrowdown'].includes(k)){keys.add(k);e.preventDefault()}
  if(['e',' '].includes(k)&&!e.repeat){e.preventDefault();interact()}
 }
 window.addEventListener('keydown',onDown)
 window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()))
 for(const name of ['blur','orientationchange','pagehide'])window.addEventListener(name,clear)
 window.addEventListener('resize',input.clear)
 function tap(e){
  if(callbacks.paused()||!s)return
  const p=s.walk
  let dest={x:cam.x+e.clientX/cam.zoom,y:cam.y+e.clientY/cam.zoom}
  const b=!p.room&&stage.area.buildings?.find(a=>Math.abs(a.x-dest.x)<a.w*.44&&dest.y<a.y&&dest.y>a.y-a.h*.8)
  const obj=objects.find(a=>Math.abs(a.x-dest.x)<26&&dest.y>a.y-(a.type==='npc'||a.npc?88:a.type==='gate'?75:37)&&dest.y<a.y+23)
  explicit=identity(obj||(b&&objects.find(o=>o.type==='enter'&&o.id===b.room)))
  if(b&&!obj)dest={x:b.x,y:b.y+20}
  else if(obj)dest={x:obj.x,y:obj.y+(obj.type==='plot'||obj.type==='enter'?6:obj.type==='exit'?-12:18)}
  if(callbacks.placing?.(dest))return
  if(obj&&obj===nearby()){interact();return}
  motion=travel(dest)
 }
 return {start:startLoop,stop,clear,update,reset,render,interact,animate,guide,
  get running(){return running},
  home(){s.walk={...start(),area:'home'};s.place='home';if(!s.journey.visited.includes('home'))s.journey.visited.push('home');reset(s);render()},
  paid(dish,box){stage.paid={...dish,box,at:real}},get guest(){return stage.waiting},
  get npcs(){return npcs},get target(){return target},cancel(){target=null;s.journey.paused=true}}
}
