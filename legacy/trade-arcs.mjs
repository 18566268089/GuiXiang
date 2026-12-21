import {registerDialogue} from './dialogue.mjs'
import {log} from './engine.mjs'
import {bondUp} from './social.mjs'
import {world} from './world-data.mjs'
import {stops,paths,tradeTuning as T} from './trade-arcs-data.mjs'
import {describes,branch,currentArcs,promiseTrade,closeTrade,finishTradeWork} from './trade-arcs-state.mjs'
export {validArcs,tradeMemory,tradeFeedback,arcMorning} from './trade-arcs-state.mjs'

const anchor=(id,a)=>{
  if(a.phase==='work'){
    if(id==='garden'&&a.choice===1)return 'parcels'
    if(id==='inn')return 'turn'
    if(id==='flower')return a.choice?'seats':'train'
  }
  if(id==='flower'&&a.phase==='letter')return 'window'
  return id
}
const bench=(id,a)=>a.phase==='work'&&(id==='food'||id==='craft'||id==='garden'&&a.choice===0)
const changed=a=>['echo','returned','done'].includes(a.phase)
function point(id,a){
  const [area,x,y]=stops[anchor(id,a)]
  const path=paths[id],k=branch(a)
  const kind=id==='food'&&(changed(a)?k:a.first)?'radio':path.object
  const onSite=a.phase==='work'&&!bench(id,a)
  const caption=onSite?path.spot[k]:changed(a)?path.changed[k]:describes(id,a,'cap')
  return {id,area,x,y,kind,caption}
}
export function arcObjects(s,area,room=''){
  if(room||!s?.arcs)return []
  const out=[]
  for(const [id,a] of Object.entries(s.arcs)){
    if(!Object.hasOwn(paths,id)||!a||a.phase==='tomorrow'||!s.business?.shops?.[id]||s.business.shops[id].scene?.retired)continue
    const item=point(id,a)
    if(item.area===area)out.push(item)
    if(changed(a)&&(id==='inn'||id==='flower'&&a.choice===1)){
      const [zone,x,y]=stops[id==='inn'?'turn':'seats']
      if(zone===area)out.push({...item,area:zone,x,y})
    }
  }
  return out
}
function lead(s,id,a){
  const p=paths[id],k=branch(a)
  if(!['letter','work','returned'].includes(a.phase))return
  if(bench(id,a)){
    const [area,room,workplace]=p.workplace
    let desc=p.choices[k][2]
    if(id==='food'&&s.social.invite?.id==='yan')desc='周砚今天另有约。按原约见面，等他有空再回食堂。'
    if(id==='garden'&&s.business.shops.garden.crop?.left)desc='田里还有苗。等收成、或另开一块地，再亲手播种。'
    return {kind:'shop',id,area,room,label:p.work[k],why:p.work[k],desc:workplace+' · '+desc}
  }
  const {area,caption}=point(id,a)
  const label=a.phase==='letter'?describes(id,a,'inspect'):a.phase==='work'?p.work[k]:p.visit[k]
  const desc=a.phase==='letter'?describes(id,a,'morning'):a.phase==='work'?p.choices[k][2]:p.echo[k]
  return {kind:'story',id:'trade:'+id,area,room:'',label,why:label,desc,caption}
}
export function arcLeads(s){
  return currentArcs(s).map(([id,a])=>lead(s,id,a)).filter(Boolean)
}
export function arcMarkers(s,area,room=''){
  if(room||!s?.arcs)return []
  return currentArcs(s).flatMap(([id,a])=>{
    const next=lead(s,id,a)
    if(next?.kind!=='story'||next.area!==area)return []
    const {x,y}=point(id,a)
    const label=a.phase==='letter'?describes(id,a,'tap'):a.phase==='work'?paths[id].act[branch(a)]:next.label
    return [{type:'story',id:next.id,x,y,caption:next.caption,label}]
  })
}

function script(s,id){
  if(!Object.hasOwn(paths,id)||!s.walk||s.walk.room||s.home?.service)return
  const a=s.arcs?.[id]
  if(!a||!arcMarkers(s,s.walk.area).some(m=>m.id==='trade:'+id&&
    Math.hypot(s.walk.x-m.x,s.walk.y-m.y)<=T.reach))return
  const k=branch(a),p=paths[id]
  const action=line=>['',line]
  const title=describes(id,a,'title')
  if(a.phase==='letter'){
    const lines=describes(id,a,'lines').map(action)
    return {title,lines,choices:p.choices.map(([label,line,why])=>({label,reply:[
      action(line),action(why+(id==='garden'?'　带回时蔬一份。':''))
    ]}))}
  }
  if(a.phase==='work'){
    return {title:p.work[k],lines:[action(p.onSite[k])],choices:[
      {label:p.task[k],reply:[action(p.worked[k]),action(p.effect[k])]}
    ]}
  }
  const author=id==='flower'&&k===0?'远方的乘客':p.name+'的便条'
  return {title:p.changed[k],lines:[action(p.echo[k]),[author,p.reply[k]]],
    choices:[{label:p.end[k],reply:[action(p.memory[k]),action(p.effect[k])]}]}
}
registerDialogue('trade',{
  script,
  finish(s,id,option){
    if(!script(s,id)?.choices?.[option])return
    const a=s.arcs[id],p=paths[id]
    if(a.phase==='letter')log(s,promiseTrade(s,id,option))
    else if(a.phase==='work')log(s,finishTradeWork(s,id))
    else if(a.phase==='returned'){
      const line=closeTrade(s,id)
      if(!line)return
      const earned=bondUp(s,p.friend,T.bond)
      s.memories.push(line)
      if(s.memories.length>world.memoryLimit)s.memories.shift()
      log(s,line+(earned?'　'+p.name+' 好感 +'+earned:''))
    }
  }
})
