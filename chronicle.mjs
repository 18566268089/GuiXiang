import {localPage,rememberPage} from './thread-memories.mjs'
import {longStory} from './long-story.mjs'
import {flecks,localFleck} from './flecks.mjs'
import {registerDialogue} from './dialogue.mjs'
import {log,advance} from './engine.mjs'
import {chapters} from './world-data.mjs'
import {projects,contribute} from './town.mjs'
import {findFooting} from './lanes.mjs'
import {plot} from './terrain.mjs'
import {threadScene,finishThread,newStory} from './thread.mjs'
registerDialogue('thread',{
 script:threadScene,
 finish(s,id,index){const note=finishThread(s,id,index);if(note)log(s,note)}
})

export function nextPage(s,part=s.stageIndex){
 if(!s.town||!s.dialogue?.photo||part>s.stageIndex||s.mode==='free'&&!s.town.choices.length&&!s.village.length&&!Object.keys(s.town.chapters).length)return
 for(let i=part*10;i<part*10+10;i++){
  if(s.town.chapters[i]!==undefined)continue
  if(part===s.stageIndex&&s.mode==='life'&&!s.yearsHere&&i%10>s.days%12)return
  const {title,area}=longStory[i]
  return {area,kind:'story',id:'chron:'+i,label:title,...(newStory(s)&&!i&&!s.days?{room:'home'}:{})}
 }
}
export function journalPages(s){
 return Array.from({length:s.stageIndex+1},(_,n)=>nextPage(s,s.stageIndex-n)).filter(Boolean)
}
export function fieldGuide(s){
 const t=s.town,lines=[]
 for(const [id,choice] of Object.entries(t.chapters)){
  const f=longStory[id],end=f.choices[choice]
  lines.push('「'+f.title+'」 '+end[0]+'\n'+end[3])
 }
 return lines.reverse().join('\n\n')||'安顿行李后，去老宅巷找一只旧手机。每天都有新的线索，翻章后也可以回去。'
}
const prefix=(s,n)=>s.town.chapters[n]===undefined?'':longStory[n].choices[s.town.chapters[n]][3]
registerDialogue('chron',{
 script(s,id){
  const i=Number(id),f=longStory[i]
  if(!f||String(i)!==id||nextPage(s,Math.floor(i/10))?.id!=='chron:'+id||s.walk?.area!==f.area||
    (newStory(s)&&!i&&!s.days?s.walk.room!=='home':!!s.walk.room))return
  const prior=prefix(s,i-1),memory=({[35]:13,[36]:4,[41]:8,[46]:12,[47]:28,[49]:0})[i]
  const recall=memory==null?'':prefix(s,memory)
  if(newStory(s)){
   const card=localPage(s,i,f)
   const past=[prior&&['',prior],recall&&['','记得那一年，'+recall]].filter(Boolean)
   return {...card,title:chapters[Math.floor(i/10)].name+' · '+f.title,lines:[...past,...card.lines]}
  }
  const lines=[prior&&['',prior],recall&&['','记得那一年，'+recall],['',f.intro],[f.person,f.line]].filter(Boolean)
  return {title:chapters[Math.floor(i/10)].name+' · '+f.title,lines,
   choices:f.choices.map(([label,p,line])=>({label,reply:[[p,line]]}))}
 },
 finish(s,id,choice){
  const t=s.town,row=longStory[id],c=row.choices[choice]
  if(!c||t.chapters[id]!==undefined)return
  t.chapters[id]=choice;advance(s,10)
  if(newStory(s))rememberPage(s,+id,choice)
  const gift=newStory(s)&&+id===1?'':({1:'野花',3:'糯米糕',5:'明信片',6:'时蔬',12:'陶土',13:'茶叶',16:'梅子',20:'明信片',24:'时蔬',27:'陶土',32:'菊花',37:'棉线',42:'糯米糕',46:'陶土',49:'明信片'})[id]
  if(gift)s.bag[gift]=(s.bag[gift]||0)+1
  // 承诺和大家一起开的铺面、改装的运输箱、重砌的窑墙，都会影响在建工程。
  const helped=({10:'awning',24:'canal',27:'kilnFire',33:'pavilion',46:'kilnFire'})[id]
  const line=helped&&choice===1?contribute(s,helped):''
  s.mood=Math.min(100,s.mood+(choice?5:3))
  log(s,[row.title+' · '+c[0],gift&&gift+' +1',line].filter(Boolean).join('　'))
 }
})
registerDialogue('fleck',{
 script(s,id){
  const f=flecks[id]
  if(!f||s.walk.room||s.walk.area!==f.area||s.town.flecks.includes(+id))return
  return {title:'街头巷尾 · '+f.label,lines:[['',f.intro+'。']],choices:[{label:'（'+f.label+'）',reply:[['',f.outcome+'。']]},{label:'（静静走过）',reply:[['','风从身后追了上来。']]}]}
 },
 finish(s,id,choice){
  if(choice!==0||s.town.flecks.includes(+id))return
  const f=flecks[id]
  s.town.flecks.push(+id)
  s.mood=Math.min(100,s.mood+3);advance(s,5)
  log(s,f.label+' · '+f.outcome+'。')
 }
})
// 与常驻工位、门、地块和采集物保持间距。相同地区的纸笺位置可在读取后复现。
export function lifeMarkers(s,a,occupied){
 if(!s.town)return []
 const [cx,cy]=a.hub,out=[],blocks=occupied.slice()
 if(a.id==='home')for(let i=0;i<12;i++){const [x,y]=plot(i);blocks.push({x,y})}
 const add=(id,label,caption,angle)=>{
  for(let k=0;k<88;k++){
   const theta=angle+k*.79,r=168+37*Math.floor(k/8)
   const pt=findFooting(a,Math.round(cx+r*Math.cos(theta)),Math.round(cy+r*Math.sin(theta)))
   if(!a.pass(pt.x,pt.y,9)||Math.hypot(pt.x-cx,pt.y-cy)<115||
     blocks.some(o=>Math.hypot(o.x-pt.x,o.y-pt.y)<100)||a.id==='home'&&pt.x<750&&pt.y>612&&pt.y<920)continue
   const m={type:'story',...pt,id,label,caption}
   out.push(m);blocks.push(m);return
  }
 }
 for(const lead of journalPages(s))if(lead.area===a.id)add(lead.id,lead.label,longStory[lead.id.split(':')[1]].prop,-.35)
 const project=Object.keys(projects).find(id=>a.id===projects[id][1]&&!s.town.works[id])
 if(project)add('life:'+project,projects[project][2],'',2.4)
 const i=localFleck(s,a.id)
 if(i!==undefined)add('fleck:'+i,flecks[i].label,'',1)
 return out
}
