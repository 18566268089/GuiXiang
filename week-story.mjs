import {registerDialogue} from './dialogue.mjs'
import {log} from './engine.mjs'
import {weekMarkers,weekReach,weekTrades} from './week-state.mjs'

function script(s,id){
 const p=s.walk
 if(!p||p.room||s.home?.service)return
 const near=weekMarkers(s,p.area).some(m=>m.id==='week:'+id&&Math.hypot(p.x-m.x,p.y-m.y)<=weekReach)
 if(!near)return
 const t=weekTrades[s.week.trade]
 if(id==='help')return {
  title:t.title,
  lines:[['',t.scene],[t.person,t.ask],[t.person,t.question]],
  choices:t.ways.map(a=>({label:a.label,reply:[['',a.work],[t.person,a.answer]]}))
 }
 const a=t.ways[s.week.choice]
 return {title:t.name+'的回信',lines:[['',a.enclosure],[t.person,a.letter],['@',a.after]]}
}
registerDialogue('week',{
 script,
 finish(s,id,choice){
  const card=script(s,id)
  if(!card)return
  const w=s.week,t=weekTrades[w.trade]
  if(id==='help'){
   if(!card.choices[choice])return
   w.choice=choice
   w.helpDay=s.days
   log(s,t.ways[choice].action+' 过两晚，到老宅门口看看。')
  }else{
   w.read=true
   log(s,t.name+'的回信 · '+t.ways[w.choice].reply)
  }
 }
})
